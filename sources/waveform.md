Play audio and inspect or edit speaker turns on top of the waveform.

```python
from ipyannote import sample

audio = sample.AUDIO
diarization = sample.DIARIZATION
# [{"start": 0.125, "end": 2.745, "speaker": "SPEAKER_00"}, ...]

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.

overlap_marker = [{"time": 13.065, "label": "Overlap"}]
```

```python
from ipyannote import Labels, Waveform

widget = Waveform(
    audio,
    annotation=diarization,
    labels=Labels(colors),
    markers=overlap_marker,
)
widget
```

Download the runnable notebook: ../notebooks/waveform.ipynb


## Usage

```python
from ipyannote import Waveform

Waveform(
    audio: Union[str, pathlib._local.Path, Mapping, NoneType] = None,
    annotation: pyannote.core.annotation.Annotation | list[dict] | None = None,
    labels: ipyannote.blocks.labels.Labels | None = None,
    markers: list[dict] | None = None,
    **kwargs,
)
```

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

Want Python to react as soon as you make a correction? Learn how to [record edits automatically with `observe`](observe.html).

### Parameters

<dl class="parameter-list"><dt><code>audio</code> <span class="parameter-type">path or audio mapping</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Audio to display. Use a WAV filename or <code>Path</code>, or a mapping with a CPU <code>torch.Tensor</code> under <code>waveform</code> (channels × samples) and an integer <code>sample_rate</code>. All annotation timestamps refer to the start of this audio. See <a href="audio.html">audio formats</a> for details.</p></dd><dt><code>annotation</code> <span class="parameter-type">Annotation or list of segments</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Speaker turns to draw over the waveform. Each dictionary needs <code>start</code> and <code>end</code> in seconds and a <code>speaker</code> (or <code>label</code>); <code>id</code> is optional. A <code>pyannote.core.Annotation</code> is also accepted. Omit to start without regions.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 2.7, &quot;speaker&quot;: &quot;SPEAKER_00&quot;}]</code></p></dd><dt><code>labels</code> <span class="parameter-type">Labels widget or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Shared speaker names and colors. Pass the same <code>Labels</code> instance to several widgets to keep their colors consistent. Omit to create a label pool automatically; this parameter accepts a widget, not a color dictionary.</p><p class="parameter-example"><span>Example value</span> <code>Labels({&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;})</code></p></dd><dt><code>markers</code> <span class="parameter-type">list of dictionaries or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Vertical markers at specific times. Each dictionary requires <code>time</code> in seconds; <code>label</code>, <code>id</code>, and <code>color</code> are optional. Useful for highlighting an event without creating an annotation region.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;time&quot;: 13.065, &quot;label&quot;: &quot;Overlap&quot;, &quot;color&quot;: &quot;#e11d48&quot;}]</code></p></dd><dt><code>**kwargs</code> <span class="parameter-type">additional widget keyword arguments</span><span class="parameter-default">Optional keyword arguments</span></dt><dd><p>Initial widget traits, such as <code>zoom</code> or a widget <code>layout</code>. See the synchronized-state section for traits supported by this widget.</p><p class="parameter-example"><span>Example value</span> <code>zoom=64.0</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.current_time)  # Read the current value
widget.current_time = 10.0  # Move the playhead to 10 seconds
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

The Jupyter <img class="jupyter-icon" src="assets/jupyter.svg" alt="" width="18" height="20"> icon marks settings that need a live notebook. To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

Click the waveform first to use [keyboard and gamepad shortcuts](shortcuts.html).

### `widget.active_label` · Unicode

Selected label for annotation edits; `None` clears the selection.

Example `"SPEAKER_00"`

**Mouse** Click a region to see its speaker. Click another region to switch speakers or click the selected region again to clear the selection. **Keyboard** Press <kbd>Tab</kbd> to select a turn and its label. Press <kbd>Esc</kbd> to clear the selection. **Gamepad** Use <kbd>L1</kbd> or <kbd>R1</kbd> to move between turns and their labels.

Editable in the demo.

### `widget.active_segment_id` · Unicode

ID of the active segment, or `None`. Usually updated by browser interactions; assigning it does not itself select or seek to a region.

Example `"segment-0"`

**Mouse** Click a region to select it. Click it again to deselect it. **Keyboard** <kbd>Tab</kbd> — Select the next region.
<kbd>Tab</kbd> + <kbd>Shift</kbd> — Select the previous region. **Gamepad** Use <kbd>L1</kbd> or <kbd>R1</kbd> to move between regions.

