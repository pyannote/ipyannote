## Set up a checkout

```sh
git clone https://github.com/pyannote/ipyannote.git
cd ipyannote
uv sync
npm ci
npm run build
uv run jupyter lab example.ipynb
```

The Python package lives in `src/ipyannote`. Frontend TypeScript lives in `js`; esbuild generates the assets in `src/ipyannote/static`. Rebuild the assets after editing TypeScript, or use `npm run dev` while developing.

## Build this documentation

```sh
npm ci
npm run build
uv run --no-dev --extra doc python doc/build.py
python3 -m http.server 8767 --directory doc/build/html
```

`doc/source` contains the guide Markdown. Widget pages combine authored explanations with signatures and trait definitions from the installed package. `doc/examples.py` contains executable examples: the build runs each one, embeds its widget state, and produces a downloadable notebook with the same source. The pages use relative links and can be hosted at a project subpath.

## Validate

```sh
uv run --no-dev --extra test python -m pytest tests
uv run --no-dev --extra doc python doc/check.py
npm run typecheck
```

The docs check validates local links and anchors, exported widget references, and serialized synchronization links. It does not replace visual testing in target browsers.

## Contribute

Open an issue or pull request in [the repository](https://github.com/pyannote/ipyannote). Include the environment, a short reproducible example, and the observed behavior. The project is [MIT licensed](license.html).
