#!/usr/bin/env -S uv run --no-project --python 3.13 --with-editable .[doc] --with scipy>=1.16.3 --with livereload python
"""Serve the live documentation preview. Run ./doc/preview.py from the repo root."""

import subprocess
import sys

from livereload import Server


def rebuild():
    subprocess.run([sys.executable, "doc/build.py"], check=True)


if __name__ == "__main__":
    server = Server()
    for path in (
        "doc/source",
        "doc/assets",
        "src/ipyannote/sample",
        "doc/template.html",
        "doc/build.py",
        "doc/catalog.py",
        "doc/examples.py",
        "doc/parameters.py",
        "SHORTCUTS.md",
        "LICENSE",
    ):
        server.watch(path, rebuild)
    rebuild()
    server.serve(root="doc/build/html", host="127.0.0.1", port=8767, live_css=False)
