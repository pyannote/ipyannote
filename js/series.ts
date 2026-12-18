import type { RenderContext } from "@anywidget/types";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover.js";
import ZoomPlugin from "wavesurfer.js/dist/plugins/zoom.js";
import WaveSurfer from "wavesurfer.js";

import "./series.css";
import { bindCurrentTimeSync, bindScrollSync, bindZoomSync } from "./sync";

interface WidgetModel {
    duration: number;
    // missing samples are encoded as `null` (rendered as a gap)
    time_series: { [name: string]: (number | null)[] };
    current_time: number;
    scroll_time: number;
    zoom: number;
	// list of possible labels, mapped to their colors
	labels: {[label: string]: string };
    // height of a plot
    height: number | undefined;
    // whether to overlay plots or not
    overlay: boolean;
    // whether to fill under the curve
    fill: boolean;
    // absolute start time of the data (in seconds)
    offset: number;
    // shared viewport mapped onto the full width: absolute time at the left
    // edge and its total span. `axis_duration === 0` means "use the data's own
    // [offset, offset + duration] extent" (standalone, fills the width).
    axis_start: number;
    axis_duration: number;
}

// Keep axis padding bounded when a short series is placed on a very long
// shared axis. One million Float32 samples is enough temporal resolution for
// the renderer while avoiding an unexpectedly huge sparse allocation.
const MAX_ALIGNED_SAMPLES = 1_000_000;

