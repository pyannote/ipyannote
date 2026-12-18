"""Executed examples shared by documentation pages and downloadable notebooks."""

from catalog import APP_GALLERY

# Every example is executed from source at build time, then its widget state is
# embedded. The same source is displayed beside it and shipped in a notebook.
OVERVIEW_DISPLAY = """view = VBox([waveform, HBox([controls, labels]), *transcripts, series])
view.layout.grid_gap = "8px"
view"""

_VIEWS = {
    "overview": """# Pixels per second on the shared time axis.
initial_zoom = 64
waveform = Waveform(audio, annotation=annotation, labels=labels)
controls = Controls()
transcripts = [HTranscript([w for w in words if w["speaker"] == speaker], labels=labels)
               for speaker in annotation.labels()]
series = TimeSeries(duration=duration, fill=True, overlay=True, labels=labels, height=65,
                    **dict(zip(annotation.labels(), probabilities.T)))
waveform.zoom = series.zoom = initial_zoom
sync_views(waveform, controls, *transcripts, series)
js_sync(waveform, controls, ["playing", "playback_rate"])
"""
    + OVERVIEW_DISPLAY,
    "waveform": """waveform = Waveform(audio, annotation=annotation, labels=labels,
                    markers=[{"time": 13.065, "label": "Overlap"}])
controls = Controls()
sync_views(waveform, controls)
js_sync(waveform, controls, ["playing", "playback_rate"])
view = VBox([waveform, HBox([controls, labels])])""",
    "controls": """waveform = Waveform(audio)
controls = Controls(allowed_speed_rates=[0.5, 1., 1.5, 2.])
sync_views(waveform, controls)
js_sync(waveform, controls, ["playing", "playback_rate"])
view = VBox([waveform, controls])""",
    "labels": """waveform = Waveform(audio, annotation=annotation, labels=labels)
transcript = HTranscript(words, labels=labels)
sync_views(waveform, transcript)
view = VBox([waveform, labels, transcript])""",
    "htranscript": """waveform = Waveform(audio, annotation=annotation, labels=labels)
transcripts = [HTranscript([w for w in words if w["speaker"] == name], labels=labels)
               for name in annotation.labels()]
sync_views(waveform, *transcripts)
view = VBox([waveform, labels, *transcripts])""",
    "vtranscript": """waveform = Waveform(audio, annotation=annotation, labels=labels)
transcript = VTranscript(sample.TRANSCRIPT,
                         labels=labels, height="220px")
sync_views(waveform, transcript)
view = VBox([waveform, labels, transcript])""",
    "series": """waveform = Waveform(audio)
activity_labels = Labels({"Speech": "#008b61", "Overlap": "#cf8622"})
series = TimeSeries(duration=duration, fill=True, labels=activity_labels, height=120,
                    overlay=True, Speech=np.asarray(sample.PROBABILITIES["speech"]),
                    Overlap=np.asarray(sample.PROBABILITIES["overlap"]))
sync_views(waveform, series)
view = VBox([waveform, activity_labels, series])""",
    "timeline": """waveform = Waveform(audio)
timeline = Timeline(duration=duration, primary_tick_interval=2,
                    secondary_tick_interval=1, height=35)
series = TimeSeries(duration=duration, fill=True, height=70, Speech=np.asarray(sample.PROBABILITIES["speech"]))
sync_views(waveform, timeline, series)
view = VBox([waveform, timeline, series])""",
    "spectrogram": """waveform = Waveform(audio)
spectrogram = Spectrogram(audio, height=180, fft_samples=512,
                          max_freq=8000, scale="linear")
sync_views(waveform, spectrogram)
view = VBox([waveform, spectrogram])""",
    "annotation": """from ipyannote import IAnnotation
view = IAnnotation(audio, annotation=annotation, labels=labels)""",
    "itranscription": """from ipyannote.apps import ITranscription
view = ITranscription(audio, transcription=words, diarization=annotation,
                      labels=labels)""",
    "der": """from ipyannote.apps import IDiarizationErrorRate
hypothesis = annotation.copy()

# Miss a complete turn from SPEAKER_00.
del hypothesis[Segment(6.925, 9.465)]

# Report SPEAKER_01 talking over SPEAKER_00 during a solo turn.
hypothesis[Segment(20., 22.), "extra"] = "SPEAKER_01"

# Attribute a complete turn from SPEAKER_01 to SPEAKER_00.
turn = Segment(25.225, 26.605)
track, = hypothesis.get_tracks(turn)
hypothesis[turn, track] = "SPEAKER_00"

view = IDiarizationErrorRate(audio, reference=annotation, hypothesis=hypothesis)""",
    "wer": """from ipyannote.apps import IWordErrorRate

hypothesis = [dict(word) for word in words]
hypothesis[5]["text"] = "Thursday"  # Substitute "Thursday" for "Tuesday".
del hypothesis[2]  # Delete "like".
hypothesis.insert(1, {  # Insert "just" between "So" and "picture".
    "start": 0.21, "end": 0.36, "speaker": "SPEAKER_00", "text": "just",
})

view = IWordErrorRate(audio, reference=words, hypothesis=hypothesis, variant="orc")""",
}


