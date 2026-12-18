"""Documentation navigation and authored widget guidance."""

GUIDES = [
    (
        "Getting started",
        [
            ("introduction", "Introduction"),
            ("installation", "Installation"),
        ],
    ),
    (
        "Widgets",
        [
            ("widgets", "Widgets"),
            ("waveform", "Waveform"),
            ("controls", "Controls"),
            ("labels", "Labels"),
            ("htranscript", "Horizontal transcript"),
            ("vtranscript", "Vertical transcript"),
            ("series", "Time series"),
            ("timeline", "Timeline"),
            ("spectrogram", "Spectrogram"),
        ],
    ),
    (
        "Applications",
        [
            ("applications", "Applications"),
            ("annotation", "Annotation editor"),
            ("itranscription", "Transcription viewer"),
            ("der", "Diarization errors"),
            ("wer", "Transcription errors"),
        ],
    ),
    (
        "Guides",
        [
            ("synchronization", "Synchronize views"),
            ("observe", "Respond to edits in Python"),
            ("audio", "Audio & data formats"),
            ("shortcuts", "Mouse, keyboard & gamepad"),
            ("embedding", "Embed in a website"),
        ],
    ),
    (
        "Reference & support",
        [
            ("reference", "Python API"),
            ("troubleshooting", "Troubleshooting"),
            ("development", "Development & deployment"),
            ("license", "License"),
        ],
    ),
]

APP_GALLERY = {
    "annotation": "Adjust speaker boundaries and labels, then read the edited annotation back in Python.",
    "itranscription": "Follow the words as the audio plays and see who spoke each one.",
    "der": "Compare speaker turns with a reference to find missed speech, false alarms, and speaker confusion.",
    "wer": "Compare two transcripts word by word to spot insertions, deletions, and substitutions.",
}

# Line icons for the widget directory, drawn on a 24 × 24 grid.
WIDGET_ICONS = {
    "waveform": "M2 12h3l2-7 3 14 3-17 3 20 2-10h4",
    "controls": "M4 5l9 7-9 7z M17 6v12 M21 6v12",
    "labels": "M3 4h8l10 10-7 7L3 10z M7 7h.01",
    "htranscript": "M3 5h18v13H8l-4 3v-3H3z M6 10h4m3 0h5",
    "vtranscript": "M4 3h16v18H4z M7 8h7 M7 12h10 M7 16h6",
    "series": "M3 3v17h18 M5 16l5-8 4 5 6-9",
    "timeline": "M2 9h20v7H2z M6 9v4m4-4v2m4-2v4m4-4v2",
    "spectrogram": "M3 8v7m4-11v8m0 4v3m5-12v13m5-17v9m0 4v3m4-11v8",
}

