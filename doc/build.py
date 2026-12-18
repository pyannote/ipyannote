"""Build the interactive static documentation; run from the repository root."""

import hashlib
import importlib
import inspect
import json
import re
import shutil
from html import escape
from importlib.resources import files
from pathlib import Path

import markdown
import nbformat
from catalog import (
    APP_GALLERY,
    GUIDES,
    WIDGET_ICONS,
    WIDGETS,
    inspector_hints,
    state_availability,
    state_description,
    state_editors,
    state_example,
)
from ipywidgets.embed import dependency_state, embed_snippet
from parameters import parameter_help
from pygments.formatters import HtmlFormatter

import ipyannote
from examples import (
    EXAMPLES,
    GALLERY,
    WIDGET_EXAMPLES,
    example_cells,
    execute_cell,
    gallery_widgets,
)
from ipyannote.utils.trait_inspector import TraitInspector

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "build" / "html"


def render(text):
    engine = markdown.Markdown(
        extensions=["fenced_code", "tables", "toc", "codehilite", "attr_list"],
        extension_configs={
            "toc": {"toc_depth": "2-3"},
            "codehilite": {"guess_lang": False},
        },
    )
    body = engine.convert(text)
    return body, engine.toc


def resolve(path):
    module, name = path.rsplit(".", 1)
    return getattr(importlib.import_module(module), name)


def signature(cls):
    params = inspect.signature(cls).parameters.values()
    return cls.__name__ + "(\n" + "".join(f"    {param},\n" for param in params) + ")"


def align_shortcuts(source):
    """Align modifiers in a separate column beside each shortcut."""

    def format_cell(match):
        if "mouse wheel" in match[1]:
            return match[1]
        inputs = re.split(r" (?:/|or) ", match[1].strip())
        rows = []
        for binding in inputs:
            base, plus, modifier = binding.partition(" + ")
            rows.append(
                f'<span class="shortcut-row"><span>{base}</span>'
                f"<span>{plus}{modifier}</span></span>"
            )
        return " ".join(rows)

    return re.sub(r"(?<=\| )(<kbd>[^|]+)(?=\|)", format_cell, source)


def constructor_parameters(slug, cls):
    items = []
    for name, parameter in inspect.signature(cls).parameters.items():
        kind, description, example = parameter_help(slug, name)
        if parameter.kind == inspect.Parameter.VAR_KEYWORD:
            label, requirement = "**" + name, "Optional keyword arguments"
        elif parameter.default is inspect.Parameter.empty:
            label, requirement = name, "Required"
        else:
            label = name
            requirement = (
                f"Optional · default: <code>{escape(repr(parameter.default))}</code>"
            )
        prose, _ = render(description)
        if example is not None:
            prose += (
                '<p class="parameter-example"><span>Example value</span> '
                f"<code>{escape(example)}</code></p>"
            )
        items.append(
            f'<dt><code>{escape(label)}</code> <span class="parameter-type">{escape(kind)}</span>'
            f'<span class="parameter-default">{requirement}</span></dt>'
            f"<dd>{prose}</dd>"
        )
    return '<dl class="parameter-list">' + "".join(items) + "</dl>"


def class_page(slug, rows):
    path, intro, notes, example = WIDGETS[slug]
    cls = resolve(path)
    module, name = path.rsplit(".", 1)
    heading = "" if slug in WIDGET_EXAMPLES else "## Live example\n\n"
    text = f"""{intro}

{heading}{{{{example:{example}}}}}

## Usage

```python
from {module} import {name}

{signature(cls)}
```

{notes.strip()}

### Parameters

{constructor_parameters(slug, cls)}

"""
    usage_examples = ROOT / "source" / f"{slug}.md"
    if usage_examples.is_file():
        text += usage_examples.read_text().strip() + "\n\n"
    if not rows:
        return text

    text += "## Synchronized state\n\n"
    attribute, value, action = {
        "labels": ("active_label", '"SPEAKER_01"', "Select the second speaker"),
        "controls": ("playback_rate", "1.5", "Set playback speed to 1.5×"),
    }.get(slug, ("current_time", "10.0", "Move the playhead to 10 seconds"))
    text += f"""**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.{attribute})  # Read the current value
widget.{attribute} = {value}  # {action}
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

"""
    if any(not row.get("editor") and row.get("availability") for row in rows):
        text += (
            'The Jupyter <img class="jupyter-icon" src="assets/jupyter.svg" alt="" '
            'width="18" height="20"> icon marks settings that need a live notebook. '
        )
    text += "To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.\n\n"
    if slug == "waveform":
        text += "Click the waveform first to use [keyboard and gamepad shortcuts](shortcuts.html).\n\n"
    text += "{{traits:" + slug + "}}\n"
    return text


