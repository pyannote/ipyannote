Keep speaker colors and label selection consistent across widgets.

```python
colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.
```

```python
from ipyannote import Labels

widget = Labels(colors)
widget
```

Download the runnable notebook: ../notebooks/labels.ipynb


## Usage

```python
from ipyannote import Labels

Labels(
    labels: dict[str, str] | None = None,
)
```

Share one Labels instance between waveform, transcript, and score views. Its buttons select the active label used by the waveform editor.

```python
from ipyannote import Labels

widget = Labels({"Alice": "#008b61"})
widget["Bob"] = "#7661c4"
color = widget["Alice"]
```

Looking up a new label assigns the next color in the built-in cycle. Use explicit colors for stable visual identity across independently built pages.

### Parameters

<dl class="parameter-list"><dt><code>labels</code> <span class="parameter-type">dictionary of colors or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Initial mapping from speaker names to CSS colors. Omit to start with an empty mapping; looking up an unknown name assigns it a color from the built-in cycle.</p><p class="parameter-example"><span>Example value</span> <code>{&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;}</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.active_label)  # Read the current value
widget.active_label = "SPEAKER_01"  # Select the second speaker
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.active_label` · Unicode

Selected label for annotation edits; `None` clears the selection.

Example `"SPEAKER_00"`

**In this demo** The selected speaker appears here. None means no speaker is selected. **Mouse** Click a speaker to select it. Click again to clear the selection. **Keyboard** Press <kbd>Tab</kbd> to focus a speaker button and press <kbd>Space</kbd> or <kbd>Enter</kbd>.

Editable in the demo.

### `widget.labels` · Dict

Mapping from label names to CSS colors. This trait holds a dictionary, not the `Labels` widget accepted by constructors.

Example `{"SPEAKER_00": "#008b61"}`



Editable in the demo.