# import path, introductory description, practical guidance, live example key
WIDGETS = {
    "waveform": (
        "ipyannote.Waveform",
        "Play audio and inspect or edit speaker turns on top of the waveform.",
        """
Pass a path to a WAV file or another supported audio file, or a tensor mapping. For `annotation`, use a `pyannote.core.Annotation` or a list of timed dictionaries. See [Audio & data formats](audio.html) for examples of both inputs.

Use `markers` to flag a moment in the recording. Click the **Overlap** label to jump to 13.065 seconds, when `SPEAKER_01` starts talking while `SPEAKER_00` is still speaking. To hear both voices, click just before the red line and press <kbd>Space</kbd>.

Click the waveform before using [keyboard shortcuts](shortcuts.html). Drag a region edge to edit its boundary.

To add another turn for the same speaker, click an existing colored region to select its speaker. You can see the speaker’s name in `widget.active_label` under [Synchronized state](#synchronized-state). Drag across an empty part of the waveform and press <kbd>Enter</kbd> to give the new turn that speaker’s label.

### Use your edits in Python

Imagine your diarization model got a speaker boundary wrong. In a **live Jupyter notebook**, you can fix it by ear and use the corrected turn in your very next line of Python. There’s no need to copy timestamps or export and reload a file.

Run the two cells above in Jupyter. Drag the right edge of the first turn to the left, then run this in a new cell **without recreating the widget**.

```python
corrected = widget.annotation
first_turn = next(corrected.itersegments())
print(f"Original end:  {diarization[0]['end']:.3f} s")
print(f"Corrected end: {first_turn.end:.3f} s")
```

Each time you read `widget.annotation`, you get a fresh [`pyannote.core.Annotation`](https://github.com/pyannote/pyannote-core) with your corrected boundaries and speaker labels. The original `diarization` stays unchanged. Edits on this website stay in your browser.

Want Python to react as soon as you make a correction? Learn how to [record edits automatically with `observe`](observe.html).""",
        "waveform",
    ),
    "controls": (
        "ipyannote.Controls",
        "A compact transport for play/pause, seeking, and playback speed.",
        """
Controls does not contain audio. Use `sync_views` for the playhead, then `js_sync` for `playing` and `playback_rate`. Enter a time in seconds and press <kbd>Enter</kbd> to seek. The speed must be one of `allowed_speed_rates`, and every allowed rate must be positive.

**Gamepad input is supported only in Google Chrome.** Click 🎮 to check the connection and view shortcuts. Playback requires a user gesture in most browsers.""",
        "controls",
    ),
    "labels": (
        "ipyannote.Labels",
        "Keep speaker colors and label selection consistent across widgets.",
        """
Share one Labels instance between waveform, transcript, and score views. Its buttons select the active label used by the waveform editor.

```python
from ipyannote import Labels

widget = Labels({"Alice": "#008b61"})
widget["Bob"] = "#7661c4"
color = widget["Alice"]
```

Looking up a new label assigns the next color in the built-in cycle. Use explicit colors for stable visual identity across independently built pages.""",
        "labels",
    ),
    "htranscript": (
        "ipyannote.HTranscript",
        "Display timed words or segments in a horizontal strip that follows playback.",
        """
Each entry needs `start`, `end`, `speaker`, and `text`. Clicking a word updates `current_time`.

To compare two transcripts, see [Highlight word errors](#highlight-word-errors) for the optional `status` and `source` fields.

The strip is laid out by word width, not by elapsed time. It synchronizes the active word rather than aligning its pixels with a waveform. `scroll_left` is a pixel position; use `js_sync` to link that trait between aligned transcript rows.""",
        "htranscript",
    ),
    "vtranscript": (
        "ipyannote.VTranscript",
        "Read a longer transcript in a vertical, scrollable view.",
        """
Each entry contains `start`, `end`, `speaker`, and `text`. Set `height` to a CSS size such as `"240px"`. Clicking an entry seeks to its start when connected to a player. The playhead highlights the active segment.

This widget exposes `current_time` but no zoom or shared time-axis traits. `sync_views` links the supported traits automatically.""",
        "vtranscript",
    ),
    "series": (
        "ipyannote.TimeSeries",
        "Plot uniformly sampled probability or score curves alongside audio.",
        """
The curves show how likely each speaker is to be talking. Green represents `SPEAKER_00` and purple represents `SPEAKER_01`. Both can be high during overlapping speech.

The grey band marks missing scores from 16 to 18 seconds. Double-click the plot to stack the curves and see which speaker has a gap.

```python
import numpy as np
from ipyannote import TimeSeries

widget = TimeSeries(duration=2., SPEAKER_00=np.zeros(100))
updated_probabilities = np.linspace(0., 1., 100)
widget["SPEAKER_00"] = updated_probabilities
widget
```

Use dictionary assignment to update a series and trigger synchronization. Updating the data in place does not necessarily notify traitlets.""",
        "series",
    ),
    "timeline": (
        "ipyannote.blocks.timeline.Timeline",
        "Add a labeled time ruler to synchronized audio and score views.",
        """
Import Timeline from `ipyannote.blocks.timeline`; it is not currently re-exported at the package root. `primary_tick_interval` controls labeled ticks and `secondary_tick_interval` controls intermediate ticks, both in seconds.

Like TimeSeries, Timeline has an `offset` for its own data extent and shared `axis_start` / `axis_duration` traits for the viewport. Call `sync_views` to keep its ruler aligned with the audio and plots.""",
        "timeline",
    ),
    "spectrogram": (
        "ipyannote.blocks.spectrogram.Spectrogram",
        "Inspect the frequency content of the same recording while navigating its waveform.",
        """
Import Spectrogram from `ipyannote.blocks.spectrogram`. The `fft_samples` value must be a power of two. Choose `min_freq`, `max_freq`, and a frequency `scale`: `linear`, `logarithmic`, `mel`, `bark`, or `erb`. Supported window functions are listed in the constructor documentation below.

Set `split_channels=True` to show channels separately, and `display_labels=False` to hide frequency labels. The example uses a linear 0–8000 Hz scale to show the speech spectrum.""",
        "spectrogram",
    ),
    "annotation": (
        "ipyannote.IAnnotation",
        "A ready-made annotation editor combining a Waveform, Controls, and Labels.",
        """
Use IAnnotation when you want a compact audio annotation workflow without wiring each block yourself. Pass audio and an Annotation or timed segment list. `labels` is optional.

```python
from ipyannote import sample, IAnnotation

editor = IAnnotation(sample.AUDIO, annotation=sample.DIARIZATION)
# After editing in a live notebook:
updated = editor.annotation
```""",
        "annotation",
    ),
    "itranscription": (
        "ipyannote.apps.ITranscription",
        "A combined diarization waveform and horizontal transcript.",
        """
Import ITranscription from `ipyannote.apps`. Pass timed transcript dictionaries through `transcription`. If `diarization` is omitted, transcript spans are also used as waveform regions.

It shares speaker colors and synchronizes the playhead, play/pause, and playback speed. Click words to seek, use the transport to play, or focus the waveform and press <kbd>Space</kbd>.""",
        "itranscription",
    ),
    "der": (
        "ipyannote.apps.IDiarizationErrorRate",
        "Compare reference and hypothesis diarization with colored error regions.",
        """
Reference and hypothesis must be pyannote.core Annotation objects. Set `permutation_invariant=True` when hypothesis speaker names are arbitrary and should be matched to the reference before comparison.

The view includes reference, hypothesis, and error waveforms. Error colors distinguish false alarm, missed detection, and speaker confusion. The example uses the Precision-3 diarization as its reference and introduces three errors in a copy:

| Time (seconds) | Error | What to listen for |
| --- | --- | --- |
| 6.925–9.465 | Missed detection | SPEAKER_00 speaks, but the hypothesis shows silence. |
| 20.000–22.000 | False alarm | Only SPEAKER_00 speaks. The hypothesis adds SPEAKER_01 as a second voice. |
| 25.225–26.605 | Speaker confusion | SPEAKER_01 speaks. The hypothesis assigns the entire turn to SPEAKER_00. |

**Static export limitation:** the application uses Python observers for global transport and mutually exclusive playback. Those do not run here. Click and focus an individual waveform, then use <kbd>Space</kbd> to play it. Stop it before playing another. Seeking and linked navigation remain browser-side. Use a notebook for the full transport behavior.""",
        "der",
    ),
    "wer": (
        "ipyannote.apps.IWordErrorRate",
        "Inspect aligned transcription errors with reference and hypothesis word strips.",
        """
Run `uv add ipyannote --extra wer` to install meeteval. Reference and hypothesis use timed transcript dictionaries. `variant` selects the meeteval alignment, defaulting to `orc`; supported choices are determined by your installed meeteval version.

Compare the first few words in the two rows. The hypothesis adds “just” (insertion), skips “like” (deletion), and replaces “Tuesday” with “Thursday” (substitution).

Python computes the alignment and error counts when you run the example. You can play the audio and click words to navigate in the exported page.""",
        "wer",
    ),
}


