import base64
import io
from pathlib import Path

import anywidget
import numpy as np
import scipy.io.wavfile
from pyannote.core import Annotation, Segment
from traitlets import Bool, Dict, Float, List, Unicode, validate
from typing import Mapping

from ..utils.sync import js_sync
from ..utils.audio import to_base64
from ..utils.load import load_audio
from .labels import Labels


class Waveform(anywidget.AnyWidget):
    """Display audio waveform with annotation

    Parameters
    ----------
    audio : str, Path or {"waveform": torch.Tensor, "sample_rate": int}, optional
        Can be either:
        - a path to an audio file (wav or any format supported by `torchcodec`)
        - a preloaded audio as a mapping with 'waveform' (torch.Tensor)
            and 'sample_rate' (int) keys.
    annotation : Annotation or list of dict, optional
        Annotation to display on top of the waveform. If list of dict is provided,
        each dict must have keys: 'start', 'end', 'label' and optionally 'id'.
    labels : Labels, optional
        Labels widget to use for managing segment labels.
    markers : list of dict, optional
        Time markers to display as vertical lines on the waveform. Each dict must
        have a 'time' key (in seconds) and may optionally include 'label', 'id'
        and 'color' (hex string).
    """

    _esm = Path(__file__).parent.parent / "static" / "waveform.js"
    _css = Path(__file__).parent.parent / "static" / "waveform.css"

    # used to pass audio to the frontend
    audio_as_base64 = Unicode().tag(sync=True)

    # used to synchronize pool of labels
    labels = Dict(key_trait=Unicode(), value_trait=Unicode()).tag(sync=True)
    active_label = Unicode(None, allow_none=True).tag(sync=True)

    # duration of the loaded audio (in seconds), updated whenever `audio` is set
    duration = Float(0.0).tag(sync=True)

    # used to synchronize players
    current_time = Float(0.0).tag(sync=True)
    scroll_time = Float(0.0).tag(sync=True)
    zoom = Float().tag(sync=True)

    playing = Bool(False).tag(sync=True)
    playback_rate = Float(1.0).tag(sync=True)

    # whether to play a short beep sound when going through annotations' boundaries
    beep = Bool(False).tag(sync=True)

    # gap visualization threshold (in milliseconds)
    gap_threshold_ms = Float(200.0).tag(sync=True)

    # list of segments
    segments = List(
        Dict(
            per_key_traits={
                "start": Float(),
                "end": Float(),
                "label": Unicode(),
                "id": Unicode(),
                "active": Bool(),
            }
        )
    ).tag(sync=True)

    active_segment_id = Unicode(None, allow_none=True).tag(sync=True)

    # list of time markers (vertical lines at specific time points)
    markers = List(Dict()).tag(sync=True)

    @validate("markers")
    def _normalize_markers(self, proposal):
        normalized = []
        for i, marker in enumerate(proposal["value"]):
            if "time" not in marker:
                raise ValueError("Each marker must have a 'time' key.")
            normalized.append(
                {
                    "time": float(marker["time"]),
                    "label": str(marker.get("label", "")),
                    "id": str(marker.get("id", f"marker-{i}")),
                    "color": str(marker.get("color", "#e11d48")),
                }
            )
        return normalized

    def __init__(
        self,
        audio: str | Path | Mapping | None = None,
        annotation: Annotation | list[dict] | None = None,
        labels: Labels | None = None,
        markers: list[dict] | None = None,
        **kwargs,
    ):
        super().__init__(**kwargs)

        # Initialize cache for segmens dictionary lookups
        self._segments_dict_cache: dict[str, dict] | None = None
        self._segments_list_id = None

        self._labels = labels or Labels()
        js_sync(self._labels, self, ["labels", "active_label"])

        if audio is not None:
            self.audio = audio

        if annotation is not None:
            self.annotation = annotation

        if markers is not None:
            self.markers = markers

    @property
    def audio(self) -> str:
        raise NotImplementedError("This is a write-only property")

    @audio.setter
    def audio(self, audio: str | Path | Mapping):
        # reset annotation and markers when audio changes
        del self.annotation
        self.markers = []

        in_memory_audio = load_audio(audio)
        waveform = in_memory_audio["waveform"]
        sample_rate = in_memory_audio["sample_rate"]

        waveform = waveform.astype(np.float32)
        waveform /= np.max(np.abs(waveform)) + 1e-8
        self.duration = waveform.shape[0] / sample_rate
        self.audio_as_base64 = to_base64(waveform, sample_rate)

    @audio.deleter
    def audio(self):
        # reset annotation and markers when audio changes
        del self.annotation
        self.markers = []

        sample_rate = 16000
        waveform = np.zeros((sample_rate,), dtype=np.float32)
        self.duration = waveform.shape[0] / sample_rate
        self.audio_as_base64 = to_base64(waveform, sample_rate)

    @property
    def annotation(self) -> Annotation:
        annotation = Annotation()
        for region in self.segments:
            segment = Segment(region["start"], region["end"])
            annotation[segment, region["id"]] = region["label"]
        return annotation

    @annotation.setter
    def annotation(self, annotation: Annotation | list[dict]):
        regions = []

        if annotation is None:
            regions = []

        elif isinstance(annotation, list):
            for r, region in enumerate(annotation):
                regions.append(
                    {
                        "start": region["start"],
                        "end": region["end"],
                        "id": region.get("id", f"segment-{r}"),
                        "label": region.get("label", region.get("speaker", "N/A")),
                        "active": False,
                    }
                )

        elif isinstance(annotation, Annotation):
            for segment, track_id, label in annotation.rename_tracks(
                "string"
            ).itertracks(yield_label=True):
                regions.append(
                    {
                        "start": segment.start,
                        "end": segment.end,
                        "id": track_id,
                        "label": label,
                        "active": False,
                    }
                )

        else:
            raise ValueError(
                "`annotation` must be either a pyannote.core.Annotation instance or a list of dicts"
            )

        # ensure that all labels are registered in self._labels before updating self.segments
        # (syncing happens only once **after** exiting hold_sync context manager)
        with self._labels.hold_sync():
            for region in regions:
                _ = self._labels[region["label"]]

        self.segments = regions

    @annotation.deleter
    def annotation(self):
        self.segments = []

    def _get_segments_dict(self) -> dict[str, dict]:
        """Build a cached dictionary for O(1) segment lookup by ID.
        
        Cache is invalidated when segments list is replaced (detected via object id).
        
        Returns
        -------
        dict
            Dictionary with segment IDs as keys and segment dicts as values
        """
        # Check if segments list has changed (new list object)
        current_list_id = id(self.segments)
        if current_list_id != self._segments_list_id or self._segments_dict_cache is None:
            # Rebuild cache
            self._segments_dict_cache = {segment["id"]: segment for segment in self.segments}
            self._segments_list_id = current_list_id
        return self._segments_dict_cache

    @property
    def active_segment(self) -> dict | None:
        if self.active_segment_id is None:
            return None
        segments_dict = self._get_segments_dict()
        return segments_dict.get(self.active_segment_id)
