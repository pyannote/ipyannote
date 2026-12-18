![ipyannote — Interactive audio widgets for Jupyter notebooks](.github/social-preview.png)

> Listen to a recording, follow who said what, and edit speaker turns directly in a Jupyter notebook.

We built `ipyannote` at [pyannoteAI](https://www.pyannote.ai/) to review speaker
diarization and transcription results. Drag a boundary on the waveform or change
a speaker label, then read the corrected annotations back in Python.

[Try it in your browser](https://pyannote.github.io/ipyannote/)

## Installation

```bash
uv add ipyannote
```

Or install with pip.

```bash
pip install ipyannote
```

## Your first widget

Run this cell in a Jupyter notebook to explore the bundled recording and its
speaker-attributed transcript.

```python
from ipyannote import sample
from ipyannote.apps import ITranscription

ITranscription(sample.AUDIO, sample.WORDS, sample.DIARIZATION)
```

Press play, then click a word to jump to that point in the recording.

## Documentation

Follow the [introductory tutorial](https://pyannote.github.io/ipyannote/)
to build the app above from individual [widgets](https://pyannote.github.io/ipyannote/widgets.html).
You can also try the [built-in applications](https://pyannote.github.io/ipyannote/applications.html)
or [embed an interactive view in a website](https://pyannote.github.io/ipyannote/embedding.html).

## Development

See the [development guide](https://pyannote.github.io/ipyannote/development.html)
to run [the example notebook](example.ipynb) from a checkout, rebuild the
JavaScript widgets, and preview the documentation locally.

## License

From [pyannoteAI](https://www.pyannote.ai/), with 💚. Released under the [MIT license](LICENSE).
