A compact transport for play/pause, seeking, and playback speed.

```python
speeds = [0.5, 1.0, 1.5, 2.0]
# Playback rates range from half speed to double speed.
```

```python
from ipyannote import Controls

widget = Controls(allowed_speed_rates=speeds)
widget
```

Download the runnable notebook: ../notebooks/controls.ipynb


## Usage

```python
from ipyannote import Controls

Controls(
    allowed_speed_rates: list[float] = [0.25, 0.5, 1.0, 1.5, 2.0],
    **kwargs,
)
```

Controls does not contain audio. Use `sync_views` for the playhead, then `js_sync` for `playing` and `playback_rate`. Enter a time in seconds and press <kbd>Enter</kbd> to seek. The speed must be one of `allowed_speed_rates`, and every allowed rate must be positive.

**Gamepad input is supported only in Google Chrome.** Click 🎮 to check the connection and view shortcuts. Playback requires a user gesture in most browsers.

### Parameters

<dl class="parameter-list"><dt><code>allowed_speed_rates</code> <span class="parameter-type">list of positive numbers</span><span class="parameter-default">Optional · default: <code>[0.25, 0.5, 1.0, 1.5, 2.0]</code></span></dt><dd><p>Playback-speed choices shown in the menu. <code>1.0</code> means normal speed. Include the speed you intend to use: assigning a <code>playback_rate</code> outside this list raises <code>TraitError</code>. The controls must be <a href="synchronization.html#link-other-traits">linked to a Waveform</a> to play audio.</p><p class="parameter-example"><span>Example value</span> <code>[0.5, 1.0, 1.5, 2.0]</code></p></dd><dt><code>**kwargs</code> <span class="parameter-type">additional widget keyword arguments</span><span class="parameter-default">Optional keyword arguments</span></dt><dd><p>Initial control traits, such as the displayed time. See the synchronized-state section for available controls. This does not connect the controls to audio.</p><p class="parameter-example"><span>Example value</span> <code>current_time=5.0</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.playback_rate)  # Read the current value
widget.playback_rate = 1.5  # Set playback speed to 1.5×
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.allowed_speed_rates` · List

Playback speeds offered by the controls, as positive multipliers of normal speed.

Example `[0.5, 1.0, 1.5, 2.0]`



Editable in the demo.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**Keyboard** Type a time in seconds and press <kbd>Enter</kbd>.

Editable in the demo.

### `widget.playback_rate` · Float

Playback-speed multiplier; must be one of `allowed_speed_rates`. Invalid assignments raise `TraitError`.

Example `1.5`

**Mouse** Choose a speed from the menu. **Keyboard** Focus the speed menu and press <kbd>↑</kbd> or <kbd>↓</kbd>.

Editable in the demo.

### `widget.playing` · Bool

Play/pause state of the controls. Link it to a Waveform with `js_sync` to control actual audio playback; playback may require a browser user gesture.

Example `True`

**In this demo** The play button toggles this value without playing audio. **Mouse** Click play or pause. The standalone controls have no audio attached. **Keyboard** Focus the play button and press <kbd>Space</kbd> or <kbd>Enter</kbd>.

Editable in the demo.
