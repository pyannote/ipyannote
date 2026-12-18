Import paths and signatures are generated from the current source at build time. Widget guides include runnable examples and state traits.

## Widgets and applications

| Class | Import path | Guide |
| --- | --- | --- |
| `Waveform` | `ipyannote.Waveform` | [waveform](waveform.html) |
| `Controls` | `ipyannote.Controls` | [controls](controls.html) |
| `Labels` | `ipyannote.Labels` | [labels](labels.html) |
| `HTranscript` | `ipyannote.HTranscript` | [htranscript](htranscript.html) |
| `VTranscript` | `ipyannote.VTranscript` | [vtranscript](vtranscript.html) |
| `TimeSeries` | `ipyannote.TimeSeries` | [series](series.html) |
| `Timeline` | `ipyannote.blocks.timeline.Timeline` | [timeline](timeline.html) |
| `Spectrogram` | `ipyannote.blocks.spectrogram.Spectrogram` | [spectrogram](spectrogram.html) |
| `IAnnotation` | `ipyannote.IAnnotation` | [annotation](annotation.html) |
| `ITranscription` | `ipyannote.apps.ITranscription` | [itranscription](itranscription.html) |
| `IDiarizationErrorRate` | `ipyannote.apps.IDiarizationErrorRate` | [der](der.html) |
| `IWordErrorRate` | `ipyannote.apps.IWordErrorRate` | [wer](wer.html) |

## Synchronization and data utilities

### sync_views

`ipyannote.utils.sync.sync_views`

```python
sync_views(
    *widgets,
    start: float | None = None,
    duration: float | None = None,
    sync_time: bool = True,
)
```
<details><summary>Parameters and behavior</summary><pre>Synchronize the view across several widgets.

This is the one-stop helper to make a group of time-based widgets behave as
linked views of the same recording. It does two things:

1. **Shared axis.** Widgets exposing ``axis_start``/``axis_duration`` (e.g.
   ``TimeSeries``/``Timeline``) are placed on a common
   ``[start, start + duration]`` axis. By default each such widget maps its
   own ``[offset, offset + duration]`` onto the full width, so two synced
   widgets with different ``offset`` would draw the same ``current_time`` at
   different positions; a shared axis makes every absolute time map to the
   same horizontal pixel, so their cursors line up.

2. **Shared navigation.** ``scroll_time``, ``zoom``, ``axis_start`` and
   ``axis_duration`` are ``jslink``-ed across the widgets, so scrolling and
   zooming on any one drives the others. The playhead (``current_time``) is
   linked too unless ``sync_time=False``.

Each trait is linked only among the widgets that actually have it, so you
can freely mix, say, a ``Timeline``, several ``TimeSeries`` widgets and a transcript
(which only exposes ``current_time``) in a single call.

When a ``Waveform`` is part of the group, axis-aware widgets are aligned to
the audio&#x27;s ``[0, audio duration]`` frame automatically: ``start`` defaults
to ``0.0`` and ``duration`` to the Waveform&#x27;s ``duration``. All Waveforms in
the call must share the same ``duration`` (a ``ValueError`` is raised
otherwise). Pass ``start``/``duration`` explicitly to override.

Parameters
----------
*widgets : AnyWidget
    Widgets to synchronize.
start : float, optional
    Absolute time mapped to the left edge. Defaults to ``0.0`` when a
    ``Waveform`` is present, otherwise to the smallest ``offset`` among the
    axis-aware widgets.
duration : float, optional
    Total span of the axis (in seconds). Defaults to the ``Waveform``
    duration when one is present, otherwise to spanning from ``start`` to
    the largest ``offset + duration`` among the axis-aware widgets.
sync_time : bool, optional
    Whether to link the playhead (``current_time``) across the widgets.
    Defaults to ``True``. Set to ``False`` to share only the viewport
    (scroll/zoom/axis) while letting each widget keep its own cursor.

Returns
-------
unlink : Callable
    Function that removes every link created by this call.

Examples
--------
Sync two time series extracted from different parts of a recording::

    sync_views(series_a, series_b)

Sync a time series with a waveform (start/duration taken from the waveform)::

    sync_views(waveform, series)

Share only the viewport, not the playhead::

    sync_views(series_a, series_b, sync_time=False)</pre></details>

### js_sync

`ipyannote.utils.sync.js_sync`

```python
js_sync(
    source: anywidget.widget.AnyWidget,
    target: anywidget.widget.AnyWidget,
    keys: list[str],
)
```
<details><summary>Parameters and behavior</summary><pre>Link source and target widgets attributes using on Javascript side.

Parameters
----------
source : AnyWidget
    Source widget.
target : AnyWidget
    Target widget.
keys : list[str]
    List of attributes to link.

Returns
-------
unlink : Callable
    Function to unlink the attributes</pre></details>

### sync

`ipyannote.utils.sync.sync`

```python
sync(
    source: anywidget.widget.AnyWidget,
    target: anywidget.widget.AnyWidget,
    keys: list[str],
)
```
<details><summary>Parameters and behavior</summary><pre>Link source and target widgets attributes using on Python side.

Parameters
----------
source : AnyWidget
    Source widget.
target : AnyWidget
    Target widget.
keys : list[str]
    List of attributes to link.

Returns
-------
unlink : Callable
    Function to unlink the attributes</pre></details>

### exclusive_sync

`ipyannote.utils.sync.exclusive_sync`

```python
exclusive_sync(
    trait: str,
    *groups: anywidget.widget.AnyWidget | list[anywidget.widget.AnyWidget] | tuple[anywidget.widget.AnyWidget, ...],
)
```
<details><summary>Parameters and behavior</summary><pre>Make a boolean trait mutually exclusive across groups of widgets.

Each argument after ``trait`` is either a single widget (exclusive) or a
list of widgets that form a group that flips together. When any widget
(or group) sets ``trait`` to ``True``, widgets in the other groups have
``trait`` set to ``False``. Within a group, all members flip in lockstep.

Parameters
----------
trait : str
    Name of the boolean trait to coordinate (e.g. ``&quot;playing&quot;``,
    ``&quot;active&quot;``, ``&quot;selected&quot;``). All widgets must expose this trait.
*groups : widget or list of widgets
    Widgets (or groups of widgets) to coordinate.

Returns
-------
unlink : Callable
    Function to stop the synchronization.

Notes
-----
Only the named trait is coordinated. For ``trait=&quot;playing&quot;`` on waveforms,
this does **not** touch ``current_time``: when switching which widget is
playing, each widget resumes from its own ``current_time``. If you want
them to share a playback position, also call
``js_sync(a, b, [&quot;current_time&quot;])``.

A playing waveform accepts seeks from linked views and ignores its own
time updates. If two linked waveforms play at once, both publish playback
positions and can seek each other. Use exclusive playback when sharing
a playhead between recordings.

Examples
--------
Only one of three waveforms plays at a time::

    exclusive_sync(&quot;playing&quot;, w1, w2, w3)

Two waveforms play together, a third plays exclusively with them::

    exclusive_sync(&quot;playing&quot;, [w1, w2], w3)

At most one label widget is &quot;active&quot;::

    exclusive_sync(&quot;active&quot;, l1, l2, l3)</pre></details>

### load_audio

`ipyannote.utils.load.load_audio`

```python
load_audio(
    audio: Union[str, pathlib._local.Path, Mapping],
)
```
