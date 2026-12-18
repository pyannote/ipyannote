from ipywidgets import HBox, VBox
from pyannote.core import Annotation
from pyannote.metrics.diarization import DiarizationErrorRate
from pyannote.metrics.errors.identification import IdentificationErrorAnalysis

from ..blocks.controls import Controls
from ..blocks.labels import Labels
from ..blocks.waveform import Waveform
from ..utils.sync import exclusive_sync, js_sync, sync_views


class IDiarizationErrorRate(VBox):
    def __init__(
        self,
        audio: str,
        reference: Annotation,
        hypothesis: Annotation,
        permutation_invariant: bool = False,
    ):
        self.permutation_invariant = permutation_invariant

        # common set of speaker labels
        self._labels_speaker = Labels()

        # reference and hypothesis waveforms...
        self._waveform_reference = Waveform(audio=audio, labels=self._labels_speaker)
        self._waveform_hypothesis = Waveform(audio=audio, labels=self._labels_speaker)

        # set of error labels
        self._labels_diff = Labels(
            {
                "false alarm": "#00ff00",
                "missed detection": "#ffa500",
                "confusion": "#ff0000",
            }
        )

        # create (empty) error waveform...
        self._waveform_diff = Waveform(audio=audio, labels=self._labels_diff)

        # .controls
        self._controls = Controls()

        # only one waveform plays at a time — playing several wavesurfer
        # instances of the same audio in parallel would drift and echo.
        exclusive_sync(
            "playing",
            self._waveform_reference,
            self._waveform_hypothesis,
            self._waveform_diff,
        )

        # Controls acts as a global transport: its button reflects "is any
        # waveform playing", play starts the reference, and pause stops all.
        self._controls.observe(self._on_controls_playing, names="playing")
        for waveform in (
            self._waveform_reference,
            self._waveform_hypothesis,
            self._waveform_diff,
        ):
            waveform.observe(self._refresh_controls_playing, names="playing")

        sync_views(
            self._controls,
            self._waveform_reference,
            self._waveform_hypothesis,
            self._waveform_diff,
        )
        js_sync(self._controls, self._waveform_reference, ["playback_rate"])

        super().__init__(
            [
                self._labels_speaker,
                self._waveform_reference,
                self._waveform_hypothesis,
                self._waveform_diff,
                HBox([self._controls, self._labels_diff]),
            ]
        )

        if self.permutation_invariant:
            # map hypothesis labels to reference labels...
            _hypothesis = self._match_speakers(reference, hypothesis)
        else:
            _hypothesis = hypothesis
        # ... and compute errors
        errors = self._compute_errors(reference, _hypothesis)

        # populate reference, hypothesis and errors waveforms
        self._waveform_reference.annotation = reference
        self._waveform_hypothesis.annotation = _hypothesis
        self._waveform_diff.annotation = errors

    def _refresh_controls_playing(self, _change):
        # mirror "any waveform playing" onto Controls so the button always
        # offers the relevant action.
        self._controls.playing = (
            self._waveform_reference.playing
            or self._waveform_hypothesis.playing
            or self._waveform_diff.playing
        )

    def _on_controls_playing(self, change):
        if change["new"]:
            # ignore True values that come from `_refresh_controls_playing`
            # (i.e. some waveform already started). Only act on a real user
            # press while everything is paused: start the reference.
            if (
                self._waveform_reference.playing
                or self._waveform_hypothesis.playing
                or self._waveform_diff.playing
            ):
                return
            self._waveform_reference.playing = True
        else:
            self._waveform_reference.playing = False
            self._waveform_hypothesis.playing = False
            self._waveform_diff.playing = False

    def _match_speakers(
        self, reference: Annotation, hypothesis: Annotation
    ) -> Annotation:
        mapping = {label: f"@{label}" for label in hypothesis.labels()}
        hypothesis = hypothesis.rename_labels(mapping)

        optimal_mapping = DiarizationErrorRate().optimal_mapping
        mapping = optimal_mapping(reference, hypothesis)
        mapped_hypothesis = hypothesis.rename_labels(mapping)
        return mapped_hypothesis

    def _compute_errors(
        self, reference: Annotation, mapped_hypothesis: Annotation
    ) -> Annotation:
        errors: Annotation = (
            IdentificationErrorAnalysis()
            .difference(reference, mapped_hypothesis)
            .support()
        )

        # only keep error types
        mapping = {error: error[0] for error in errors.labels()}
        errors = errors.rename_labels(mapping).subset(["correct"], invert=True)
        return errors.rename_tracks()
