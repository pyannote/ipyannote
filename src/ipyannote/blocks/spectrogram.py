from pathlib import Path
from typing import Mapping

import anywidget
import numpy as np
from traitlets import Bool, Float, Integer, Unicode

from ipyannote.utils.audio import to_base64
from ipyannote.utils.load import load_audio


class Spectrogram(anywidget.AnyWidget):
    """Display audio spectrogram

    Parameters
    ----------
    audio : str | Path | Mapping
        Path to an audio file or a dict with 'waveform' and 'sample_rate' keys.
    height : int, optional
        Height of the spectrogram in pixels.
    display_labels : bool, default=True
        Whether to display frequency labels on the y-axis.
    split_channels : bool, default=False
        Whether to split channels into separate spectrograms.
    fft_samples : int, optional
        FFT resolution. Have to be a power of 2.
        Defaults to 1024 samples.
    min_freq : int, optional
        Minimum frequency to display in the spectrogram (in Hz).
        Defaults to 0 Hz.
    max_freq : int, optional
        Maximum frequency to display in the spectrogram (in Hz).
        Defaults to 8000 Hz.
    scale: str, optional
        Frequency scale to use for the spectrogram. Can be one of:
        - 'linear': Standard linear frequency scale (0-20kHz)
        - 'logarithmic': Logarithmic scale, better for low frequencies
        - 'mel': Mel scale based on human hearing perception (default)
        - 'bark': Bark scale for psychoacoustic analysis
        - 'erb': ERB scale for auditory filter modeling
    window_func: str, optional
        The window function to use. Can be one of:
         - 'bartlett'
         - 'bartlettHann'
         - 'blackman'
         - 'cosine'
         - 'gauss'
         - 'hamming'
         - 'hann' (default)
         - 'lanczoz'
         - 'rectangular'
         - 'triangular'

    """

    _esm = Path(__file__).parent.parent / "static" / "spectrogram.js"
    _css = Path(__file__).parent.parent / "static" / "spectrogram.css"

    # used to pass audio to the frontend
    audio_as_base64 = Unicode().tag(sync=True)

    # used to synchronize players
    current_time = Float(0.0).tag(sync=True)
    scroll_time = Float().tag(sync=True)
    zoom = Float().tag(sync=True)

    # display options
    height = Integer(allow_none=True).tag(sync=True)
    display_labels = Bool(True).tag(sync=True)
    split_channels = Bool(False).tag(sync=True)
    fft_samples = Integer(1024).tag(sync=True)

    # frequency traits
    min_freq = Integer(0).tag(sync=True)  # Hz
    max_freq = Integer(8000).tag(sync=True)  # Hz
    scale = Unicode("mel").tag(sync=True)
    window_func = Unicode("hann").tag(sync=True)

    def __init__(
        self,
        audio: str | Path | Mapping | None = None,
        height: int | None = None,
        display_labels: bool = True,
        split_channels: bool = False,
        fft_samples: int = 1024,
        min_freq: int = 0,
        max_freq: int = 8000,
        scale: str = "mel",
        window_func: str = "hann",
        **kwargs,
    ):
        super().__init__(**kwargs)

        if audio is not None:
            self.audio = audio

        self.height = height
        self.display_labels = display_labels
        self.split_channels = split_channels
        self.fft_samples = fft_samples

        self.min_freq = min_freq
        self.max_freq = max_freq
        self.scale = scale
        self.window_func = window_func

    @property
    def audio(self) -> str:
        raise NotImplementedError("This is a write-only property")

    @audio.setter
    def audio(self, audio: str | Path | Mapping):
        in_memory_audio = load_audio(audio)
        waveform = in_memory_audio["waveform"]
        sample_rate = in_memory_audio["sample_rate"]

        waveform = waveform.astype(np.float32)
        waveform /= np.max(np.abs(waveform)) + 1e-8
        self.audio_as_base64 = to_base64(waveform, sample_rate)

    @audio.deleter
    def audio(self):
        sample_rate = 16000
        waveform = np.zeros((sample_rate,), dtype=np.float32)
        self.audio_as_base64 = to_base64(waveform, sample_rate)
