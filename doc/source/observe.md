You can ask Python to run a function whenever a widget value changes. Let’s use `observe` to keep a history of speaker corrections so you can go back to an earlier version.

**[Download the notebook](notebooks/observe.ipynb) and run the cells in order in Jupyter.** You can edit the waveform on this page, but the Python functions below need a live kernel.

## Start with a waveform

Run this cell once. Python sends the recording and speaker turns to the widget. When you drag a boundary, the widget sends the updated turns back to Python through `widget.segments`.

<!-- live -->
```python
from ipyannote import Waveform, sample

widget = Waveform(sample.AUDIO, annotation=sample.DIARIZATION)
widget
```

You can read `widget.annotation` at any time to get a snapshot of the turns. To find out **when** to take a new snapshot, watch `segments`. It’s the synchronized attribute that `annotation` reads to build a `pyannote.core.Annotation`.

## Record each correction

Run the next cell before making your first edit. It saves the starting annotation and displays a counter below the cell.

```python
from ipywidgets import Label

history = [widget.annotation]
status = Label(value="No corrections yet")

def turns(segments):
    return [(s["start"], s["end"], s["label"]) for s in segments]

def record_edit(change):
    if turns(change["old"]) == turns(change["new"]):
        return
    history.append(widget.annotation)
    status.value = f"Corrections recorded: {len(history) - 1}"

widget.observe(record_edit, names="segments")
status
```

Click a turn to select it. The counter stays at zero because only the selection changed. Now drag the edge of that turn and release it. Python saves the corrected annotation and updates the counter without you rerunning the cell.

Each segment also has an ID and an `active` flag. Comparing just the times and speaker labels lets us ignore selection changes while still catching a new turn, a deletion, a boundary adjustment or a speaker change.

## What does the callback receive?

Jupyter passes your function a dictionary called `change`. For the callback above, these are the most useful entries.

| Entry | Value |
| --- | --- |
| `change["owner"]` | The waveform that changed. Use this when several widgets share a callback. |
| `change["name"]` | The name of the attribute that changed, here `"segments"`. |
| `change["old"]` | The list of turns before the change. |
| `change["new"]` | The updated list of turns. |

Changes made from Python can trigger the same callback. For example, assigning a new annotation to `widget.annotation` replaces `widget.segments`. If you edit a list or dictionary from Python, assign a new value to the attribute so the widget can detect the change.

## Stop recording and restore a version

Run this cell to stop recording and put the original turns back on the waveform. Pass the same function and attribute name you used with `observe`.

```python
widget.unobserve(record_edit, names="segments")
widget.annotation = history[0]
```

Look back at the waveform. The boundary you moved should be back where it started. Your corrections are still in `history`. To display the most recent version again, run `widget.annotation = history[-1]`. The history lives in memory until you restart the kernel or replace the list.

## What else can you observe?

Look under **Synchronized state** on each widget page. Pass the attribute name without the `widget.` prefix to `observe`.

| Widget | Attribute | What you could do |
| --- | --- | --- |
| [Waveform](waveform.html#synchronized-state) | `active_segment_id` | Show details for the selected turn. Clear them when the value becomes `None`. |
| [Labels](labels.html#synchronized-state) | `active_label` | Recalculate speaking time for the selected speaker. |
| [Controls](controls.html#synchronized-state) | `playing` | Save the current position when playback pauses. |
| [Horizontal transcript](htranscript.html#synchronized-state) | `current_time` | Display the text around the playhead. Keep this callback fast because it can run many times during playback. |

If you just want two widgets to follow the same playhead, [synchronize their views](synchronization.html). Those links work in the browser even when there’s no Python kernel.
