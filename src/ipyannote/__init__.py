import importlib.metadata

from .apps.annotation import IAnnotation
from .blocks.controls import Controls
from .blocks.htranscript import HTranscript
from .blocks.labels import Labels
from .blocks.series import ChunkedFeatures, Features, TimeSeries
from .blocks.vtranscript import VTranscript
from .blocks.waveform import Waveform

try:
    __version__ = importlib.metadata.version("ipyannote")
except importlib.metadata.PackageNotFoundError:
    __version__ = "unknown"


__all__ = [
    "ChunkedFeatures",
    "Controls",
    "Features",
    "HTranscript",
    "IAnnotation",
    "Labels",
    "TimeSeries",
    "VTranscript",
    "Waveform",
]