Editable in the demo.

### `widget.audio_as_base64` · Unicode

Encoded WAV audio as a data URL. Prefer assigning the `audio` property to load a file and perform the required preprocessing.

Example `"data:audio/x-wav;base64,..."`



Requires Jupyter. Load another recording in the notebook to change this value.

### `widget.beep` · Bool

Whether to play a short beep when playback crosses an annotation boundary.

Example `True`

**Keyboard** Focus the waveform and press <kbd>B</kbd> to toggle boundary sounds.

Editable in the demo.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**Mouse** Click the waveform to seek. **Keyboard** <kbd>↔</kbd> — Seek 0.1 s while paused with nothing selected.
<kbd>↔</kbd> + <kbd>Shift</kbd> — Seek 1 s instead. **Gamepad** <kbd>left stick</kbd> <kbd>↔</kbd> — Move horizontally to seek with nothing selected.
<kbd>left stick</kbd> <kbd>↔</kbd> + <kbd>A</kbd> — Hold A to seek five times faster.

Editable in the demo.

### `widget.duration` · Float

Loaded audio length in seconds, computed whenever `audio` is assigned. Python permits assignment, but changing it does not change the audio; treat it as derived state.

Example `30.0`



Requires Jupyter. Load another recording in the notebook to change this value.

### `widget.gap_threshold_ms` · Float

Red lines connect consecutive turns by the same speaker when the gap is shorter than this threshold in milliseconds. Overlapping turns by that speaker are also connected.

Example `200.0`

**Keyboard** Click the waveform and press <kbd>G</kbd> to show the lines. Press <kbd>G</kbd> again to hide them. **In this demo** When you finish dragging a boundary, the browser redraws the lines without a Python kernel. The threshold stays at the value you set. **Try it** Zoom in near 2.8 seconds. The first gap is 100 ms. Drag the end of the first turn back to 2.5 seconds and release. The gap now exceeds the default 200 ms threshold, so the line disappears. Restore the original boundary to see the line again.

Editable in the demo.

### `widget.labels` · Dict

Mapping from label names to CSS colors. This trait holds a dictionary, not the `Labels` widget accepted by constructors.

Example `{"SPEAKER_00": "#008b61"}`



Editable in the demo.

### `widget.markers` · List

Time markers: dictionaries with `time` in seconds and optional `label`, `id`, and `color`. Assignment fills in omitted fields.

Example `[{"time": 13.065, "label": "Overlap"}]`



Editable in the demo.

### `widget.playback_rate` · Float

Playback-speed multiplier; `1.0` is normal speed.

Example `1.5`



Editable in the demo.

### `widget.playing` · Bool

Playback state. Set `True` to request playback or `False` to pause; the browser may require a user gesture before playing audio.

Example `True`

**Keyboard** Focus the waveform and press <kbd>Space</kbd>. **Gamepad** Press the <kbd>left stick</kbd> straight down until it clicks to play or pause.

Editable in the demo.

### `widget.scroll_time` · Float

Horizontal scroll position in seconds along the displayed axis.

Example `5.0`

**Mouse** Zoom in, then scroll horizontally along the waveform.

Editable in the demo.

### `widget.segments` · List

Annotation regions with `start`, `end`, `label`, `id`, and `active` fields. Read browser edits here; prefer assigning `annotation` to replace regions and register their labels.

Example `[{"start": 1.0, "end": 2.5, "label": "SPEAKER_00", "id": "segment-0", "active": False}]`

**In this demo** Watch the start and end times change as you edit. Reloading resets the regions. **Mouse** Drag a region edge to change its boundary. **Keyboard** <kbd>↔</kbd> — Adjust the start of the selected region.
<kbd>↔</kbd> + <kbd>Shift</kbd> — Adjust its end. **Gamepad** Select a region and move the <kbd>left stick</kbd> or <kbd>right stick</kbd> horizontally to adjust its start or end.

Editable in the demo.

### `widget.zoom` · Float

Horizontal scale in pixels per second. Larger values zoom in; the frontend may clamp values to its supported range.

Example `64.0`

**Mouse** Hold <kbd>Ctrl</kbd> and scroll the mouse wheel. **Keyboard** <kbd>Z</kbd> — Zoom in.
<kbd>Z</kbd> + <kbd>Shift</kbd> — Zoom out. **Gamepad** Move the <kbd>right stick</kbd> vertically.

Editable in the demo.
