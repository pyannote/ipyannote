`sync_views` makes several widgets behave as views of one recording. It links only traits each widget supports, so horizontal transcripts can participate even though they do not have a time-scaled axis.

These examples use the recording and annotations bundled with [`ipyannote.sample`](audio.html#bundled-sample). Each cell runs independently. You can also [download all five examples as a notebook](notebooks/synchronization.ipynb).

## A shared playhead and viewport

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import sample, Waveform, HTranscript
from ipyannote.utils.sync import sync_views

waveform = Waveform(sample.AUDIO)
transcript = HTranscript(sample.WORDS)
unlink = sync_views(waveform, transcript)
VBox([waveform, transcript])
```

Click a word to move the waveform’s playhead. In a notebook, call `unlink()` to disconnect the two views.

The shared traits are `current_time`, `scroll_time`, `zoom`, `axis_start`, and `axis_duration`. When a Waveform is present, the common axis defaults to `[0, waveform.duration]`. Multiple Waveforms must have equal durations.

Try the [synchronized example in the embedding guide](embedding.html#try-the-exported-widgets) to see a waveform, a transcript row for each speaker, and speaker probability curves follow the same playhead.

## Preserve cropped timestamps

You can plot scores for just part of a recording. In the [TimeSeries](series.html) example below, each sample spans 20 ms. Taking samples 100 through 499 gives us eight seconds of speech scores starting two seconds into the recording.

Set `series.offset` to the start of the crop before calling `sync_views`. The curve then lines up with the waveform from 2 to 10 seconds, while the time axis still covers the full recording.

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import TimeSeries, Waveform, sample
from ipyannote.utils.sync import sync_views

scores = sample.PROBABILITIES
step = scores["step"]
speech = scores["speech"][100:500]

waveform = Waveform(sample.AUDIO)
series = TimeSeries(duration=len(speech) * step, Speech=speech, fill=True, height=90)
series.offset = 100 * step
sync_views(waveform, series)
VBox([waveform, series])
```

## Independent playheads

Click a different point in each waveform, then press <kbd>Z</kbd> to zoom in. Both views zoom together while the playheads stay independent.

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import sample, Waveform
from ipyannote.utils.sync import sync_views

waveform_a = Waveform(sample.AUDIO)
waveform_b = Waveform(sample.AUDIO)
sync_views(waveform_a, waveform_b, sync_time=False)
VBox([waveform_a, waveform_b])
```

## Link other traits

Try the play button or change the speed. The `js_sync` link works here in the browser. The clock follows playback only in a live notebook because this example links `current_time` through Python with `sync`.

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import sample, Waveform, Controls
from ipyannote.utils.sync import js_sync, sync

waveform = Waveform(sample.AUDIO)
controls = Controls()

# Frontend link: survives HTML export.
stop_transport = js_sync(waveform, controls, ["playing", "playback_rate"])

# Python link: requires a running kernel.
stop_python_link = sync(waveform, controls, ["current_time"])
VBox([waveform, controls])
```

## Mutually exclusive groups

**Run this cell in a live notebook.** Start one waveform, then start the other. The first stops automatically.

```python
from ipywidgets import VBox
from ipyannote import sample, Waveform
from ipyannote.utils.sync import exclusive_sync

waveform_a = Waveform(sample.AUDIO)
waveform_b = Waveform(sample.AUDIO)
stop_exclusive = exclusive_sync("playing", waveform_a, waveform_b)
VBox([waveform_a, waveform_b])
```

`exclusive_sync` observes boolean traits in Python. Pass a list of widgets to treat them as one group. Only one group can be active at a time. Each waveform keeps its own playback position.