# Descriptions of public synchronized traits, shared where their meanings match.
STATE_DESCRIPTIONS = {
    "active_label": "Selected label for annotation edits; `None` clears the selection.",
    "active_segment_id": "ID of the active segment, or `None`. Usually updated by browser interactions; assigning it does not itself select or seek to a region.",
    "allowed_speed_rates": "Playback speeds offered by the controls, as positive multipliers of normal speed.",
    "audio_as_base64": "Encoded WAV audio as a data URL. Prefer assigning the `audio` property to load a file and perform the required preprocessing.",
    "axis_duration": "Shared time-axis span in seconds. `0` uses the widget’s own `offset` and `duration`.",
    "axis_start": "Absolute start of the shared time axis in seconds, used when `axis_duration` is positive.",
    "beep": "Whether to play a short beep when playback crosses an annotation boundary.",
    "current_time": "Playhead position in seconds. Read the current position or assign a value to seek linked views.",
    "display_labels": "Whether to show frequency labels on the spectrogram’s vertical axis.",
    "duration": "Duration of the displayed data in seconds.",
    "fft_samples": "FFT window size in samples; use a power of two.",
    "fill": "Whether to fill the area beneath each plotted curve.",
    "gap_threshold_ms": "Red lines connect consecutive turns by the same speaker when the gap is shorter than this threshold in milliseconds. Overlapping turns by that speaker are also connected.",
    "height": "Plot height in pixels; `None` uses the frontend’s automatic sizing.",
    "labels": "Mapping from label names to CSS colors. This trait holds a dictionary, not the `Labels` widget accepted by constructors.",
    "markers": "Time markers: dictionaries with `time` in seconds and optional `label`, `id`, and `color`. Assignment fills in omitted fields.",
    "max_freq": "Upper frequency bound in hertz.",
    "min_freq": "Lower frequency bound in hertz.",
    "offset": "Absolute time of the first data sample, in seconds.",
    "overlay": "Whether curves share one plot (`True`) or appear in stacked rows (`False`). Double-clicking the plot also toggles this value.",
    "playback_rate": "Playback-speed multiplier; `1.0` is normal speed.",
    "playing": "Playback state. Set `True` to request playback or `False` to pause; the browser may require a user gesture before playing audio.",
    "primary_tick_interval": "Spacing between primary labeled ticks, in seconds.",
    "scale": "Frequency scale: `linear`, `logarithmic`, `mel`, `bark`, or `erb`.",
    "scroll_left": "Horizontal transcript scroll position in pixels, rather than seconds.",
    "scroll_time": "Horizontal scroll position in seconds along the displayed axis.",
    "secondary_tick_interval": "Spacing between secondary ticks, in seconds.",
    "segments": "Annotation regions with `start`, `end`, `label`, `id`, and `active` fields. Read browser edits here; prefer assigning `annotation` to replace regions and register their labels.",
    "split_channels": "Whether to draw a separate spectrogram for each audio channel.",
    "time_series": "Mapping from series names to lists of values; `None` marks missing samples. Prefer `widget[name] = values` to clean missing data and register labels.",
    "transcript": "Timed transcript entries with `start`, `end`, `speaker`, and `text`. Times are in seconds. Replace the list to update the transcript.",
    "width": 'Horizontal transcript width as a CSS size, such as `"100%"` or `"600px"`.',
    "window_func": "FFT window function, such as `hann` or `hamming`; see the constructor documentation for supported names.",
    "zoom": "Horizontal scale in pixels per second. Larger values zoom in; the frontend may clamp values to its supported range.",
}