function render({model, el}: RenderContext<WidgetModel>){
    const container = document.createElement("div");
    container.classList.add("ipyannote", "ipyannote-series");
    container.tabIndex = -1;

    let ready = false;

    /**
     * Read the time series from the model as plottable peaks. Missing samples
     * (encoded as `null` by the Python side) are converted to `NaN`: unlike
     * `null`, `NaN` survives wavesurfer's peak normalization, so the custom
     * renderFunction can still detect and skip them.
     * @returns The peaks, one number array per series.
     */
    function get_peaks(): number[][] {
        const time_series = (model.get("time_series") || {}) as {
            [name: string]: (number | null)[];
        };
        return Object.values(time_series).map((values) =>
            values.map((value) => (value === null || value === undefined ? NaN : value)),
        );
    }

    let series_names: string[] = Object.keys(model.get("time_series") || {});
    let series: number[][] = get_peaks();

    /**
     * Read the time-axis geometry from the model.
     *
     * `offset`/`duration` describe where this widget's *data* sits on the
     * absolute timeline; `axis_start`/`axis_duration` describe the shared
     * *viewport* that maps onto the full canvas width. When `axis_duration` is
     * 0 (the default for a standalone widget), the axis falls back to the
     * data's own extent, so the curve fills the whole width as before.
     *
     * Keeping the axis separate from the data extent is what lets several
     * synced widgets with different offsets line up horizontally: give them a
     * common `[axis_start, axis_start + axis_duration]` and every absolute time
     * maps to the same pixel in each widget.
     */
    function get_axis(): {
        offset: number;
        duration: number;
        axis_start: number;
        axis_duration: number;
    } {
        const offset = (model.get("offset") as number) || 0;
        const duration = model.get("duration") as number;
        let axis_start = (model.get("axis_start") as number) || 0;
        let axis_duration = (model.get("axis_duration") as number) || 0;
        if (!(axis_duration > 0)) {
            axis_start = offset;
            axis_duration = duration;
        }
        return { offset, duration, axis_start, axis_duration };
    }

    /**
     * Place each series on the shared axis before handing its peaks to
     * wavesurfer.
     *
     * This is important when zooming. Wavesurfer renders a zoomed waveform as
     * multiple canvases and gives a custom renderFunction only the slice of
     * peaks belonging to the current canvas. If the original (unpadded) data
     * is passed in and positioned later by renderFunction, wavesurfer slices
     * it as though it filled the whole axis; each canvas then redraws a
     * different part at the wrong position, making the curve appear split.
     * Axis-aligned NaN padding makes wavesurfer's slicing match absolute time.
     */
    function get_render_peaks(): Array<number[] | Float32Array> {
        const { offset, duration, axis_start, axis_duration } = get_axis();

        // No alignment is needed for a standalone series (or when its data
        // already occupies the complete shared axis).
        const aligned =
            Math.abs(offset - axis_start) < Number.EPSILON &&
            Math.abs(duration - axis_duration) < Number.EPSILON;
        if (aligned) return series;

        return series.map((values) => {
            const n = values.length;
            if (n < 2 || !(duration > 0) || !(axis_duration > 0)) {
                return values;
            }

            const samples_per_second = (n - 1) / duration;
            const desired_samples = Math.ceil(axis_duration * samples_per_second) + 1;
            const num_samples = Math.max(
                n,
                Math.min(desired_samples, MAX_ALIGNED_SAMPLES),
            );
            const last_index = num_samples - 1;
            const peaks = new Float32Array(num_samples);
            peaks.fill(NaN);

            // Round the data boundaries onto the shared sample grid. Values
            // are selected by nearest-neighbour so missing samples remain
            // missing rather than being interpolated across a gap.
            const data_start = Math.max(
                0,
                Math.round(((offset - axis_start) / axis_duration) * last_index),
            );
            const data_end = Math.min(
                last_index,
                Math.round(
                    ((offset + duration - axis_start) / axis_duration) * last_index,
                ),
            );

            for (let index = data_start; index <= data_end; index++) {
                const time = axis_start + (index / last_index) * axis_duration;
                const source_index = Math.max(
                    0,
                    Math.min(n - 1, Math.round(((time - offset) / duration) * (n - 1))),
                );
                peaks[index] = values[source_index];
            }

            return peaks;
        });
    }

    const hover_plugin = HoverPlugin.create({
        formatTimeCallback: (seconds: number) =>
            (seconds + get_axis().axis_start).toFixed(3),
        lineColor: "#059669",
        lineWidth: 2,
        labelBackground: "#555",
        labelColor: "#fff",
        labelSize: "11px",
    });

    const zoom_plugin = ZoomPlugin.create({
        exponentialZooming: true,
        maxZoom: 1000,
    });

    const height = model.get("height") as number | undefined;

    /**
     * Get the color associated with a specific series.
     * @param series_name The name of the series.
     * @returns The color associated with the series.
     */
    function get_series_color(series_name: string): string {
        let labels = model.get("labels");

        return labels[series_name] || "#000";
    }

    /**
     * Whether a sample is missing, i.e. `null`/`undefined` (the encoding used
     * by the Python side) or `NaN`.
     * @param value The sample value.
     * @returns True if the sample is missing.
     */
    function is_missing(value: number | null | undefined): boolean {
        return value === null || value === undefined || Number.isNaN(value);
    }

    /**
     * Get the split channels style.
     * @returns An array of objects containing the progress color,
     * wave color, overlay, and render function for each channel.
     */
    function get_split_channels(): Array<{progressColor: string; waveColor: string; overlay: boolean, renderFunction: (peaks: Array<Float32Array | number[]>, ctx: CanvasRenderingContext2D) => void}> {
        const split_channels = series_names.map((series_name: string) => {
            const color = get_series_color(series_name);
            return {
                progressColor: color,
                waveColor: color,
                overlay: model.get("overlay") as boolean,
                renderFunction: (peaks: Array<Float32Array | number[]>, ctx: CanvasRenderingContext2D) => {
                    const { width, height } = ctx.canvas;
                    ctx.clearRect(0, 0, width, height);

                    const p = peaks[0];
                    const n = p.length;
                    if (n === 0) return;

                    // Peaks are aligned to the shared axis before loading.
                    // `p` may be just one wavesurfer canvas tile when zoomed,
                    // so map that local slice across this canvas only.
                    const x_at = (j: number) =>
                        n > 1 ? (j / (n - 1)) * width : 0;

                    // Draw the curve one contiguous (non-missing) segment at a
                    // time, so that missing samples leave a gap in the line.
                    // The shaded band behind missing spans is drawn separately
                    // by `update_missing_overlay` as a DOM layer, so it keeps
                    // its grey color and is not recolored by wavesurfer's
                    // playback-progress overlay once the cursor passes it.
                    const fill = model.get("fill") as boolean;
                    for (let j = 0; j < n; ) {
                        if (is_missing(p[j])) { j++; continue; }
                        const start = j;
                        while (j < n && !is_missing(p[j])) j++;
                        const end = j; // exclusive

                        ctx.strokeStyle = color;
                        ctx.beginPath();
                        for (let k = start; k < end; k++) {
                            const x = x_at(k);
                            const y = (1 - (p[k] as number)) * height;
                            if (k === start) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.stroke();

                        if (fill) {
                            ctx.lineTo(x_at(end - 1), height);
                            ctx.lineTo(x_at(start), height);
                            ctx.closePath();
                            ctx.globalAlpha = 0.2;
                            ctx.fillStyle = color;
                            ctx.fill();
                            ctx.globalAlpha = 1.0;
                        }
                    }
                },
            };
        });
        return split_channels;
    }

    // DOM overlay that shades the time spans where data is missing. It is kept
    // separate from the wavesurfer canvas on purpose: wavesurfer recolors the
    // canvas to show playback progress, which would otherwise turn the grey
    // missing-data bands into the progress color once the cursor passes them.
    let missing_overlay: HTMLDivElement | null = null;

    /**
     * (Re)build the missing-data overlay: one shaded band per missing span,
     * positioned (in %) over the wavesurfer wrapper so that it scrolls and
     * zooms together with the waveform.
     */
    function update_missing_overlay(){
        const wrapper = wavesurfer.getWrapper();

        if (!missing_overlay) {
            missing_overlay = document.createElement("div");
            missing_overlay.className = "series-missing-overlay";
            // Styles are set inline rather than via the widget stylesheet:
            // this element lives inside wavesurfer's shadow DOM, which external
            // CSS cannot reach (otherwise the bands render unstyled, i.e.
            // transparent, and look like blank white gaps).
            missing_overlay.style.position = "absolute";
            missing_overlay.style.inset = "0";
            missing_overlay.style.overflow = "hidden";
            missing_overlay.style.pointerEvents = "none";
        }
        // keep it as the first child so the bands sit behind the curves
        if (missing_overlay.parentElement !== wrapper) {
            wrapper.prepend(missing_overlay);
        }
        missing_overlay.replaceChildren();
        const overlay_el = missing_overlay;

        const overlay = model.get("overlay") as boolean;
        const num_rows = series.length;
        if (num_rows === 0) return;

        // map a fraction of the data span to a fraction of the shared axis, so
        // the bands sit at the same place as the curve. Reduces to identity
        // when the axis matches the data extent (standalone widget).
        const { offset, duration, axis_start, axis_duration } = get_axis();
        const data_frac_to_axis_frac = (f: number) =>
            (offset + f * duration - axis_start) / axis_duration;

        series.forEach((values, row) => {
            const n = values.length;
            if (n < 2) return;

            // vertical extent of the row this series is drawn in: a single
            // full-height row when overlaid, one row per series when stacked
            const top = overlay ? 0 : (row / num_rows) * 100;
            const row_height = overlay ? 100 : 100 / num_rows;

            for (let j = 0; j < n; ) {
                if (!is_missing(values[j])) { j++; continue; }
                const start = j;
                while (j < n && is_missing(values[j])) j++;
                const end = j - 1; // inclusive

                // extend the band halfway towards the surrounding samples,
                // mirroring how the curve segments are spaced, then place it on
                // the shared axis
                const left_data = start === 0 ? 0 : (start - 0.5) / (n - 1);
                const right_data = end === n - 1 ? 1 : (end + 0.5) / (n - 1);
                const left = data_frac_to_axis_frac(left_data);
                const right = data_frac_to_axis_frac(right_data);

                const band = document.createElement("div");
                band.className = "series-missing-band";
                band.style.position = "absolute";
                band.style.backgroundColor = "rgba(128, 128, 128, 0.15)";
                band.style.left = `${left * 100}%`;
                band.style.width = `${(right - left) * 100}%`;
                band.style.top = `${top}%`;
                band.style.height = `${row_height}%`;
                overlay_el.appendChild(band);
            }
        });
    }

    /**
     * Load the peaks for the current time series.
     */
    function load_peaks(){
        if(!ready){
            setTimeout(load_peaks, 100);
            return;
        }

        const { axis_duration } = get_axis();

        series_names = Object.keys(model.get("time_series") || {});
        series = get_peaks();

        const split_channels = get_split_channels();

        // Load with the *axis* duration (not the data duration) so wavesurfer's
        // cursor, zoom and scroll operate over the shared viewport. The peaks
        // are padded onto that axis before loading, and missing samples remain
        // `NaN` for the custom renderFunction to skip.
        wavesurfer.load("", get_render_peaks(), axis_duration);

        // update peaks colors
        wavesurfer.setOptions({
            splitChannels: split_channels
        });

        // refresh the grey bands marking missing data
        update_missing_overlay();
    }

    let wavesurfer = WaveSurfer.create({
        container: container,
        minPxPerSec: model.get("zoom"),
        cursorColor: "#000000",
        barGap: 1,
        barHeight: 1,
        barRadius: 1,
        barWidth: 1,
        height: height,
        peaks: get_render_peaks(),
        duration: get_axis().axis_duration,
        plugins: [hover_plugin, zoom_plugin],
        splitChannels: get_split_channels(),
        hideScrollbar: true,
    });

    // Require Ctrl to be held for wheel zoom. Without Ctrl, stop the wheel
    // event from reaching the ZoomPlugin listener on the container so the
    // browser handles the wheel normally (e.g. page scroll).
    wavesurfer.getWrapper().addEventListener("wheel", (e: WheelEvent) => {
        if (!e.ctrlKey) {
            e.stopPropagation();
        }
    });

    // Double-click anywhere on the widget to toggle between the stacked and
    // overlaid views. Writing `overlay` triggers the `change:overlay` listener
    // below, which reloads the peaks and re-renders.
    container.addEventListener("dblclick", () => {
        model.set("overlay", !model.get("overlay"));
        model.save_changes();
    });

    wavesurfer.on("init", () => {
        ready = false;
    });

    wavesurfer.on("ready", () => {
        ready = true;
    });

    // the cursor offset is the axis start, read live so it tracks axis changes
    bindCurrentTimeSync(wavesurfer, model, { offset: () => get_axis().axis_start });
    bindZoomSync(wavesurfer, model);
    bindScrollSync(wavesurfer, model);

    model.on("change:duration", load_peaks);
    model.on("change:offset", load_peaks);
    model.on("change:fill", load_peaks);

    model.on("change:time_series", load_peaks);

    // reload when the shared axis changes so wavesurfer's duration and the
    // curve placement follow the new viewport
    model.on("change:axis_start", load_peaks);
    model.on("change:axis_duration", load_peaks);

    model.on("change:height", () => {
        const height = model.get("height") as number | undefined;
        wavesurfer.setOptions({height: height});
    });

    model.on("change:overlay", load_peaks);

    model.on("change:labels", load_peaks);

    el.appendChild(container);

    load_peaks();
}

export default { render };
