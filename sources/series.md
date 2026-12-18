Plot uniformly sampled probability or score curves alongside audio.

```python
import numpy as np
from ipyannote import sample

scores = sample.PROBABILITIES
# One probability per speaker every 0.02 seconds.
speakers = {name: np.array(values) for name, values in scores["speakers"].items()}
# SPEAKER_00 starts at 0.06 and SPEAKER_01 at 0.01.

# Simulate missing scores for SPEAKER_00 from 16 to 18 seconds.
start, end = round(16 / scores["step"]), round(18 / scores["step"])
speakers["SPEAKER_00"][start:end] = np.nan
colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
```

```python
from ipyannote import Labels, TimeSeries

widget = TimeSeries(
    duration=len(speakers["SPEAKER_00"]) * scores["step"],
    labels=Labels(colors), overlay=True, fill=True, height=72,
    **speakers,
)
widget
```

Download the runnable notebook: ../notebooks/series.ipynb


## Usage

```python
from ipyannote import TimeSeries

TimeSeries(
    duration: float | None = None,
    labels: ipyannote.blocks.labels.Labels | None = None,
    height: int | None = None,
    overlay: bool = False,
    fill: bool = False,
    missing_value: float | None = None,
    **kwargs: list[float | int],
)
```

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

Use dictionary assignment to update a series and trigger synchronization. Updating the data in place does not necessarily notify traitlets.

### Parameters

<dl class="parameter-list"><dt><code>duration</code> <span class="parameter-type">number of seconds</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Time span represented by the data. For uniformly sampled scores, use the number of samples multiplied by the sampling interval. Pass a number explicitly; <code>None</code> is not a usable duration.</p><p class="parameter-example"><span>Example value</span> <code>30.0</code></p></dd><dt><code>labels</code> <span class="parameter-type">Labels widget or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Shared speaker names and colors. Pass the same <code>Labels</code> instance to several widgets to keep their colors consistent. Omit to create a label pool automatically; this parameter accepts a widget, not a color dictionary.</p><p class="parameter-example"><span>Example value</span> <code>Labels({&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;})</code></p></dd><dt><code>height</code> <span class="parameter-type">integer pixels or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Height of each plot in pixels. <code>None</code> lets the frontend choose its height.</p><p class="parameter-example"><span>Example value</span> <code>120</code></p></dd><dt><code>overlay</code> <span class="parameter-type">bool</span><span class="parameter-default">Optional · default: <code>False</code></span></dt><dd><p>Set <code>True</code> to draw series on top of each other, or <code>False</code> to stack them vertically. Double-clicking the rendered plot toggles this setting.</p><p class="parameter-example"><span>Example value</span> <code>True</code></p></dd><dt><code>fill</code> <span class="parameter-type">bool</span><span class="parameter-default">Optional · default: <code>False</code></span></dt><dd><p>Fill the area beneath each curve. This makes probability tracks easier to compare at a glance.</p><p class="parameter-example"><span>Example value</span> <code>True</code></p></dd><dt><code>missing_value</code> <span class="parameter-type">number or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>An additional sentinel for missing samples. These values become gaps with shaded backgrounds. <code>np.nan</code> is always treated as missing; <code>None</code> means no additional sentinel.</p><p class="parameter-example"><span>Example value</span> <code>-1.0</code></p></dd><dt><code>**kwargs</code> <span class="parameter-type">named series of numbers</span><span class="parameter-default">Optional keyword arguments</span></dt><dd><p>Each extra keyword defines a curve: its name becomes the series label and its value is a list or array of samples on a 0–1 scale. All samples are spaced uniformly across <code>duration</code>. These keywords are data series, not arbitrary widget settings.</p><p class="parameter-example"><span>Example value</span> <code>SPEAKER_00=[0.1, 0.8, 0.4], SPEAKER_01=[0.0, 0.2, 0.1]</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.current_time)  # Read the current value
widget.current_time = 10.0  # Move the playhead to 10 seconds
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.axis_duration` · Float

Shared time-axis span in seconds. `0` uses the widget’s own `offset` and `duration`.

Example `30.0`



Editable in the demo.

### `widget.axis_start` · Float

Absolute start of the shared time axis in seconds, used when `axis_duration` is positive.

Example `0.0`



Editable in the demo.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**Mouse** Click the plot to move the playhead.

Editable in the demo.

### `widget.duration` · Float

Duration of the displayed data in seconds.

Example `30.0`



Editable in the demo.

### `widget.fill` · Bool

Whether to fill the area beneath each plotted curve.

Example `True`



Editable in the demo.

### `widget.height` · Int

Plot height in pixels; `None` uses the frontend’s automatic sizing.

Example `120`



Editable in the demo.

### `widget.labels` · Dict

Mapping from label names to CSS colors. This trait holds a dictionary, not the `Labels` widget accepted by constructors.

Example `{"SPEAKER_00": "#008b61"}`



Editable in the demo.

### `widget.offset` · Float

Absolute time of the first data sample, in seconds.

Example `2.0`



Editable in the demo.

### `widget.overlay` · Bool

Whether curves share one plot (`True`) or appear in stacked rows (`False`). Double-clicking the plot also toggles this value.

Example `True`

**Mouse** Double-click to switch between stacked and overlaid curves.

Editable in the demo.

### `widget.scroll_time` · Float

Horizontal scroll position in seconds along the displayed axis.

Example `5.0`

**Mouse** Zoom in, then scroll horizontally across the plot.

Editable in the demo.

### `widget.time_series` · Dict

Mapping from series names to lists of values; `None` marks missing samples. Prefer `widget[name] = values` to clean missing data and register labels.

Example `{"SPEAKER_00": [0.1, 0.8, None, 0.4]}`

**In this demo** The keys match the speaker names in widget.labels. Change a speaker’s color there to update its curve.

Editable in the demo.

### `widget.zoom` · Float

Horizontal scale in pixels per second. Larger values zoom in; the frontend may clamp values to its supported range.

Example `64.0`

**Mouse** Hold <kbd>Ctrl</kbd> and scroll the mouse wheel over the plot.

Editable in the demo.