STATE_OVERRIDES = {
    (
        "waveform",
        "duration",
    ): "Loaded audio length in seconds, computed whenever `audio` is assigned. Python permits assignment, but changing it does not change the audio; treat it as derived state.",
    (
        "controls",
        "playback_rate",
    ): "Playback-speed multiplier; must be one of `allowed_speed_rates`. Invalid assignments raise `TraitError`.",
    (
        "controls",
        "playing",
    ): "Play/pause state of the controls. Link it to a Waveform with `js_sync` to control actual audio playback; playback may require a browser user gesture.",
    (
        "timeline",
        "duration",
    ): "Standalone timeline span in seconds; used when `axis_duration` is zero.",
    (
        "timeline",
        "offset",
    ): "Absolute start of the standalone timeline in seconds; used when `axis_duration` is zero.",
    ("timeline", "height"): "Timeline height in pixels.",
    (
        "vtranscript",
        "height",
    ): 'Transcript viewport height as a CSS size, such as `"220px"`.',
    (
        "htranscript",
        "transcript",
    ): "Timed entries with `start`, `end`, `speaker`, and `text`; optional `status` and `source` fields describe alignment results. Times are in seconds. Replace the list to update the transcript.",
}

# These settings are read when a browser view is created, with no change listener.
STATE_INITIAL_SETTINGS = {
    "spectrogram": {
        "height",
        "display_labels",
        "split_channels",
        "fft_samples",
        "min_freq",
        "max_freq",
        "scale",
        "window_func",
    },
    "timeline": {
        "duration",
        "offset",
        "height",
        "primary_tick_interval",
        "secondary_tick_interval",
        "axis_start",
        "axis_duration",
    },
    "vtranscript": {"height"},
}


