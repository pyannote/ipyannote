import type { AnyModel } from "@anywidget/types";
import type WaveSurfer from "wavesurfer.js";

// Echo tolerance for scroll_time, in pixels of scrollLeft drift.
// Converted to seconds at runtime by dividing by `zoom` (pixels-per-second),
// so finer user scrolls are preserved at high zoom while pixel-rounding
// echoes are always swallowed.
const SCROLL_ECHO_TOLERANCE_PX = 2;

// Echo tolerance for zoom, in pixels-per-second. Far below any perceptible
// user zoom step; just absorbs floating-point drift on the round trip.
const ZOOM_ECHO_TOLERANCE = 1e-3;

/**
 * Two-way bind wavesurfer's scroll position to `model.scroll_time`,
 * suppressing the echo of programmatic `setScrollTime` calls (e.g. via
 * jslink).
 *
 * Drops scroll events whose `visibleStartTime` is within ~2 pixels of the
 * current model value. wavesurfer's `scrollLeft` is pixel-quantized, so the
 * echo of a programmatic scroll never lands exactly on the requested time;
 * without this guard, jslink-ed widgets ping-pong indefinitely.
 *
 * @param options.skipSetWhilePlaying  When true, do not call `setScrollTime`
 *                             on `change:scroll_time` while wavesurfer is
 *                             playing — leaves the auto-follow scroll
 *                             behavior in charge during playback.
 */
export function bindScrollSync<T extends { zoom: number; scroll_time: number }>(
    wavesurfer: WaveSurfer,
    model: AnyModel<T>,
    options: { skipSetWhilePlaying?: boolean } = {},
) {
    const skipSetWhilePlaying = options.skipSetWhilePlaying ?? false;

    wavesurfer.on("scroll", (visibleStartTime: number) => {
        const tolerance = SCROLL_ECHO_TOLERANCE_PX / Math.max(model.get("zoom"), 1);
        if (Math.abs(visibleStartTime - model.get("scroll_time")) < tolerance) {
            return;
        }
        model.set("scroll_time", visibleStartTime as T["scroll_time"]);
        model.save_changes();
    });

    model.on("change:scroll_time", () => {
        if (skipSetWhilePlaying && wavesurfer.isPlaying()) {
            return;
        }
        wavesurfer.setScrollTime(model.get("scroll_time"));
    });
}

/**
 * Two-way bind wavesurfer's zoom (`minPxPerSec`) to `model.zoom`, suppressing
 * the echo of programmatic `wavesurfer.zoom()` calls.
 *
 * `wavesurfer.zoom()` always re-emits the "zoom" event with the value just
 * applied; without an echo guard, jslink-ed widgets would loop on every
 * floating-point round trip.
 */
export function bindZoomSync<T extends { zoom: number }>(
    wavesurfer: WaveSurfer,
    model: AnyModel<T>,
) {
    wavesurfer.on("zoom", (minPxPerSec: number) => {
        if (Math.abs(minPxPerSec - model.get("zoom")) < ZOOM_ECHO_TOLERANCE) {
            return;
        }
        model.set("zoom", minPxPerSec as T["zoom"]);
        model.save_changes();
    });

    model.on("change:zoom", () => {
        wavesurfer.zoom(model.get("zoom"));
    });
}

/**
 * Two-way bind wavesurfer's playback time to `model.current_time`.
 * Ignore the player's own time updates while accepting seeks from linked views.
 *
 * @param options.offset       Added to the wavesurfer time when writing to the
 *                             model, and subtracted when writing back to
 *                             wavesurfer — the absolute time at the widget's
 *                             left edge (its axis start). Lets a widget render
 *                             a shifted segment of the timeline. May be a
 *                             number or a getter, so a widget whose axis can
 *                             change reads the current value on every event.
 */
// During playback, "timeupdate" fires on every animation frame (~60/s).
// Throttling the emitted rate to 10/s keeps syncing responsive
const CURRENT_TIME_EMIT_INTERVAL_MS = 100;

export function bindCurrentTimeSync<T extends { current_time: number }>(
    wavesurfer: WaveSurfer,
    model: AnyModel<T>,
    options: { offset?: number | (() => number) } = {},
) {
    const getOffset =
        typeof options.offset === "function"
            ? options.offset
            : () => (options.offset as number | undefined) ?? 0;
    let lastEmit = 0;
    let publishingTime = false;

    wavesurfer.on("timeupdate", (currentTime: number) => {
        // Only throttle the continuous stream while playing; a seek while
        // paused is a single discrete event and should always go through
        // immediately.
        const now = performance.now();
        if (wavesurfer.isPlaying() && now - lastEmit < CURRENT_TIME_EMIT_INTERVAL_MS) {
            return;
        }
        lastEmit = now;
        publishingTime = true;
        try {
            model.set("current_time", (currentTime + getOffset()) as T["current_time"]);
            model.save_changes();
        } finally {
            publishingTime = false;
        }
    });

    model.on("change:current_time", () => {
        if (publishingTime) return;
        const target = model.get("current_time") - getOffset();
        if (Math.abs(wavesurfer.getCurrentTime() - target) < 1e-6) return;
        wavesurfer.setTime(target);
    });
}
