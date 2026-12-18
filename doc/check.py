"""Fail the docs build on broken local links, anchors, or widget exports."""

import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

import nbformat
from catalog import APP_GALLERY, GUIDES

ROOT = Path(__file__).resolve().parent / "build" / "html"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.links = []
        self.kind = None
        self.buffer = ""
        self.states = []
        self.views = []
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        for key in ("href", "src"):
            if key in attrs:
                self.links.append(attrs[key])
        if tag == "script":
            self.kind = attrs.get("type")
            self.buffer = ""

    def handle_data(self, data):
        if self.kind:
            self.buffer += data

    def handle_endtag(self, tag):
        if tag != "script":
            return
        if self.kind == "application/vnd.jupyter.widget-state+json":
            self.states.append(json.loads(self.buffer)["state"])
        elif self.kind == "application/vnd.jupyter.widget-view+json":
            self.views.append(json.loads(self.buffer))
        self.kind = None


def references(value):
    if isinstance(value, str) and value.startswith("IPY_MODEL_"):
        yield value.removeprefix("IPY_MODEL_")
    elif isinstance(value, dict):
        for item in value.values():
            yield from references(item)
    elif isinstance(value, (list, tuple)):
        for item in value:
            yield from references(item)


def main():
    pages = {path.resolve(): Page(path) for path in ROOT.rglob("*.html")}
    assert pages, "Build the documentation first."
    shortcuts = pages[(ROOT / "shortcuts.html").resolve()]
    for section in ("playback", "selection", "regions", "labels", "gamepad-layout"):
        assert section in shortcuts.ids, f"Missing shortcut section: {section}"
    examples = 0
    links = 0
    for path, page in pages.items():
        html = path.read_text()
        assert "{{example:" not in html, f"Unexpanded example in {path}"
        assert "{{traits:" not in html, f"Unexpanded trait table in {path}"
        assert "{{cell:" not in html, f"Unexpanded notebook cell in {path}"
        for link in page.links:
            url = urlsplit(link)
            if url.scheme or url.netloc or not url.path and not url.fragment:
                continue
            assert not url.path.startswith("/"), (
                f"Not project-subpath safe: {link} in {path}"
            )
            target = (path.parent / unquote(url.path)).resolve() if url.path else path
            assert target.is_relative_to(ROOT.resolve()), (
                f"Link escapes build root: {link}"
            )
            assert target.exists(), f"Missing {link} in {path}"
            if url.fragment and target in pages:
                assert unquote(url.fragment) in pages[target].ids, (
                    f"Missing anchor: {link} in {path}"
                )
        if page.views:
            examples += 1
            state = {key: value for part in page.states for key, value in part.items()}
            assert len(page.states) == 1, (
                f"Expected one widget manager state per page: {path}"
            )
            for view in page.views:
                assert view["model_id"] in state, f"Missing view model in {path}"
            if path.name == "widgets.html":
                # The cards must share one manager and every supported time trait.
                ids = {"IPY_MODEL_" + view["model_id"] for view in page.views}
                assert len(ids) == 8
                for trait in (
                    "current_time",
                    "scroll_time",
                    "zoom",
                    "playing",
                    "playback_rate",
                    "active_label",
                    "labels",
                    "axis_duration",
                    "axis_start",
                ):
                    participants = {
                        key
                        for key in ids
                        if trait in state[key.removeprefix("IPY_MODEL_")]["state"]
                    }
                    pairs = [
                        model["state"]
                        for model in state.values()
                        if model["model_name"] == "LinkModel"
                        and model["state"]["source"][1] == trait
                    ]
                    assert len(pairs) == len(participants) - 1, trait
                    assert {
                        pair[end][0] for pair in pairs for end in ("source", "target")
                    } == participants, trait
            palettes = {}
            for model in state.values():
                if model["model_name"] == "LinkModel":
                    source, target = model["state"]["source"], model["state"]["target"]
                    if source[1] == target[1] == "labels":
                        palettes[target[0]] = state[
                            source[0].removeprefix("IPY_MODEL_")
                        ]["state"]["labels"]
            for model_id, model in state.items():
                data = model["state"]
                if data.get("rows") and "_links" in data:
                    assert len(data["rows"]) == len(data["_links"])
                    for row, ref in zip(data["rows"], data["_links"]):
                        link = state[ref.removeprefix("IPY_MODEL_")]
                        expected = (
                            "LinkModel" if row["editor"] else "DirectionalLinkModel"
                        )
                        assert link["model_name"] == expected, (path, row["name"])
                        assert link["state"]["target"] == [
                            "IPY_MODEL_" + model_id,
                            row["field"],
                        ]
                        assert link["state"]["source"][1] == row["name"]
                        if 'class="widget-demo"' in html:
                            assert bool(row["availability"]) != bool(row["editor"])
                if data.get("segments"):
                    colors = palettes.get(
                        "IPY_MODEL_" + model_id, data.get("labels", {})
                    )
                    missing = {
                        segment["label"] for segment in data["segments"]
                    } - colors.keys()
                    assert not missing, (
                        f"Missing waveform colors for {missing} in {path}"
                    )
                for ref in references(model["state"]):
                    assert ref in state, f"Missing widget dependency {ref} in {path}"
                if model["model_name"] in {"LinkModel", "DirectionalLinkModel"}:
                    links += 1
    notebooks = list((ROOT / "notebooks").glob("*.ipynb"))
    for notebook in notebooks:
        nb = nbformat.read(notebook, as_version=4)
        nbformat.validate(nb)
        page = ROOT / f"{notebook.stem}.html"
        if not page.exists():
            continue
        html = page.read_text()
        if notebook.stem in APP_GALLERY:
            assert 'class="widget-demo"' in html, notebook
            assert html.count('id="live-example"') == 1, notebook
        if 'class="widget-demo"' not in html:
            continue
        assert html.index('id="usage"') < html.index('id="parameters"')
        if notebook.stem in APP_GALLERY:
            assert 'id="synchronized-state"' not in html, notebook
        else:
            assert html.index('id="parameters"') < html.index('id="synchronized-state"')
        assert 'id="constructor"' not in html
        cells = [cell.source for cell in nb.cells if cell.cell_type == "code"]
        expected_cells = 1 if notebook.stem == "timeline" else 2
        extra_cells = html.count('class="walkthrough-output"')
        assert len(cells) == expected_cells + extra_cells, notebook
        if notebook.stem == "htranscript":
            assert extra_cells == 2, notebook
        assert ('class="setup-toggle"' in html) == (expected_cells == 2)
        assert html.index(f"Out[{expected_cells}]:") < html.index('id="usage"')
        for code in cells:
            compile(code, str(notebook), "exec")
    index = json.loads((ROOT / "search.json").read_text())
    for entry in index:
        assert (ROOT / entry["href"]).is_file()
    expected = {f"{slug}.html" for _, items in GUIDES for slug, _ in items}
    assert {entry["href"] for entry in index} == expected
    assert len(notebooks) >= 14
    assert links > 0
    print(
        f"Validated {len(pages)} HTML pages, {len(notebooks)} notebooks, "
        f"{examples} embedded examples, and {links} JavaScript links."
    )


if __name__ == "__main__":
    main()
