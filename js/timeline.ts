import type { RenderContext } from "@anywidget/types";
import WaveSurfer from "wavesurfer.js";
import TimelinePlugin from "wavesurfer.js/dist/plugins/timeline.js";
import "./timeline.css";
import { bindCurrentTimeSync, bindScrollSync, bindZoomSync } from "./sync";

interface WidgetModel {
    // duration of the timeline in seconds
    duration: number;
    // interval between primary ticks in seconds
    primary_tick_interval: number;
    // interval between secondary ticks in seconds
    secondary_tick_interval: number;
    // height of the timeline in pixels
    height: number;
    // absolute time at the left edge in seconds
    offset: number;
    // shared viewport mapped onto the full width: absolute time at the left
    // edge and its total span. `axis_duration === 0` means "use
    // [offset, offset + duration]" (standalone).
    axis_start: number;
    axis_duration: number;
    // timeline zoom
    zoom: number;
    // timeline scroll position in seconds
    scroll_time: number;
    // current time in seconds for displaying cursor position over the timeline
    current_time: number;
}

// WaveSurfer checks label intervals only at positions on its tick grid.
// Match its centisecond rounding so both sets of labels land on that grid.
export function tickOptions(primary: number, secondary: number, duration: number) {
    const labels = { primaryLabelInterval: primary, secondaryLabelInterval: secondary };
    let a = Math.round(primary * 100);
    let b = Math.round(secondary * 100);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a <= 0 || b <= 0) {
        return labels;
    }
    while (b) [a, b] = [b, a % b];
    const timeInterval = a / 100;
    // The plugin creates a scroll listener per notch, even outside the viewport.
    // Keep its adaptive spacing for exceptionally dense timelines.
    return duration / timeInterval > 10000 ? labels : { ...labels, timeInterval };
}

function render({ model, el }: RenderContext<WidgetModel>) {
    const container = document.createElement("div");
    container.classList.add("ipyannote", "ipyannote-timeline");

    // The timeline *is* its axis: `offset`/`duration` are the standalone
    // fallback, `axis_start`/`axis_duration` the shared viewport (0 ⇒ fallback).
    // Reading the axis lets a timeline line up with synced TimeSeries widgets.
    const getAxis = () => {
        const axis_start = (model.get("axis_start") as number) || 0;
        const axis_duration = (model.get("axis_duration") as number) || 0;
        if (axis_duration > 0) {
            return { start: axis_start, duration: axis_duration };
        }
        const start = ((model.get("offset") as number) || 0);
        const duration = model.get("duration") as number;
        return { start, duration };
    };
    const { start, duration } = getAxis();
    const timeline = TimelinePlugin.create({
        ...tickOptions(model.get("primary_tick_interval"), model.get("secondary_tick_interval"), duration),
        timeOffset: start,
        height: model.get("height"),
    });

    const wavesurfer = WaveSurfer.create({
        container: container,
        waveColor: '#4F4A85',
        progressColor: '#383351',
        duration: duration,
        peaks: [[0]],
        height: 0,
        barGap: 1,
        barHeight: 1,
        barRadius: 1,
        barWidth: 1,
        hideScrollbar: true,
        plugins: [timeline],
    });

    // the cursor offset is the axis start, so current_time (absolute) lands
    // under the matching tick label and aligns with other synced widgets
    bindCurrentTimeSync(wavesurfer, model, { offset: () => getAxis().start });
    bindZoomSync(wavesurfer, model);
    bindScrollSync(wavesurfer, model);

    // Apply current model values once wavesurfer is ready, so jslink-pushed
    // state from other widgets that arrived before init is reflected.
    wavesurfer.on("ready", () => {
        wavesurfer.setTime(model.get("current_time") - getAxis().start);
        wavesurfer.setScrollTime(model.get("scroll_time"));
        wavesurfer.zoom(model.get("zoom"));
    });

    el.appendChild(container);

    return () => {
        wavesurfer.destroy();
        timeline.destroy();
    };
}

export default { render };