def reference_page():
    text = "Import paths and signatures are generated from the current source at build time. Widget guides include runnable examples and state traits.\n\n## Widgets and applications\n\n| Class | Import path | Guide |\n| --- | --- | --- |\n"
    for slug, (path, _, _, _) in WIDGETS.items():
        text += f"| `{path.rsplit('.', 1)[1]}` | `{path}` | [{slug}]({slug}.html) |\n"
    text += "\n## Synchronization and data utilities\n"
    paths = [
        "ipyannote.utils.sync.sync_views",
        "ipyannote.utils.sync.js_sync",
        "ipyannote.utils.sync.sync",
        "ipyannote.utils.sync.exclusive_sync",
        "ipyannote.utils.load.load_audio",
    ]
    for path in paths:
        function = resolve(path)
        text += f"\n### {function.__name__}\n\n`{path}`\n\n```python\n{signature(function)}\n```\n"
        doc = inspect.getdoc(function)
        if doc:
            text += f"<details><summary>Parameters and behavior</summary><pre>{escape(doc)}</pre></details>\n"
    return text


def notebook(name):
    cells = example_cells(name)
    run = "run both cells in order" if len(cells) == 2 else "run the cell"
    nb = nbformat.v4.new_notebook(
        cells=[
            nbformat.v4.new_markdown_cell(
                "# ipyannote: " + name + "\n\n"
                f"Install ipyannote and any optional dependencies required by this example, then {run}."
            ),
            *(nbformat.v4.new_code_cell(cell) for cell in cells),
        ],
        metadata={
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3",
            }
        },
    )
    nbformat.write(nb, OUT / "notebooks" / f"{name}.ipynb")


def notebook_window(sources, output, filename="ipyannote.ipynb", live=False, start=1):
    rows = []
    for number, cell_source in enumerate(sources, start=start):
        cell, _ = render("```python\n" + cell_source + "\n```")
        rows.append(
            f'<div class="nb-row"><span class="nb-prompt">In [{number}]:</span>'
            + cell
            + "</div>"
        )
        if output and number == start + len(sources) - 1:
            rows.append(
                f'<div class="nb-row nb-output"><span class="nb-prompt">Out[{number}]:</span>'
                + output
                + "</div>"
            )
    classes = "notebook-example browser-window" + (" live-example" if live else "")
    toggle = (
        '<button type="button" class="setup-toggle" aria-expanded="true">Hide sample setup cell</button>'
        if live and len(sources) == 2
        else ""
    )
    return (
        f'<div class="{classes}">'
        '<div class="browser-bar notebook-window-header"><div class="browser-tabs">'
        '<span class="window-lights" aria-hidden="true"><i></i><i></i><i></i></span>'
        f"<span>{escape(filename)}</span>{toggle}</div></div>"
        + "".join(rows)
        + "</div>"
    )


def example_notebook(name, view_script, prefix=""):
    cells = example_cells(name)
    output = (
        '<div class="example-body"><p class="example-status" role="status">Loading widgets…</p>'
        + view_script
        + "</div>"
    )
    return (
        notebook_window(cells, output, f"{name}.ipynb", live=True)
        + f'<div class="example-actions"><a href="{prefix}notebooks/{name}.ipynb" download>Download notebook</a></div>'
    )


