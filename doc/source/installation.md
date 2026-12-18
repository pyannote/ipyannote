ipyannote requires Python 3.10 or newer. Use it in a notebook with support for Jupyter widgets and anywidget.

## Install with uv

```sh
uv add ipyannote
uv run jupyter lab
```

Or install with pip:

```sh
pip install ipyannote
jupyter lab
```

## Optional dependencies

| Extra | Install | Purpose |
| --- | --- | --- |
| `io` | `uv add ipyannote --extra io` | Non-WAV audio for the core widgets via torchcodec |
| `wer` | `uv add ipyannote --extra wer` | Speech-to-text error analysis with meeteval |
| `doc` | `uv add ipyannote --extra doc` | Build this documentation and its examples |
| `test` | `uv add ipyannote --extra test` | Run the test suite |

Decoding audio with TorchCodec requires compatible versions of PyTorch and FFmpeg. Follow the [TorchCodec installation instructions](https://github.com/meta-pytorch/torchcodec#installing-torchcodec) for your platform.

## Test the frontend

Run this cell in your notebook and compare the output with the live example below.

<!-- live -->
```python
from ipyannote import Controls

Controls()
```

Try clicking **Play**. The button should switch to **Pause**. You won’t hear audio until you link [Controls](controls.html) to a [Waveform](waveform.html).

If your notebook shows only text like `Controls()` or a blank output, restart the kernel and run the cell again. If the widget still doesn’t appear, see the [troubleshooting guide for blank widgets](troubleshooting.html#a-widget-is-blank).