def state_description(slug, attribute):
    description = STATE_OVERRIDES.get((slug, attribute), STATE_DESCRIPTIONS[attribute])
    if attribute in STATE_INITIAL_SETTINGS.get(slug, set()):
        description += " Set before displaying the widget; changing it does not rebuild an existing browser view."
    return description


STATE_EXAMPLES = {
    "active_label": '"SPEAKER_00"',
    "active_segment_id": '"segment-0"',
    "allowed_speed_rates": "[0.5, 1.0, 1.5, 2.0]",
    "audio_as_base64": '"data:audio/x-wav;base64,..."',
    "axis_duration": "30.0",
    "axis_start": "0.0",
    "beep": "True",
    "current_time": "12.5",
    "display_labels": "True",
    "duration": "30.0",
    "fft_samples": "512",
    "fill": "True",
    "gap_threshold_ms": "200.0",
    "height": "120",
    "labels": '{"SPEAKER_00": "#008b61"}',
    "markers": '[{"time": 13.065, "label": "Overlap"}]',
    "max_freq": "8000",
    "min_freq": "0",
    "offset": "2.0",
    "overlay": "True",
    "playback_rate": "1.5",
    "playing": "True",
    "primary_tick_interval": "10.0",
    "scale": '"mel"',
    "scroll_left": "120.0",
    "scroll_time": "5.0",
    "secondary_tick_interval": "5.0",
    "segments": '[{"start": 1.0, "end": 2.5, "label": "SPEAKER_00", "id": "segment-0", "active": False}]',
    "split_channels": "False",
    "time_series": '{"SPEAKER_00": [0.1, 0.8, None, 0.4]}',
    "transcript": '[{"start": 1.0, "end": 1.4, "speaker": "SPEAKER_00", "text": "Hello"}]',
    "width": '"100%"',
    "window_func": '"hann"',
    "zoom": "64.0",
}


def state_example(slug, attribute):
    if slug == "vtranscript" and attribute == "height":
        return '"220px"'
    return STATE_EXAMPLES[attribute]


PLOT_ACTIONS = {
    "current_time": {"Mouse": "Click the plot to move the playhead."},
    "scroll_time": {"Mouse": "Zoom in, then scroll horizontally across the plot."},
    "zoom": {"Mouse": "Hold <kbd>Ctrl</kbd> and scroll the mouse wheel over the plot."},
    "overlay": {"Mouse": "Double-click to switch between stacked and overlaid curves."},
}

