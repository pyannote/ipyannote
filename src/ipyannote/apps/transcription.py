from ipywidgets import HBox, VBox
from pyannote.core import Annotation

from ..blocks.controls import Controls
from ..blocks.htranscript import HTranscript
from ..blocks.labels import Labels
from ..blocks.waveform import Waveform
from ..utils.sync import js_sync, sync_views


class ITranscription(VBox):
    """Interactive transcription viewer"""

    def __init__(
        self,
        audio: str,
        transcription: list[dict],
        diarization: Annotation | list[dict] | None = None,
        labels: Labels | None = None,
    ):
        self._labels = labels if labels is not None else Labels()

        if diarization is None:
            diarization = transcription

        self._diarization = Waveform(
            audio=audio, annotation=diarization, labels=self._labels
        )
        self._transcript = HTranscript(transcript=transcription, labels=self._labels)

        # Both views register their speakers, including any missing attribution.
        if labels is None and "N/A" in self._labels.labels:
            self._labels["N/A"] = "#808080"

        self._controls = Controls()

        sync_views(self._controls, self._diarization, self._transcript)
        js_sync(self._controls, self._diarization, ["playing", "playback_rate"])

        super().__init__(
            [
                self._diarization,
                self._transcript,
                HBox([self._controls, self._labels]),
            ]
        )
