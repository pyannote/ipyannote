# Interactive documentation

Build from the repository root:

```sh
npm ci
npm run build
uv run --no-dev --extra doc python doc/build.py
uv run --no-dev --extra doc python doc/check.py
python3 -m http.server 8767 --directory doc/build/html
```

For live editing, run `./doc/preview.py` from the repository root and open
<http://127.0.0.1:8767/>. The preview rebuilds on edits to the guides, examples,
assets, and templates, then reloads the current page. Stop it with Ctrl+C.

The generator executes `examples.py`, exports real widget state and JavaScript
links, and renders Markdown guides into a static site. Each example also gets a
standalone HTML page and downloadable notebook. Source signatures and traits
are generated from the installed package. All runtime widget behavior comes
from ipyannote; the site does not emulate widget interactions.

- `source/`: authored guide pages.
- `catalog.py`: navigation, widget descriptions, and practical guidance.
- `examples.py`: executable code shared by live views and downloadable notebooks.
- `template.html`, `assets/`: responsive documentation shell, search, contents,
  copy buttons, and theme controls.
- `check.py`: local links/anchors, widget references and exported-link validation.

The introduction uses `source/introduction.md` for both the page and the
downloadable notebook. Mark a self-contained Python block with `<!-- live -->`
on the preceding line to execute it and embed its final widget. Other Python
blocks run in the notebook and can refer to objects from earlier cells.

The workflow in `.github/workflows/doc.yml` follows the pyannote-audio/core
pattern: PR and main-branch builds, a three-day artifact, and a main push deploy
via peaceiris/actions-gh-pages. Configure repository Pages to serve the root of
`gh-pages`. The eventual URL is https://pyannote.github.io/ipyannote/.
No deployment has been performed merely by adding these files.

The site uses relative URLs and can be served under `/ipyannote/` or another
subpath. The widget HTML manager and anywidget JS model are loaded from CDNs.
The notebooks use `ipyannote.sample` directly. It includes the first 30 seconds
of *How Pyannote Untangles Overlapping Speech* and simplified Precision-3
results. See `source/audio.md` for the sample constants, timestamps and score
format. The build also copies the WAV and JSON files to `assets/sample/` for
readers who want to inspect them.
Python-only callbacks and exclusive transport logic are explicitly described
where they do not survive static export.

Widget reference examples display the widget in one cell and include a separate setup cell when needed. The notebook stays pinned through Usage and Synchronized state. The setup cell, when present, collapses when the notebook pins and reopens when it unpins. Use the title bar to show or hide it at any time. Supporting Labels
instances remain undisplayed. The Synchronized state section displays live
values and lets readers edit supported settings directly. The Jupyter logo
marks settings that require a live notebook.