def export_state(views):
    # jslink is exported only when both endpoints are in the dependency graph.
    # Keep undisplayed color sources in the state, including those of nested plots.
    dependencies = set(views)
    pending = list(views)
    while pending:
        widget = pending.pop()
        pending.extend(getattr(widget, "children", ()))
        labels = getattr(widget, "_labels", None)
        if isinstance(labels, ipyannote.Labels):
            dependencies.add(labels)
    return dependency_state(list(dependencies), drop_defaults=False)


def walkthrough(slug, source, *, usage=None):
    """Build the page and notebook from the same sequence of Markdown and code."""
    # Widget guides already have a demo notebook. Append only the authored
    # usage examples, leaving the generated signature and trait snippets alone.
    path_nb = OUT / "notebooks" / f"{slug}.ipynb"
    if usage is not None:
        nb = nbformat.read(path_nb, as_version=4)
        number_offset = len(example_cells(slug))
    else:
        nb = nbformat.v4.new_notebook()
        number_offset = 0
    cells, windows = nb.cells, []
    # Live cells are self-contained. Python-only follow-up cells run in Jupyter.
    parts = re.split(
        r"(<!-- live -->\n\s*)?```python\n(.*?)\n```", usage or source, flags=re.DOTALL
    )
    prose = parts[0]
    page = [prose]
    for number, (live, code, following) in enumerate(
        zip(parts[1::3], parts[2::3], parts[3::3]), 1
    ):
        # Make guide links usable from the downloaded notebook.
        notes = re.sub(
            r"\]\((?!https?://)([^)]+)\)",
            r"](https://pyannote.github.io/ipyannote/\1)",
            prose,
        )
        cells.extend(
            [
                nbformat.v4.new_markdown_cell(notes.strip()),
                nbformat.v4.new_code_cell(code),
            ]
        )
        output = ""
        if live:
            view = execute_cell(code, f"{slug}-{number}")
            snippet = embed_snippet(
                [view], state=export_state([view]), drop_defaults=False
            )
            path = f"examples/{slug}-{number}.html"
            title = re.findall(r"^#+ (.+)$", prose, re.MULTILINE)
            title = escape(title[-1] if title else "ITranscription", quote=True)
            (OUT / path).write_text(
                '<!doctype html><html lang="en"><head><meta charset="utf-8">'
                f'<title>{title}</title></head><body style="margin:0">'
                + snippet
                + "</body></html>"
            )
            output = (
                f'<iframe class="walkthrough-output" loading="lazy" title="{title}" '
                f'src="{path}"></iframe>'
            )
        windows.append(
            notebook_window(
                [code], output, f"{slug}.ipynb", start=number_offset + number
            )
        )
        page.extend([f"{{{{cell:{number}}}}}", following])
        prose = following
    closing = prose.split("## Explore further")[0].strip()
    closing = re.sub(
        r"\]\((?!https?://)([^)]+)\)",
        r"](https://pyannote.github.io/ipyannote/\1)",
        closing,
    )
    cells.append(nbformat.v4.new_markdown_cell(closing))
    nbformat.write(nb, path_nb)
    content = "".join(page)
    body, toc = render(source.replace(usage, content) if usage else content)
    for number, window in enumerate(windows, 1):
        body = body.replace(f"<p>{{{{cell:{number}}}}}</p>", window)
    return body, toc


