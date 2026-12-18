Add a labeled time ruler to synchronized audio and score views.

```python
from ipyannote.blocks.timeline import Timeline

widget = Timeline(duration=30, primary_tick_interval=5., secondary_tick_interval=1.)
widget
```

Download the runnable notebook: ../notebooks/timeline.ipynb


## Usage

```python
from ipyannote.blocks.timeline import Timeline

Timeline(
    duration: float,
    primary_tick_interval: float = 10.0,
    secondary_tick_interval: float = 5.0,
    height: int = 20,
    offset: float = 0.0,
    **kwargs,
)
```

Import Timeline from `ipyannote.blocks.timeline`; it is not currently re-exported at the package root. `primary_tick_interval` controls labeled ticks and `secondary_tick_interval` controls intermediate ticks, both in seconds.

Like TimeSeries, Timeline has an `offset` for its own data extent and shared `axis_start` / `axis_duration` traits for the viewport. Call `sync_views` to keep its ruler aligned with the audio and plots.

### Parameters

<dl class="parameter-list"><dt><code>duration</code> <span class="parameter-type">number of seconds</span><span class="parameter-default">Required</span></dt><dd><p>Length of the standalone time ruler. It covers <code>offset</code> through <code>offset + duration</code>, unless a shared time axis is set with <code>sync_views</code>.</p><p class="parameter-example"><span>Example value</span> <code>30.0</code></p></dd><dt><code>primary_tick_interval</code> <span class="parameter-type">number of seconds</span><span class="parameter-default">Optional · default: <code>10.0</code></span></dt><dd><p>Spacing between primary labeled ticks on the time ruler.</p><p class="parameter-example"><span>Example value</span> <code>10.0</code></p></dd><dt><code>secondary_tick_interval</code> <span class="parameter-type">number of seconds</span><span class="parameter-default">Optional · default: <code>5.0</code></span></dt><dd><p>Spacing between secondary ticks between the primary labels.</p><p class="parameter-example"><span>Example value</span> <code>5.0</code></p></dd><dt><code>height</code> <span class="parameter-type">integer pixels</span><span class="parameter-default">Optional · default: <code>20</code></span></dt><dd><p>Height of the time ruler.</p><p class="parameter-example"><span>Example value</span> <code>35</code></p></dd><dt><code>offset</code> <span class="parameter-type">number of seconds</span><span class="parameter-default">Optional · default: <code>0.0</code></span></dt><dd><p>Absolute time at the left edge of the standalone ruler. Use a nonzero value for a ruler covering a crop later in the recording.</p><p class="parameter-example"><span>Example value</span> <code>10.0</code></p></dd><dt><code>**kwargs</code> <span class="parameter-type">additional widget keyword arguments</span><span class="parameter-default">Optional keyword arguments</span></dt><dd><p>Initial widget traits, such as <code>zoom</code> or a widget <code>layout</code>. See the synchronized-state section for traits supported by this widget.</p><p class="parameter-example"><span>Example value</span> <code>zoom=64.0</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.current_time)  # Read the current value
widget.current_time = 10.0  # Move the playhead to 10 seconds
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

The Jupyter <img class="jupyter-icon" src="assets/jupyter.svg" alt="" width="18" height="20"> icon marks settings that need a live notebook. To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.axis_duration` · Float

Shared time-axis span in seconds. `0` uses the widget’s own `offset` and `duration`. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `30.0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.axis_start` · Float

Absolute start of the shared time axis in seconds, used when `axis_duration` is positive. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `0.0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**In this demo** The playhead position is measured in seconds from the recording start. **Mouse** Click the time ruler to seek.

Editable in the demo.

### `widget.duration` · Float

Standalone timeline span in seconds; used when `axis_duration` is zero. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `30.0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.height` · Int

Timeline height in pixels. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `120`



Requires Jupyter. Set before display and rerun the cell.

### `widget.offset` · Float

Absolute start of the standalone timeline in seconds; used when `axis_duration` is zero. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `2.0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.primary_tick_interval` · Float

Spacing between primary labeled ticks, in seconds. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `10.0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.scroll_time` · Float

Horizontal scroll position in seconds along the displayed axis.

Example `5.0`



Editable in the demo.

### `widget.secondary_tick_interval` · Float

Spacing between secondary ticks, in seconds. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `5.0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.zoom` · Float

Horizontal scale in pixels per second. Larger values zoom in; the frontend may clamp values to its supported range.

Example `64.0`



Editable in the demo.