# Assemble only the imports and data needed by each independent cell.
_IMPORTS = {
    "overview": "Waveform, Controls, Labels, HTranscript, TimeSeries",
    "waveform": "Waveform, Controls, Labels",
    "controls": "Waveform, Controls",
    "labels": "Waveform, Labels, HTranscript",
    "htranscript": "Waveform, Labels, HTranscript",
    "vtranscript": "Waveform, Labels, VTranscript",
    "series": "Waveform, Labels, TimeSeries",
    "timeline": "Waveform, TimeSeries",
    "spectrogram": "Waveform",
    "annotation": "IAnnotation, Labels",
    "itranscription": "Labels",
    "der": "",
    "wer": "",
}


def standalone_source(name):
    imports = ["from ipyannote import sample"]
    data = ["audio = sample.AUDIO"]
    annotation = name in {
        "overview",
        "waveform",
        "labels",
        "htranscript",
        "vtranscript",
        "annotation",
        "itranscription",
        "der",
    }
    if name in {"overview", "series", "timeline"}:
        imports += ["import numpy as np"]
    if annotation:
        imports += ["from pyannote.core import Annotation, Segment"]
        data += [
            "diarization = sample.DIARIZATION",
            "annotation = Annotation()",
            "for track, turn in enumerate(diarization):",
            '    annotation[Segment(turn["start"], turn["end"]), track] = turn["speaker"]',
        ]
    if name in {"overview", "labels", "htranscript", "itranscription", "wer"}:
        data += ["words = sample.WORDS"]
    if "Labels" in _IMPORTS[name] and name != "series":
        data += ['labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})']
    if name == "overview":
        data += [
            "scores = sample.PROBABILITIES",
            'speakers = sorted(scores["speakers"])',
            "# Probabilities are on a 0–1 scale, sampled every 20 ms.",
            'step = scores["step"]',
            'probabilities = np.column_stack([scores["speakers"][speaker]',
            "                                for speaker in speakers])",
        ]
    if name in {"overview", "series", "timeline"}:
        imports += ["from scipy.io import wavfile"]
        data += [
            "rate, samples = wavfile.read(audio)",
            "duration = len(samples) / rate",
        ]
    if name not in {"annotation", "itranscription", "der", "wer"}:
        imports += [
            "from ipywidgets import HBox, VBox"
            if name in {"overview", "waveform"}
            else "from ipywidgets import VBox"
        ]
        sync_imports = (
            "sync_views, js_sync"
            if name in {"overview", "waveform", "controls"}
            else "sync_views"
        )
        imports += [f"from ipyannote.utils.sync import {sync_imports}"]
    if _IMPORTS[name]:
        imports += [f"from ipyannote import {_IMPORTS[name]}"]
    if name == "timeline":
        imports += ["from ipyannote.blocks.timeline import Timeline"]
    if name == "spectrogram":
        imports += ["from ipyannote.blocks.spectrogram import Spectrogram"]
    source = (
        "\n".join(imports) + "\n\n" + "\n".join(data) + "\n\n" + _VIEWS[name].rstrip()
    )
    if source.splitlines()[-1] != "view":
        source += "\nview"
    return source


EXAMPLES = {name: standalone_source(name) for name in _VIEWS}


