"""Smoke tests for the installed distribution and its bundled frontend."""

from importlib.metadata import version
from importlib.resources import files

import pytest
from traitlets import TraitError

import ipyannote
from ipyannote.blocks.timeline import Timeline


@pytest.mark.parametrize(
    "widget",
    [
        "controls",
        "htranscript",
        "labels",
        "series",
        "spectrogram",
        "timeline",
        "trait_inspector",
        "vtranscript",
        "waveform",
    ],
)
@pytest.mark.parametrize("extension", ["js", "css"])
def test_bundled_assets(widget, extension):
    asset = files("ipyannote").joinpath("static", f"{widget}.{extension}")
    assert asset.is_file()
    if extension == "js":
        assert asset.read_text().strip()


def test_package_version():
    assert ipyannote.__version__ == version("ipyannote")
    assert ipyannote.__version__ != "unknown"


def test_controls():
    controls = ipyannote.Controls()
    try:
        controls.playback_rate = 1.5
        assert controls.get_state()["playback_rate"] == 1.5
        with pytest.raises(TraitError):
            controls.playback_rate = -1.0
        assert controls._esm
        assert controls._css
    finally:
        controls.close()


def test_timeline():
    timeline = Timeline(duration=60.0, offset=10.0)
    try:
        state = timeline.get_state()
        assert state["duration"] == 60.0
        assert state["offset"] == 10.0
        assert timeline._esm
        assert timeline._css
    finally:
        timeline.close()


def test_bundled_sample():
    from scipy.io import wavfile

    from ipyannote import sample

    assert "sample" not in ipyannote.__all__
    rate, audio = wavfile.read(sample.AUDIO)
    assert len(audio) == 30 * rate
    for entries in (sample.DIARIZATION, sample.WORDS, sample.TRANSCRIPT):
        assert entries
        assert all(0 <= entry["start"] <= entry["end"] <= 30 for entry in entries)
    scores = sample.PROBABILITIES
    assert set(scores["speakers"]) == {turn["speaker"] for turn in sample.DIARIZATION}
    for values in (scores["speech"], scores["overlap"], *scores["speakers"].values()):
        assert len(values) * scores["step"] == pytest.approx(30)