INTERACTIONS = {
    "labels": {
        "active_label": {
            "Mouse": "Click a speaker to select it. Click again to clear the selection.",
            "Keyboard": "Press <kbd>Tab</kbd> to focus a speaker button and press <kbd>Space</kbd> or <kbd>Enter</kbd>.",
        },
    },
    "controls": {
        "playing": {
            "Mouse": "Click play or pause. The standalone controls have no audio attached.",
            "Keyboard": "Focus the play button and press <kbd>Space</kbd> or <kbd>Enter</kbd>.",
        },
        "current_time": {
            "Keyboard": "Type a time in seconds and press <kbd>Enter</kbd>."
        },
        "playback_rate": {
            "Mouse": "Choose a speed from the menu.",
            "Keyboard": "Focus the speed menu and press <kbd>↑</kbd> or <kbd>↓</kbd>.",
        },
    },
    "htranscript": {
        "current_time": {"Mouse": "Click a word to move to its start time."},
        "scroll_left": {"Mouse": "Scroll horizontally along the transcript."},
    },
    "vtranscript": {
        "current_time": {"Mouse": "Click a turn to move to its start time."}
    },
    "waveform": {
        "current_time": {
            "Mouse": "Click the waveform to seek.",
            "Keyboard": (
                "<kbd>↔</kbd> — Seek 0.1 s while paused with nothing selected.\n"
                "<kbd>↔</kbd> + <kbd>Shift</kbd> — Seek 1 s instead."
            ),
            "Gamepad": (
                "<kbd>left stick</kbd> <kbd>↔</kbd> — Move horizontally to seek with nothing selected.\n"
                "<kbd>left stick</kbd> <kbd>↔</kbd> + <kbd>A</kbd> — Hold A to seek five times faster."
            ),
        },
        "playing": {
            "Keyboard": "Focus the waveform and press <kbd>Space</kbd>.",
            "Gamepad": "Press the <kbd>left stick</kbd> straight down until it clicks to play or pause.",
        },
        "active_label": {
            "Mouse": "Click a region to see its speaker. Click another region to switch speakers or click the selected region again to clear the selection.",
            "Keyboard": "Press <kbd>Tab</kbd> to select a turn and its label. Press <kbd>Esc</kbd> to clear the selection.",
            "Gamepad": "Use <kbd>L1</kbd> or <kbd>R1</kbd> to move between turns and their labels.",
        },
        "active_segment_id": {
            "Mouse": "Click a region to select it. Click it again to deselect it.",
            "Keyboard": (
                "<kbd>Tab</kbd> — Select the next region.\n"
                "<kbd>Tab</kbd> + <kbd>Shift</kbd> — Select the previous region."
            ),
            "Gamepad": "Use <kbd>L1</kbd> or <kbd>R1</kbd> to move between regions.",
        },
        "segments": {
            "Mouse": "Drag a region edge to change its boundary.",
            "Keyboard": (
                "<kbd>↔</kbd> — Adjust the start of the selected region.\n"
                "<kbd>↔</kbd> + <kbd>Shift</kbd> — Adjust its end."
            ),
            "Gamepad": "Select a region and move the <kbd>left stick</kbd> or <kbd>right stick</kbd> horizontally to adjust its start or end.",
        },
        "beep": {
            "Keyboard": "Focus the waveform and press <kbd>B</kbd> to toggle boundary sounds."
        },
        "gap_threshold_ms": {
            "Keyboard": "Click the waveform and press <kbd>G</kbd> to show the lines. Press <kbd>G</kbd> again to hide them.",
            "In this demo": "When you finish dragging a boundary, the browser redraws the lines without a Python kernel. The threshold stays at the value you set.",
            "Try it": "Zoom in near 2.8 seconds. The first gap is 100 ms. Drag the end of the first turn back to 2.5 seconds and release. The gap now exceeds the default 200 ms threshold, so the line disappears. Restore the original boundary to see the line again.",
        },
        "zoom": {
            "Mouse": "Hold <kbd>Ctrl</kbd> and scroll the mouse wheel.",
            "Keyboard": (
                "<kbd>Z</kbd> — Zoom in.\n<kbd>Z</kbd> + <kbd>Shift</kbd> — Zoom out."
            ),
            "Gamepad": "Move the <kbd>right stick</kbd> vertically.",
        },
        "scroll_time": {
            "Mouse": "Zoom in, then scroll horizontally along the waveform."
        },
    },
    "timeline": {"current_time": {"Mouse": "Click the time ruler to seek."}},
    "series": PLOT_ACTIONS,
    "spectrogram": {
        key: PLOT_ACTIONS[key] for key in ("current_time", "scroll_time", "zoom")
    },
}


