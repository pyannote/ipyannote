Read a longer transcript in a vertical, scrollable view.

```python
from ipyannote import sample

entries = sample.TRANSCRIPT
# [{"start": 0.125, "end": 3.225, "speaker": "SPEAKER_00",
#   "text": "So picture like a typical Tuesday morning meeting, right?"}, ...]

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.
```

```python
from ipyannote import VTranscript, Labels

widget = VTranscript(entries, labels=Labels(colors), height="220px")
widget
```

Download the runnable notebook: ../notebooks/vtranscript.ipynb


## Usage

```python
from ipyannote import VTranscript

VTranscript(
    transcript: list[dict],
    labels: ipyannote.blocks.labels.Labels | None = None,
    height='200px',
)
```

Each entry contains `start`, `end`, `speaker`, and `text`. Set `height` to a CSS size such as `"240px"`. Clicking an entry seeks to its start when connected to a player. The playhead highlights the active segment.

This widget exposes `current_time` but no zoom or shared time-axis traits. `sync_views` links the supported traits automatically.

### Parameters

<dl class="parameter-list"><dt><code>transcript</code> <span class="parameter-type">list of dictionaries</span><span class="parameter-default">Required</span></dt><dd><p>Use timestamps at any level of detail. Each entry can represent a word, a phrase, or an entire speaker turn. Include <code>speaker</code>, <code>text</code>, and the <code>start</code> and <code>end</code> times in seconds.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 0.3, &quot;speaker&quot;: &quot;SPEAKER_00&quot;, &quot;text&quot;: &quot;Hello&quot;}]</code></p></dd><dt><code>labels</code> <span class="parameter-type">Labels widget or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Shared speaker names and colors. Pass the same <code>Labels</code> instance to several widgets to keep their colors consistent. Omit to create a label pool automatically; this parameter accepts a widget, not a color dictionary.</p><p class="parameter-example"><span>Example value</span> <code>Labels({&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;})</code></p></dd><dt><code>height</code> <span class="parameter-type">CSS size string</span><span class="parameter-default">Optional · default: <code>&#x27;200px&#x27;</code></span></dt><dd><p>Height of the scrolling transcript viewport. Use a CSS size, rather than the integer pixel height used by plots.</p><p class="parameter-example"><span>Example value</span> <code>&quot;220px&quot;</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.current_time)  # Read the current value
widget.current_time = 10.0  # Move the playhead to 10 seconds
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

The Jupyter <img class="jupyter-icon" src="assets/jupyter.svg" alt="" width="18" height="20"> icon marks settings that need a live notebook. To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**In this demo** The playhead follows the selected turn. This transcript has no audio attached. **Mouse** Click a turn to move to its start time.

Editable in the demo.

### `widget.height` · Unicode

Transcript viewport height as a CSS size, such as `"220px"`. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `"220px"`



Requires Jupyter. Set before display and rerun the cell.

### `widget.labels` · Dict

Mapping from label names to CSS colors. This trait holds a dictionary, not the `Labels` widget accepted by constructors.

Example `{"SPEAKER_00": "#008b61"}`



Editable in the demo.

### `widget.transcript` · List

Timed transcript entries with `start`, `end`, `speaker`, and `text`. Times are in seconds. Replace the list to update the transcript.

Example `[{"start": 1.0, "end": 1.4, "speaker": "SPEAKER_00", "text": "Hello"}]`



Editable in the demo.
