from collections.abc import Callable

from anywidget import AnyWidget
from ipywidgets import jslink, link
from traitlets import Bool


def js_sync(
    source: AnyWidget,
    target: AnyWidget,
    keys: list[str],
) -> Callable:
    """Link source and target widgets attributes using on Javascript side.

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
        Function to unlink the attributes
    """
    unlinks = {key: jslink((source, key), (target, key)).unlink for key in keys}

    def unlink():
        for unlink in unlinks.values():
            unlink()

    return unlink


def sync(
    source: AnyWidget,
    target: AnyWidget,
    keys: list[str],
) -> Callable:
    """Link source and target widgets attributes using on Python side.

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
        Function to unlink the attributes
    """
    unlinks = {key: link((source, key), (target, key)).unlink for key in keys}

    def unlink():
        for unlink in unlinks.values():
            unlink()

    return unlink


# traits that make up a shared "view" of the recording besides the playhead:
# the scroll position, the zoom level and the time axis. They are jslink-ed
# together by `sync_views`; the playhead (`current_time`) is handled separately
# and gated by the `sync_time` flag. Each trait is linked only among the widgets
# that actually expose it, so widgets with a partial trait set (e.g. a
# transcript with only `current_time`) can be mixed into the same call.
VIEW_TRAITS = (
    "scroll_time",
    "zoom",
    "axis_start",
    "axis_duration",
)


def sync_views(
    *widgets,
    start: float | None = None,
    duration: float | None = None,
    sync_time: bool = True,
) -> Callable:
    """Synchronize the view across several widgets.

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
    the audio's ``[0, audio duration]`` frame automatically: ``start`` defaults
    to ``0.0`` and ``duration`` to the Waveform's ``duration``. All Waveforms in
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

        sync_views(series_a, series_b, sync_time=False)
    """
    # 0. when a Waveform is part of the group, the shared axis must match the
    #    audio's [0, duration] frame (Waveforms have no axis_* traits and always
    #    draw on [0, audio duration]). Default start/duration to that frame and
    #    make sure every Waveform agrees on the duration.
    from ..blocks.waveform import Waveform

    waveforms = [w for w in widgets if isinstance(w, Waveform)]
    if waveforms:
        durations = [w.duration for w in waveforms]
        reference = durations[0]
        if any(abs(d - reference) > 1e-6 for d in durations):
            raise ValueError(
                "All Waveform widgets must share the same duration, got "
                f"{sorted(set(durations))}."
            )
        if start is None:
            start = 0.0
        if duration is None:
            duration = reference

    # 1. compute and apply a common axis on the axis-aware widgets
    axis_widgets = [w for w in widgets if w.has_trait("axis_duration")]
    if axis_widgets:
        if start is None:
            start = min(w.offset for w in axis_widgets)
        if duration is None:
            end = max(w.offset + w.duration for w in axis_widgets)
            duration = end - start
        for widget in axis_widgets:
            widget.axis_start = start
            widget.axis_duration = duration

    # 2. jslink each view trait among the widgets that expose it, using the
    #    first such widget as a hub (jslink is bidirectional and transitive).
    #    The playhead is included only when `sync_time` is set.
    traits = ("current_time", *VIEW_TRAITS) if sync_time else VIEW_TRAITS
    unlinks: list[Callable] = []
    for trait in traits:
        group = [w for w in widgets if w.has_trait(trait)]
        if len(group) < 2:
            continue
        hub = group[0]
        for widget in group[1:]:
            unlinks.append(jslink((hub, trait), (widget, trait)).unlink)

    def unlink():
        for unlink_one in unlinks:
            unlink_one()

    return unlink


def exclusive_sync(
    trait: str,
    *groups: AnyWidget | list[AnyWidget] | tuple[AnyWidget, ...],
) -> Callable:
    """Make a boolean trait mutually exclusive across groups of widgets.

    Each argument after ``trait`` is either a single widget (exclusive) or a
    list of widgets that form a group that flips together. When any widget
    (or group) sets ``trait`` to ``True``, widgets in the other groups have
    ``trait`` set to ``False``. Within a group, all members flip in lockstep.

    Parameters
    ----------
    trait : str
        Name of the boolean trait to coordinate (e.g. ``"playing"``,
        ``"active"``, ``"selected"``). All widgets must expose this trait.
    *groups : widget or list of widgets
        Widgets (or groups of widgets) to coordinate.

    Returns
    -------
    unlink : Callable
        Function to stop the synchronization.

    Notes
    -----
    Only the named trait is coordinated. For ``trait="playing"`` on waveforms,
    this does **not** touch ``current_time``: when switching which widget is
    playing, each widget resumes from its own ``current_time``. If you want
    them to share a playback position, also call
    ``js_sync(a, b, ["current_time"])``.

    A playing waveform accepts seeks from linked views and ignores its own
    time updates. If two linked waveforms play at once, both publish playback
    positions and can seek each other. Use exclusive playback when sharing
    a playhead between recordings.

    Examples
    --------
    Only one of three waveforms plays at a time::

        exclusive_sync("playing", w1, w2, w3)

    Two waveforms play together, a third plays exclusively with them::

        exclusive_sync("playing", [w1, w2], w3)

    At most one label widget is "active"::

        exclusive_sync("active", l1, l2, l3)
    """
    normalized: list[list[AnyWidget]] = [
        list(g) if isinstance(g, (list, tuple)) else [g] for g in groups
    ]

    for group in normalized:
        for widget in group:
            descriptor = widget.traits().get(trait)
            if descriptor is None:
                raise TypeError(f"{type(widget).__name__} has no trait named {trait!r}")
            if not isinstance(descriptor, Bool):
                raise TypeError(
                    f"Trait {trait!r} on {type(widget).__name__} must be a "
                    f"Bool, got {type(descriptor).__name__}"
                )

    handlers: list[tuple[AnyWidget, Callable]] = []

    for i, group in enumerate(normalized):
        others: list[AnyWidget] = [
            w for j, other_group in enumerate(normalized) if j != i for w in other_group
        ]
        for widget in group:
            mates = [w for w in group if w is not widget]

            def make_handler(mates=mates, others=others, trait=trait):
                def on_change(change):
                    if change["new"]:
                        for other in others:
                            if getattr(other, trait):
                                setattr(other, trait, False)
                        for mate in mates:
                            if not getattr(mate, trait):
                                setattr(mate, trait, True)
                    else:
                        for mate in mates:
                            if getattr(mate, trait):
                                setattr(mate, trait, False)

                return on_change

            handler = make_handler()
            widget.observe(handler, names=trait)
            handlers.append((widget, handler))

    def unlink():
        for widget, handler in handlers:
            widget.unobserve(handler, names=trait)

    return unlink
