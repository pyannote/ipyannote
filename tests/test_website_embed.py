"""Static documentation exports preserve playback synchronization."""

from ipywidgets.embed import dependency_state


def test_transcription_app_exports_playback_link(tmp_path):
    import numpy as np
    from scipy.io import wavfile

    from ipyannote.apps import ITranscription

    audio = tmp_path / "audio.wav"
    wavfile.write(audio, 16000, np.zeros(16000, dtype=np.float32))
    view = ITranscription(audio, transcription=[])
    state = dependency_state(view, drop_defaults=False)
    links = [
        item["state"] for item in state.values() if item["model_name"] == "LinkModel"
    ]
    assert any(link["source"][1] == link["target"][1] == "playing" for link in links)