# Widget reference pages show only the widget they document.
WIDGET_EXAMPLES = {
    "waveform": (
        """from ipyannote import sample

audio = sample.AUDIO
diarization = sample.DIARIZATION
# [{"start": 0.125, "end": 2.745, "speaker": "SPEAKER_00"}, ...]

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.

overlap_marker = [{"time": 13.065, "label": "Overlap"}]""",
        """from ipyannote import Labels, Waveform

widget = Waveform(
    audio,
    annotation=diarization,
    labels=Labels(colors),
    markers=overlap_marker,
)
widget""",
    ),
    "controls": (
        """speeds = [0.5, 1.0, 1.5, 2.0]
# Playback rates range from half speed to double speed.""",
        """from ipyannote import Controls

widget = Controls(allowed_speed_rates=speeds)
widget""",
    ),
    "labels": (
        """colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.""",
        """from ipyannote import Labels

widget = Labels(colors)
widget""",
    ),
    "htranscript": (
        """from ipyannote import sample

words = sample.WORDS
# [{"start": 0.125, "end": 0.205, "speaker": "SPEAKER_00", "text": "So"}, ...]

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.""",
        """from ipyannote import HTranscript, Labels

widget = HTranscript(words, labels=Labels(colors))
widget""",
    ),
    "vtranscript": (
        """from ipyannote import sample

entries = sample.TRANSCRIPT
# [{"start": 0.125, "end": 3.225, "speaker": "SPEAKER_00",
#   "text": "So picture like a typical Tuesday morning meeting, right?"}, ...]

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.""",
        """from ipyannote import VTranscript, Labels

widget = VTranscript(entries, labels=Labels(colors), height="220px")
widget""",
    ),
    "series": (
        """import numpy as np
from ipyannote import sample

scores = sample.PROBABILITIES
# One probability per speaker every 0.02 seconds.
speakers = {name: np.array(values) for name, values in scores["speakers"].items()}
# SPEAKER_00 starts at 0.06 and SPEAKER_01 at 0.01.

# Simulate missing scores for SPEAKER_00 from 16 to 18 seconds.
start, end = round(16 / scores["step"]), round(18 / scores["step"])
speakers["SPEAKER_00"][start:end] = np.nan
colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}""",
        """from ipyannote import Labels, TimeSeries

widget = TimeSeries(
    duration=len(speakers["SPEAKER_00"]) * scores["step"],
    labels=Labels(colors), overlay=True, fill=True, height=72,
    **speakers,
)
widget""",
    ),
    "timeline": (
        """from ipyannote.blocks.timeline import Timeline

widget = Timeline(duration=30, primary_tick_interval=5., secondary_tick_interval=1.)
widget""",
    ),
    "spectrogram": (
        """from ipyannote import sample

audio = sample.AUDIO
# The first 30 seconds of the conversation.""",
        """from ipyannote.blocks.spectrogram import Spectrogram

widget = Spectrogram(audio, height=180, fft_samples=512,
                     max_freq=8000, scale="linear")
widget""",
    ),
}
EXAMPLES.update({name: "\n\n".join(cells) for name, cells in WIDGET_EXAMPLES.items()})


def example_cells(name):
    if name in APP_GALLERY:
        # Keep the app constructor visible when the setup cell folds away.
        setup, constructor = EXAMPLES[name].rsplit("\nview = ", 1)
        return setup.rstrip(), "view = " + constructor
    return WIDGET_EXAMPLES.get(name, (EXAMPLES[name],))


GALLERY = {
    "waveform": "Listen to speech and adjust speaker boundaries.",
    "htranscript": "Click a word to jump to it.",
    "series": "Compare speaker probabilities over time.",
    "vtranscript": "Click a turn to hear it from the start.",
    "spectrogram": "See how speech energy varies by frequency.",
    "labels": "Select a speaker to label a waveform region.",
    "controls": "Play, pause, or change the speed.",
    "timeline": "Click the ruler to seek.",
}


def gallery_widgets():
    from ipyannote import (
        Controls,
        HTranscript,
        Labels,
        TimeSeries,
        VTranscript,
        Waveform,
        sample,
    )
    from ipyannote.blocks.spectrogram import Spectrogram
    from ipyannote.blocks.timeline import Timeline
    from ipyannote.utils.sync import js_sync, sync_views

    labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
    waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
    controls = Controls()
    views = {
        "waveform": waveform,
        "htranscript": HTranscript(sample.WORDS, labels=labels),
        "series": TimeSeries(
            duration=waveform.duration,
            overlay=False,
            fill=True,
            height=32,
            labels=labels,
            **sample.PROBABILITIES["speakers"],
        ),
        "vtranscript": VTranscript(sample.TRANSCRIPT, labels=labels, height="110px"),
        "spectrogram": Spectrogram(sample.AUDIO, height=100, fft_samples=512),
        "timeline": Timeline(
            duration=waveform.duration,
            primary_tick_interval=5,
            secondary_tick_interval=1,
            height=40,
        ),
        "controls": controls,
        "labels": labels,
    }
    sync_views(*views.values())
    js_sync(controls, waveform, ["playing", "playback_rate"])
    return [views[slug] for slug in GALLERY]


def execute_cell(source, name):
    import ast

    namespace = {}
    module = ast.parse(source)
    expression = module.body.pop()
    assert isinstance(expression, ast.Expr)
    exec(compile(module, f"<example:{name}>", "exec"), namespace)  # noqa: S102 - Execute repository-authored notebook cells during the build.
    return eval(
        compile(ast.Expression(expression.value), f"<example:{name}>", "eval"),
        namespace,
    )