def state_editors(slug, widget):
    """Only enable controls supported by the displayed frontend."""
    options = {
        "current_time": {"kind": "number", "min": 0, "max": 30},
        "scroll_time": {"kind": "number", "min": 0, "max": 30},
        "scroll_left": {"kind": "number", "min": 0},
        "zoom": {"kind": "number", "min": 0, "max": 1000},
        "playing": {"kind": "toggle"},
        "beep": {"kind": "toggle"},
        "overlay": {"kind": "toggle"},
        "fill": {"kind": "toggle"},
        "gap_threshold_ms": {"kind": "number", "min": 0, "max": 30000},
        "playback_rate": {"kind": "number", "min": 0.25, "max": 4},
        "allowed_speed_rates": {"kind": "json"},
        "labels": {"kind": "colors"},
        "active_label": {"kind": "choice", "source": "labels"},
        "active_segment_id": {"kind": "choice", "source": "segments"},
        "segments": {"kind": "json", "max": 30},
        "transcript": {"kind": "json", "max": 30},
        "markers": {"kind": "json", "max": 30},
        "time_series": {"kind": "json"},
        "width": {"kind": "choice", "values": ["50%", "75%", "100%"]},
    }
    if slug == "controls":
        options["playback_rate"] = {"kind": "choice", "source": "allowed_speed_rates"}
    if slug == "series":
        options.update(
            height={"kind": "number", "min": 20, "max": 500},
            duration={"kind": "number", "min": 0.1, "max": 300},
            offset={"kind": "number", "min": 0, "max": 300},
            axis_start={"kind": "number", "min": 0, "max": 300},
            axis_duration={"kind": "number", "min": 0, "max": 300},
        )
    return {
        key: config
        for key, config in options.items()
        if widget.has_trait(key) and key not in STATE_INITIAL_SETTINGS.get(slug, set())
    }


def state_availability(slug, attribute):
    if attribute in STATE_INITIAL_SETTINGS.get(slug, set()):
        return "Set before display and rerun the cell."
    return "Load another recording in the notebook to change this value."


# Keep each example's guidance alongside the value it describes.
DEMO_HINTS = {
    "waveform": (
        "segments",
        "Watch the start and end times change as you edit. Reloading resets the regions.",
    ),
    "controls": (
        "playing",
        "The play button toggles this value without playing audio.",
    ),
    "labels": (
        "active_label",
        "The selected speaker appears here. None means no speaker is selected.",
    ),
    "htranscript": (
        "current_time",
        "The playhead follows the selected word. This transcript has no audio attached.",
    ),
    "vtranscript": (
        "current_time",
        "The playhead follows the selected turn. This transcript has no audio attached.",
    ),
    "series": (
        "time_series",
        "The keys match the speaker names in widget.labels. Change a speaker’s color there to update its curve.",
    ),
    "timeline": (
        "current_time",
        "The playhead position is measured in seconds from the recording start.",
    ),
    "spectrogram": (
        "fft_samples",
        "The spectrogram uses a fixed FFT window of 512 samples.",
    ),
}


def inspector_hints(slug):
    trait, demo = DEMO_HINTS[slug]
    hints = INTERACTIONS[slug].copy()
    hints[trait] = {
        "In this demo": demo,
        **hints.get(trait, {}),
    }
    if slug == "spectrogram":
        hints[trait]["Requires a live notebook"] = (
            "Change fft_samples and rerun the cell to compare frequency resolutions."
        )
    return hints