def render_gallery(names, captions, views):
    cards = []
    snippet = embed_snippet(views, state=export_state(views), drop_defaults=False)
    marker = '<script type="application/vnd.jupyter.widget-view+json">'
    loader, *scripts = snippet.split(marker)
    for (slug, caption), script in zip(captions.items(), scripts, strict=True):
        name = escape(names[slug])
        if slug in WIDGET_ICONS:
            badge = (
                f'<svg class="widget-icon" viewBox="0 0 24 24" aria-hidden="true">'
                f'<path d="{WIDGET_ICONS[slug]}"/></svg>'
            )
        else:
            badge = f"<code>{escape(WIDGETS[slug][0].split('.')[-1])}</code>"
        cards.append(
            f'<section class="widget-card widget-{slug}">{badge}'
            f'<h2><a href="{slug}.html">{name}</a></h2><p>{escape(caption)}</p>'
            f'<div class="gallery-output">{marker}{script}</div>'
            "</section>"
        )
    return loader, '<div class="widget-gallery">' + "".join(cards) + "</div>"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for directory in ["examples", "notebooks", "sources"]:
        (OUT / directory).mkdir(exist_ok=True)
    shutil.copytree(ROOT / "assets", OUT / "assets", dirs_exist_ok=True)
    (OUT / "assets" / "highlight.css").write_text(
        HtmlFormatter(style="friendly").get_style_defs(".codehilite")
    )
    (OUT / ".nojekyll").touch()
    sample_dir = OUT / "assets" / "sample"
    sample_dir.mkdir(exist_ok=True)
    for filename in ("excerpt.wav", "metadata.json"):
        (sample_dir / filename).write_bytes(
            files("ipyannote.sample").joinpath(filename).read_bytes()
        )
    app_views = {}
    exports = {}
    trait_rows = {}
    for name in EXAMPLES:
        view = execute_cell(EXAMPLES[name], name)
        if name in APP_GALLERY:
            app_views[name] = view
        exported = [view]
        if name in WIDGET_EXAMPLES:
            # Seed the exported colors before browser-side links initialize.
            if isinstance(view, ipyannote.TimeSeries):
                view.labels = view._labels.labels.copy()
            traits = {
                key: trait
                for key, trait in view.traits().items()
                if trait.metadata.get("sync")
                and not key.startswith("_")
                and key
                not in {"layout", "tabbable", "tooltip", "children", "box_style"}
            }
            editors = state_editors(name, view)
            inspector = TraitInspector(
                view,
                names=sorted(traits),
                interactions=inspector_hints(name),
                descriptions={
                    key: state_description(name, key).replace("`", "") for key in traits
                },
                examples={key: state_example(name, key) for key in traits},
                editors=editors,
                availability={
                    key: state_availability(name, key)
                    for key in traits
                    if key not in editors
                },
            )
            inspector.rows = [
                dict(row, title=f"widget.{row['name']}") for row in inspector.rows
            ]
            trait_rows[name] = inspector.rows
            exported.append(inspector)
        state = export_state(exported)
        snippet = embed_snippet(exported, state=state, drop_defaults=False)
        marker = '<script type="application/vnd.jupyter.widget-view+json">'
        parts = snippet.split(marker)
        loader, view_script = parts[0], marker + parts[1]
        inspector_script = marker + parts[2] if len(parts) > 2 else ""
        exports[name] = loader, view_script, inspector_script
        notebook(name)
        (OUT / "examples" / f"{name}.html").write_text(
            '<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<link rel="stylesheet" href="../assets/site.css">'
            '<link rel="stylesheet" href="../assets/highlight.css">'
            '<script src="../assets/site.js" defer></script>'
            f'<title>ipyannote · {name}</title></head><body class="embed-page">'
            '<p class="embed-caption">Interactive example · How Pyannote Untangles Overlapping Speech.</p>'
            + loader
            + ('<div class="widget-demo">' if inspector_script else "")
            + example_notebook(name, view_script, prefix="../")
            + inspector_script
            + ("</div>" if inspector_script else "")
            + '<p class="embed-caption">From <a href="https://www.pyannote.ai">pyannoteAI</a>, with 💚. MIT licensed.</p></body></html>'
        )
        print("Executed and exported:", name)
    css_version = hashlib.sha256(
        (OUT / "assets" / "site.css").read_bytes()
    ).hexdigest()[:12]
    template = (
        (ROOT / "template.html").read_text().replace("@@CSS_VERSION@@", css_version)
    )
    # Inline the mark so the header works even when external SVG references fail.
    logo = (OUT / "assets" / "favicon.svg").read_text().strip()
    template = template.replace(
        "@@LOGO_VERSION@@", hashlib.sha256(logo.encode()).hexdigest()[:12]
    )
    template = template.replace(
        "@@LOGO@@", logo.replace("<svg ", '<svg aria-hidden="true" ')
    )
    js_version = hashlib.sha256((OUT / "assets" / "site.js").read_bytes()).hexdigest()[
        :12
    ]
    template = template.replace("@@JS_VERSION@@", js_version)
    pages = [(group, slug, title) for group, items in GUIDES for slug, title in items]
    search = []
    for i, (group, slug, title) in enumerate(pages):
        if slug in WIDGETS:
            source = class_page(slug, trait_rows.get(slug, []))
        elif slug == "reference":
            source = reference_page()
        elif slug == "shortcuts":
            source = align_shortcuts((ROOT.parent / "SHORTCUTS.md").read_text())
            layout = (ROOT / "source" / "gamepad.html").read_text()
            source = f"""Click the [Waveform](waveform.html) before using shortcuts. To check your controller, try the [gamepad layout and tester](#gamepad-layout "Gamepad input is supported only in Google Chrome.") below.

{source}

## Gamepad layout and tester {{#gamepad-layout}}

Press a button on your controller, then move the sticks or try a button combination. The diagram shows your inputs as you go.

{layout}

The diagram uses Xbox-style labels and the [standard gamepad layout](https://w3c.github.io/gamepad/#remapping). On Nintendo controllers, follow the button positions. A and B swap places, as do X and Y."""
            for side in ("left", "right"):
                stick = f"<kbd>{side[0].upper()} 🕹️</kbd>"
                hint = f"Press the {side} stick straight down until it clicks"
                source = source.replace(
                    f"{stick} <kbd>⊙</kbd>",
                    f'{stick} <kbd title="{hint}" aria-label="{hint}">Press</kbd>',
                )
                source = source.replace(
                    stick,
                    f'<kbd class="stick-{side}" role="img" title="{side} stick" '
                    f'aria-label="{side} stick"><span>🕹️</span><span>🕹️</span></kbd>',
                )
            for device, icon in (("Mouse", ""), ("Keyboard", "⌨️"), ("Gamepad", "🎮")):
                source = source.replace(
                    f"| {device} |",
                    f'| <span role="img" aria-label="{device}" title="{device}">{icon}</span> |',
                )
        elif slug == "license":
            source = (
                "**MIT licensed. Free to use, including commercially.**\n\nFrom [pyannoteAI](https://www.pyannote.ai), with 💚.\n\nKeep the copyright and permission notice when distributing copies or substantial portions of the software. API processing is a separate service and may incur charges.\n\n## MIT License\n\n```text\n"
                + (ROOT.parent / "LICENSE").read_text()
                + "\n```\n\n## Font license\n\nThis documentation bundles Inter under its [SIL Open Font License](assets/Inter-LICENSE.txt).\n"
            )
        else:
            source = (ROOT / "source" / f"{slug}.md").read_text()
        if "<!-- live -->" in source:
            usage = None
            if slug in WIDGET_EXAMPLES:
                usage = (ROOT / "source" / f"{slug}.md").read_text().strip()
            body, toc = walkthrough(slug, source, usage=usage)
        else:
            body, toc = render(source)
        loaders = []
        if slug in ("widgets", "applications"):
            names = dict(dict(GUIDES)[group])
            captions = GALLERY if slug == "widgets" else APP_GALLERY
            views = (
                gallery_widgets()
                if slug == "widgets"
                else [app_views[key] for key in captions]
            )
            loader, gallery = render_gallery(names, captions, views)
            loaders.append(loader)
            body = body.replace("<p>{{gallery}}</p>", gallery)
        for name in re.findall(r"\{\{example:(\w+)\}\}", source):
            loader, view_script, inspector_script = exports[name]
            loaders.append(loader)
            example = example_notebook(name, view_script)
            if name == slug and slug in WIDGETS:
                # Keep the notebook pinned through the end of its guide.
                # Application pages already have a "Live example" heading.
                anchor = ' id="live-example"' if inspector_script else ""
                example = f'<div class="widget-demo"{anchor}>' + example
                body += "</div>"
            body = body.replace(f"<p>{{{{example:{name}}}}}</p>", example)
            body = body.replace(f"<p>{{{{traits:{name}}}}}</p>", inspector_script)
        nav = ""
        for navgroup, items in GUIDES:
            landing, first_title = items[0]
            has_overview = first_title == navgroup
            current = (
                ' class="current" aria-current="page"'
                if has_overview and landing == slug
                else ""
            )
            nav += (
                f'<div class="nav-group"><h2><a href="{landing}.html"{current}>'
                f"{escape(navgroup)}</a></h2>"
            )
            for item, label in items[1:] if has_overview else items:
                current = ' class="current" aria-current="page"' if item == slug else ""
                nav += f'<a href="{item}.html"{current}>{escape(label)}</a>'
            nav += "</div>"
        pagination = ""
        for offset, label in [(-1, "Previous"), (1, "Next")]:
            if 0 <= i + offset < len(pages):
                _, target, target_title = pages[i + offset]
                pagination += f'<a href="{target}.html"><small>{label}</small>{escape(target_title)}</a>'
        description = re.sub(r"<[^>]*>", "", source.split("\n")[0])[:180]
        values = {
            "TITLE": escape(title),
            "DESCRIPTION": escape(description, quote=True),
            "GROUP": escape(group),
            "BODY_CLASS": "widget-reference"
            if slug in WIDGET_EXAMPLES
            else slug + "-page",
            "VERSION": escape(ipyannote.__version__.split("+")[0]),
            "NAV": nav,
            "BODY": body,
            "TOC": toc,
            "PAGINATION": pagination,
            "LOADER": "\n".join(loaders),
            "SOURCE": f"sources/{slug}.md",
        }
        html = template
        for key, value in values.items():
            html = html.replace("@@" + key + "@@", value)
        (OUT / f"{slug}.html").write_text(html)
        readable_source = source.replace("<!-- live -->\n", "")
        if slug in WIDGET_EXAMPLES:
            sections = []
            for row in trait_rows[slug]:
                key = row["name"]
                hints = " ".join(
                    f"**{device}** {tip}" for device, tip in row["interactions"].items()
                )
                sections.append(
                    f"### `{row['title']}` · {row['type']}\n\n{state_description(slug, key)}\n\n"
                    f"Example `{row['example']}`\n\n{hints}\n\n"
                    + (
                        "Editable in the demo."
                        if row["editor"]
                        else "Requires Jupyter. " + row["availability"]
                    )
                )
            readable_source = readable_source.replace(
                "{{traits:" + slug + "}}", "\n\n".join(sections)
            )
        if slug in ("widgets", "applications"):
            readable_source = source.replace(
                "{{gallery}}",
                "\n".join(
                    f"- [{names[key]}]({key}.html) — {caption}"
                    for key, caption in captions.items()
                ),
            )
        for name in re.findall(r"\{\{example:(\w+)\}\}", source):
            readable_source = readable_source.replace(
                f"{{{{example:{name}}}}}",
                "".join(
                    "```python\n" + cell + "\n```\n\n" for cell in example_cells(name)
                )
                + f"Download the runnable notebook: ../notebooks/{name}.ipynb\n",
            )
        (OUT / "sources" / f"{slug}.md").write_text(readable_source)
        if slug == "introduction":
            (OUT / "index.html").write_text(html)
        search.append(
            {
                "title": title,
                "group": group,
                "href": f"{slug}.html",
                "text": readable_source,
            }
        )
    (OUT / "search.json").write_text(json.dumps(search))
    (OUT / "llms.txt").write_text(
        "# ipyannote\n\nMIT-licensed interactive audio widgets.\n\n"
        + "\n".join(f"- [{title}](sources/{slug}.md)" for _, slug, title in pages)
    )
    print(f"Built {len(pages)} pages and {len(exports)} live examples at {OUT}")


if __name__ == "__main__":
    main()
