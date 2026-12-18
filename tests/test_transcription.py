"""Speaker labels displayed by the transcription viewer."""

from ipyannote import Labels, sample
from ipyannote.apps import ITranscription


def test_only_attributed_speakers_are_shown():
    view = ITranscription(sample.AUDIO, sample.WORDS, sample.DIARIZATION)
    assert set(view._labels.labels) == {"SPEAKER_00", "SPEAKER_01"}


def test_missing_speaker_registers_grey_fallback():
    word = {"start": 0.0, "end": 0.5, "text": "Hi"}
    view = ITranscription(sample.AUDIO, [word], diarization=[])
    assert view._labels.labels == {"N/A": "#808080"}


def test_custom_fallback_color_is_preserved():
    labels = Labels({"N/A": "#abcdef"})
    word = {"start": 0.0, "end": 0.5, "text": "Hi", "speaker": "N/A"}
    view = ITranscription(sample.AUDIO, [word], labels=labels)
    assert view._labels.labels == {"N/A": "#abcdef"}
