import type { RenderContext } from "@anywidget/types";
import "./waveform.css";
import { renderShortcut } from "./shortcut";
import RegionsPlugin from "wavesurfer.js/dist/plugins/regions.js";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover.js";
import type { Region, RegionParams } from "wavesurfer.js/dist/plugins/regions.d.ts";
import ZoomPlugin from "wavesurfer.js/dist/plugins/zoom.js";
import WaveSurfer from "wavesurfer.js"
import { bindCurrentTimeSync, bindScrollSync, bindZoomSync } from "./sync";

interface Segment {
	// start and end time in seconds
	start: number;
	end: number;
	// unique id of the segment
	id: string;
	// label of the segment
	label: string;
	// whether segment is active
	active: boolean;
	// overlap track number
	track: number;
}

interface 	UpdateRegionOptions {
	change_label?: string;
	toggle_active?: boolean;
}

interface Marker {
	// time position in seconds
	time: number;
	// display label
	label: string;
	// unique id of the marker
	id: string;
	// hex color of the marker line
	color: string;
}

const MARKER_REGION_PREFIX = "marker:";

interface WidgetModel {

	// audio as base64 string
	audio_as_base64: string;

	// list of possible labels, mapped to their colors
	labels: {[label: string]: [color:string] };

	active_label: string | null;
	active_segment_id: string | null;

	// player status
	current_time: number;
	playing: boolean;

	// viewport status
	zoom: number;
	scroll_time: number;

	// whether to play a short beep sound when going through annotations' boundaries
	beep: boolean;

	// gap visualization threshold (in milliseconds)
	gap_threshold_ms: number;

	// list of regions
	segments: Segment[];

	// list of time markers
	markers: Marker[];

	// playback rate
	playback_rate: number;
}

const MAX_ZOOM = 1000;

function render({ model, el }: RenderContext<WidgetModel>) {

	const container = document.createElement("div");

	let ready = false;

	const audio_context = new AudioContext();

	let selection: Region | null = null;
	let loopActive = false;

	// Cache for segment lookups (O(1) instead of O(n))
	let segments_cache: Map<string, Segment> = new Map();

	// Distance visualization state
	let showSegmentDistances = false;

	// Region clicks stop bubbling. Capture them so keyboard and gamepad
	// shortcuts also work after selecting a speaker or clicking a marker.
	container.addEventListener("click", () => {
		el.focus({ preventScroll: true });
	}, { capture: true });

	// Visual feedback: show focus state to help users understand when keyboard shortcuts work
	el.addEventListener("focus", (event) => {
		el.classList.add("focused");
	});

	el.addEventListener("blur", (event) => {
		el.classList.remove("focused");
	});

	function play_beep(event: "region-in" | "region-out") {
		const now = audio_context.currentTime;
		const duration = 0.02; // second
		const gain = audio_context.createGain();
		gain.connect(audio_context.destination);
		gain.gain.setValueAtTime(1, now);
		gain.gain.linearRampToValueAtTime(0, now + duration);

		const osc = audio_context.createOscillator();
		osc.type = event === "region-in" ? "sine" : "square";
		osc.frequency.setValueAtTime(event === "region-in" ? 1000 : 500, now);
		osc.connect(gain);

		osc.start(now);
		osc.stop(now + duration);
		osc.onended = () => {
			osc.disconnect();
			gain.disconnect();
		};
	}

	const hover_plugin = HoverPlugin.create({
		// cast seconds to a string with 10e-3 precision
		formatTimeCallback: (seconds: number) => seconds.toFixed(3),
		lineColor: "#059669",
		lineWidth: 2,
		labelBackground: "#555",
		labelColor: "#fff",
		labelSize: "11px",
	});

	const regions_plugin = RegionsPlugin.create();

	const zoom_plugin = ZoomPlugin.create({
		exponentialZooming: true,
		maxZoom: MAX_ZOOM,
	});

    const wavesurfer = WaveSurfer.create({
		container: container,
		minPxPerSec: model.get("zoom"),
		waveColor: '#4F4A85',
		progressColor: '#383351',
		barGap: 1,
		barHeight: 1,
		barRadius: 1,
		barWidth: 1,
		hideScrollbar: true,
		plugins: [hover_plugin, regions_plugin, zoom_plugin],
    });

	// A click seeks the media and WaveSurfer auto-scrolls every playhead update,
	// including transient updates emitted while the media element is seeking.
	// When the old playhead is outside a manually-panned viewport, one of those
	// updates can pull the viewport back to the old position (often time zero).
	// Suspend auto-scroll only for the clicked waveform's seek transaction and
	// restore the exact viewport once seeking settles. Other synced waveforms
	// keep auto-scroll enabled and continue following linked current_time updates.
	let pointer_seek_scroll: number | null = null;
	let pointer_seek_auto_scroll = true;
	let pointer_seek_timeout: number | null = null;

	function finish_pointer_seek() {
		if (pointer_seek_scroll === null) return;

		const scroll = pointer_seek_scroll;
		const auto_scroll = pointer_seek_auto_scroll;
		pointer_seek_scroll = null;
		if (pointer_seek_timeout !== null) {
			clearTimeout(pointer_seek_timeout);
			pointer_seek_timeout = null;
		}

		wavesurfer.setScroll(scroll);
		wavesurfer.options.autoScroll = auto_scroll;
	}

	function start_pointer_seek() {
		if (pointer_seek_scroll === null) {
			pointer_seek_scroll = wavesurfer.getScroll();
			pointer_seek_auto_scroll = wavesurfer.options.autoScroll;
		}
		wavesurfer.options.autoScroll = false;

		// `seeked` normally finishes the transaction. Keep a fallback for clicks
		// that do not change currentTime and therefore emit no media seek events.
		if (pointer_seek_timeout !== null) clearTimeout(pointer_seek_timeout);
		pointer_seek_timeout = window.setTimeout(() => {
			if (!media_element.seeking) finish_pointer_seek();
		}, 250);
	}

	const wavesurfer_wrapper = wavesurfer.getWrapper();
	const media_element = wavesurfer.getMediaElement();
	wavesurfer_wrapper.addEventListener("click", start_pointer_seek, { capture: true });
	media_element.addEventListener("seeked", finish_pointer_seek);

	// 1. Create canvas with a massive z-index to guarantee it sits above all WaveSurfer elements
	const distanceCanvas = document.createElement("canvas");
	distanceCanvas.style.position = "absolute";
	distanceCanvas.style.top = "0";
	distanceCanvas.style.left = "0";
	distanceCanvas.style.cursor = "default";
	distanceCanvas.style.pointerEvents = "none";
	distanceCanvas.style.zIndex = "9999"; // CRITICAL: Ensures lines aren't hidden behind speaker blocks
	distanceCanvas.style.display = "block";
	
	// 2. Use a ResizeObserver to handle Jupyter's dynamic layout rendering
	const resizeObserver = new ResizeObserver((entries) => {
		for (let entry of entries) {
			const rect = entry.contentRect;
			
			// Don't draw if Jupyter hasn't allocated space yet
			if (rect.width === 0 || rect.height === 0) continue;

			distanceCanvas.width = rect.width * window.devicePixelRatio;
			distanceCanvas.height = rect.height * window.devicePixelRatio;
			
			const ctx = distanceCanvas.getContext("2d");
			if (ctx) {
				ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
			}
			
			distanceCanvas.style.width = `${rect.width}px`;
			distanceCanvas.style.height = `${rect.height}px`;

			// Force a redraw whenever the container size settles
			drawSegmentDistances();
		}
	});

	// Append canvas and start observing
	wavesurfer.on("init", () => {
		if (!distanceCanvas.parentElement) {
			container.style.position = "relative";
			container.appendChild(distanceCanvas);

			// Start watching the container for layout changes
			resizeObserver.observe(container);
		}
	});

	// Action HUD — briefly displays the label of the last keyboard or gamepad
	// shortcut that was handled. Helpful for debugging keymap conflicts and for
	// recording demo videos.
	const action_hud = document.createElement("div");
	action_hud.classList.add("ipyannote-action-hud");
	container.appendChild(action_hud);
	let action_hud_timer: number | null = null;
	let hud_enabled = true;
	function flash_hud(device: "Keyboard" | "Gamepad", action: string, inputs: string[]) {
		renderShortcut(action_hud, device, action, inputs);
		action_hud.classList.add("visible");
		if (action_hud_timer !== null) clearTimeout(action_hud_timer);
		action_hud_timer = window.setTimeout(() => {
			action_hud.classList.remove("visible");
			action_hud_timer = null;
		}, 1200);
	}
	function show_keyboard(key: string, action: string, shift = false) {
		if (hud_enabled) flash_hud("Keyboard", action, shift ? [key, "+", "Shift"] : [key]);
	}
	function show_gamepad(action: string, ...inputs: string[]) {
		if (hud_enabled) flash_hud("Gamepad", action, inputs);
	}

	const stick_inputs = {
		"Scrub": ["Left stick", "↔"],
		"Scrub fast": ["Left stick", "↔", "+", "A"],
		"Edit selection start": ["Left stick", "↔"],
		"Edit region start": ["Left stick", "↔"],
		"Edit selection end": ["Right stick", "↔"],
		"Edit region end": ["Right stick", "↔"],
		"Zoom in": ["Right stick", "↑"],
		"Zoom out": ["Right stick", "↓"],
	};
	type StickAction = keyof typeof stick_inputs;
	let last_stick_label: StickAction | null = null;
	function show_stick_action(label: StickAction | null) {
		// Flash once per action, even while the stick is held.
		if (label === last_stick_label) return;
		last_stick_label = label;
		if (label !== null) show_gamepad(label, ...stick_inputs[label]);
	}

	function updateCanvasSize() {
		// WaveSurfer 7 uses Shadow DOM, so querySelectorAll won't find the internal canvas.
		// Instead, use the main container's bounding box which wraps the entire waveform.
		const rect = container.getBoundingClientRect();
		
		if (rect.width === 0 || rect.height === 0) return;

		distanceCanvas.width = rect.width * window.devicePixelRatio;
		distanceCanvas.height = rect.height * window.devicePixelRatio;
		
		// Scale context for HiDPI displays
		const ctx = distanceCanvas.getContext("2d");
		if (ctx) {
			ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
		}
		
		// Adjust display size (CSS) to match logical size
		distanceCanvas.style.width = `${rect.width}px`;
		distanceCanvas.style.height = `${rect.height}px`;
	}

	function drawSegmentDistances() {
		if (!showSegmentDistances || !ready) {
			const ctx = distanceCanvas.getContext("2d");
			if (ctx) ctx.clearRect(0, 0, distanceCanvas.width, distanceCanvas.height);
			return;
		}

		const ctx = distanceCanvas.getContext("2d");
		if (!ctx) return;

		// Clear canvas
		ctx.clearRect(0, 0, distanceCanvas.width, distanceCanvas.height);

		const segments: Segment[] = model.get("segments");
		if (segments.length < 2) return;

		// Get regions to find their positions
		const regions = regions_plugin.getRegions() as Region[];
		if (regions.length === 0) return;

		// 1. Group segments by speaker (label) to handle interleaved turns properly
		const segmentsByLabel = new Map<string, Segment[]>();
		for (const seg of segments) {
			let speakerSegments = segmentsByLabel.get(seg.label);
			if (!speakerSegments) {
				speakerSegments = [];
				segmentsByLabel.set(seg.label, speakerSegments);
			}
			speakerSegments.push(seg);
		}

		// 2. Draw connecting lines per speaker
		for (const speakerSegmentsForLabel of segmentsByLabel.values()) {
			// Sort this specific speaker's segments chronologically
			const speakerSegments = speakerSegmentsForLabel.sort((a, b) => {
				if (a.start !== b.start) return a.start - b.start;
				return a.end - b.end;
			});

			for (let i = 0; i < speakerSegments.length - 1; i++) {
				const currentSegment = speakerSegments[i];
				const nextSegment = speakerSegments[i + 1];

				// Calculate distance in milliseconds
				const distanceSeconds = nextSegment.start - currentSegment.end;
				const distanceMs = distanceSeconds * 1000;

				// Get threshold from model
				const threshold = model.get("gap_threshold_ms");

				// Skip drawing completely if distance exceeds threshold
				if (distanceMs >= threshold) continue;

				// Only red lines will be drawn
				const color = "#FF0000";

				// Find the region elements
				const currentRegion = regions.find((r: Region) => r.id.replace(" active", "") === currentSegment.id);
				const nextRegion = regions.find((r: Region) => r.id.replace(" active", "") === nextSegment.id);

				if (!currentRegion?.element || !nextRegion?.element) continue;

				// Get positions relative to the distance canvas
				const containerRect = container.getBoundingClientRect();
				const currentRegionRect = currentRegion.element.getBoundingClientRect();
				const nextRegionRect = nextRegion.element.getBoundingClientRect();

				// Calculate pixel positions relative to canvas
				const x1 = currentRegionRect.right - containerRect.left;
				const x2 = nextRegionRect.left - containerRect.left;
				const y1 = currentRegionRect.top - containerRect.top + currentRegionRect.height / 2;
				const y2 = nextRegionRect.top - containerRect.top + nextRegionRect.height / 2;

				// Optimization: Skip drawing if both points are completely outside the visible canvas
				if (Math.max(x1, x2) < 0 || Math.min(x1, x2) > distanceCanvas.offsetWidth) continue;

				// Draw line
				ctx.strokeStyle = color;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.moveTo(x1, y1);
				ctx.lineTo(x2, y2);
				ctx.stroke();

				// Draw small circles at connection points
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.arc(x1, y1, 3, 0, 2 * Math.PI);
				ctx.fill();
				ctx.beginPath();
				ctx.arc(x2, y2, 3, 0, 2 * Math.PI);
				ctx.fill();
			}
		}
	}

	// Require Ctrl to be held for wheel zoom. Without Ctrl, stop the wheel
	// event from reaching the ZoomPlugin listener on the container so the
	// browser handles the wheel normally (e.g. page scroll).
	wavesurfer.getWrapper().addEventListener("wheel", (e: WheelEvent) => {
		if (!e.ctrlKey) {
			e.stopPropagation();
		}
	});

	function compute_tracks(segments: Segment[]): {[id: string]: number} {

		// list of region boundaries sorted by time.
		// end times before start times to make sure we do not overuse tracks.
		const boundaries = [
			...segments.map((r) => {return {time: r.end, start: false, id: r.id.replace(" active", "")}}),
			...segments.map((r) => {return {time: r.start, start: true, id: r.id.replace(" active", "")}}),
		];
		boundaries.sort((a, b) => a.time - b.time || (a.start ? 1 : 0) - (b.start ? 1 : 0));

		// assign first available track to each region
		const tracks: {[id: string]: number} = {};

		// set of currently active (i.e. unavailable) tracks
        const active_tracks = new Set();

		for (let {start, id} of boundaries) {
            if (start) {
                let track: number = 0;
				while (active_tracks.has(track)) {
					track++;
				};
                tracks[id] = track
                active_tracks.add(track)
            } else {
                active_tracks.delete(tracks[id])
            }
        };
        return tracks;
	};


	// height of each region in percentage
	const REGION_HEIGHT = 60;
	// top and bottom margin in percentage
	const REGION_MARGIN = 10;

	// when true, the current `change:segments` event was triggered by an
	// in-place boundary update (region drag or gamepad stick) — the region's
	// visual start/end are already correct, so we skip the full re-render
	// and refresh the track positions and gap overlay in place.
	let skip_full_render = false;

	function reposition_regions() {
		const segments: Segment[] = model.get("segments");
		const tracks = compute_tracks(segments);
		for (const segment of segments) {
			segment.track = tracks[segment.id];
		}
		const num_tracks = Math.max(0, ...segments.map((r) => r.track)) + 1;
		const vertical_shift = num_tracks > 1
			? (100 - 2 * REGION_MARGIN - REGION_HEIGHT) / (num_tracks - 1)
			: 0;

		for (const region of regions_plugin.getRegions()) {
			if (region.id === "selection") continue;
			const id = region.id.replace(" active", "");
			const track = tracks[id];
			if (track === undefined) continue;
			const top = num_tracks === 1
				? (100 - REGION_HEIGHT) / 2
				: REGION_MARGIN + track * vertical_shift;
			region.element.style.top = `${top}%`;
		}
	}

	// update regions when they change on Python side
	function render_regions() {

		// wait until ready is true
		if (!ready) {
			setTimeout(render_regions, 100);
			return;
		}

		if (skip_full_render) {
			reposition_regions();
			update_segments_cache();
			if (showSegmentDistances) drawSegmentDistances();
			return;
		}

		// clear all regions
		regions_plugin.clearRegions();

		// label to color mapping
		const labels = model.get("labels");

		// add all segments to regions
		const segments = model.get("segments");

		// update overlap tracks
		const tracks = compute_tracks(segments);
		for (const segment of segments) {
			segment.track = tracks[segment.id];
		};
		const num_tracks: number = Math.max(0, ...segments.map((r) => r.track)) + 1;
		const vertical_shift : number = num_tracks > 1
			? (100 - 2 * REGION_MARGIN - REGION_HEIGHT) / (num_tracks - 1)
			: 0;

		segments.forEach((segment: Segment) => {

			const label: string = segment.label;

			const region_params: RegionParams = {
				start: segment.start,
				end: segment.end,
				// allows to style the active region with div::part(active) CSS selector
				// https://github.com/katspaugh/wavesurfer.js/pull/3749#issuecomment-2303536264
				id: segment.id + (segment.active ? " active" : ""),
				drag: true,
				resize: true,};
			const region = regions_plugin.addRegion(region_params);
			region.element.style.backgroundColor = labels[label];

			let top: number;
			if (num_tracks === 1) {
				// center vertically when there is only one track
				top = (100 - REGION_HEIGHT) / 2;
			} else {
				// shift vertically according to overlap track number
				top = REGION_MARGIN + segment.track * vertical_shift;
			}
			region.element.style.top = `${top}%`;
			region.element.style.height = `${REGION_HEIGHT}%`;
		});

		// Update cache for fast segment lookups
		update_segments_cache();

		// markers share the regions plugin, so re-render them after clearRegions()
		render_markers();

		// Update canvas and draw segment distances
		updateCanvasSize();
		setTimeout(() => drawSegmentDistances(), 10);

		model.save_changes();
	};

	function render_markers() {
		if (!ready) {
			setTimeout(render_markers, 100);
			return;
		}

		// remove only existing marker regions (leave segments/selection alone)
		regions_plugin.getRegions()
			.filter((region: Region) => region.id.startsWith(MARKER_REGION_PREFIX))
			.forEach((region: Region) => region.remove());

		const markers: Marker[] = model.get("markers") || [];
		markers.forEach((marker: Marker) => {
			const region = regions_plugin.addRegion({
				start: marker.time,
				end: marker.time,
				id: `${MARKER_REGION_PREFIX}${marker.id}`,
				drag: false,
				resize: false,
				color: marker.color,
				content: marker.label || undefined,
			});
			// WaveSurfer renders the label inside its shadow root.
			if (region.content) {
				region.content.part.add("ipyannote-marker-label");
				region.content.title = marker.label;
				if (marker.time > wavesurfer.getDuration() / 2) {
					region.content.style.transform = "translateX(-100%)";
				}
			}
		});
	}

	model.on("change:segments", render_regions);
	model.on("change:labels", render_regions);
	model.on("change:markers", render_markers);

	// Redraw distance visualization when thresholds change
	model.on("change:gap_threshold_ms", () => drawSegmentDistances());

	function on_change_audio() {
		
		// https://stackoverflow.com/questions/27980612/converting-base64-to-blob-in-javascript
		// https://ionic.io/blog/converting-a-base64-string-to-a-blob-in-javascript
		
		const b64 = model.get('audio_as_base64')
		const byteString = atob(b64.split(',')[1]);
		const ab = new ArrayBuffer(byteString.length);
		const ia = new Uint8Array(ab);
	
		for (let i = 0; i < byteString.length; i++) {
		  ia[i] = byteString.charCodeAt(i);
		}
		const blob = new Blob([ab], { type: 'audio/x-wav' });
		wavesurfer.loadBlob(blob);
	}

	function set_playback_rate() {
		const playback_rate = model.get("playback_rate");
		wavesurfer.setPlaybackRate(playback_rate);
	};
	
	// load audio blob once wavesurfer is ready
	wavesurfer.on("init", () => {
		ready = false;
		on_change_audio();
		regions_plugin.enableDragSelection({
			color: "#05966930",
			id: "selection",
		})
	});

	wavesurfer.on("ready", () => {
		ready = true;
		set_playback_rate();
		updateCanvasSize();
		drawSegmentDistances();
	});

	wavesurfer.on("decode", () => {
		// wavesurfer.zoom(30);
		// regions_plugin.enableDragSelection({
		// 	color: 'rgba(255, 0, 0, 0.1)',
		// })
	});

	wavesurfer.on("play", () => {
		model.set("playing", true);
		model.save_changes();
	});

	// When set, the next play() call ignores the selection-based loop and
	// plays straight through. Used by the gamepad L3 binding to force a
	// non-looping playback even if a selection is active.
	let force_no_loop = false;

	function play() {
		// Selection looping only kicks in when explicitly armed (via the
		// loop hot-key, the B button, or right after creating a selection).
		// Otherwise this is a plain linear resume — so pausing then playing
		// reliably stops the loop.
		if (selection && loopActive && !force_no_loop) {
			const current = wavesurfer.getCurrentTime();
			if (current >= selection.start && current < selection.end) {
				wavesurfer.play(); // resume from current position
			} else {
				wavesurfer.setTime(selection.start);
				selection.play();
			}
			return;
		}
		wavesurfer.play();
	}

	function pause() {
		wavesurfer.pause();
		// Disarm both loop mechanisms so a subsequent play() resumes
		// linearly — the user can re-arm via B / L if they want to loop.
		loopActive = false;
		loop_region = null;
		// Reset scrub tracking so a stick that is currently engaged (or
		// drifting) doesn't immediately auto-resume playback.
		scrub_active = false;
		scrub_was_playing = false;
	}

	model.on("change:playing", () => {
		const playing = model.get("playing");
		playing ? play() : pause();
	});

	model.on("change:playback_rate", () => {
		set_playback_rate();
	});

	wavesurfer.on("pause", () => {
		model.set("playing", false);
		model.save_changes();
	});

	bindCurrentTimeSync(wavesurfer, model);
	bindZoomSync(wavesurfer, model);
	bindScrollSync(wavesurfer, model, { skipSetWhilePlaying: true });

	// Redraw distance visualization on zoom and scroll
	wavesurfer.on("zoom", () => { updateCanvasSize(); drawSegmentDistances(); });
	wavesurfer.on("scroll", () => { updateCanvasSize(); drawSegmentDistances(); });

	wavesurfer.on("dblclick", (relativeX: number, relativeY: number) => {
		add_segment();
	});

	// load audio blob when it changes on Python side
	model.on("change:audio_as_base64", () => {
		ready = false;
		on_change_audio();
	});

	function update_segments_cache() {
		// Rebuild cache for O(1) segment lookups
		const segments: Segment[] = model.get("segments");
		segments_cache.clear();
		segments.forEach((segment: Segment) => {
			segments_cache.set(segment.id, segment);
		});
	}

	function find_segment_by_id(region_id: string): Segment | null {
		// Use cache for O(1) lookup instead of O(n) linear search
		return segments_cache.get(region_id) || null;
	};

	// A label picked in Labels is an editing tool. A label picked up from a
	// selected region should never overwrite the next region we click.
	let labelFromSelection = false;
	model.on("change:active_label", () => { labelFromSelection = false; });
	function followSelection(label: string | null) {
		model.set("active_label", label);
		labelFromSelection = label !== null;
	}

	function update_region(region: Region, options: UpdateRegionOptions = {}) {

		// find segment and return if not found
		const segment = find_segment_by_id(region.id.replace(" active", ""));
		if (segment == null) {
			return;
		}


		let new_active = undefined;
		let new_label = undefined;

		// parse `change_label` option
		if (options.change_label !== undefined) {
			new_label = options.change_label;
			new_active = true;
		};

		// parse `toggle_active` option
		if (options.toggle_active) {
			new_active = segment.active ? false : true;
			followSelection(new_active ? segment.label : null);
		};
		if (new_active !== undefined) {
			model.set("active_segment_id", new_active ? segment.id : null);
		}

		const segments: Segment[] = [];
		const _segments: Segment[] = [... model.get("segments")];

		for (const _segment of _segments) {

			let segment = {... _segment};

			if (_segment.id == region.id.replace(" active", ""))
			{
				if (new_label !== undefined) {
					segment.label = new_label;
				};

				if (new_active !== undefined) {
					segment.active = new_active;
				};

				segment.start = region.start;
				segment.end = region.end;

			} else {
				if (new_active === true) {
					segment.active = false;
				}
			}
			segments.push(segment);
		};

		// sort segments by start time (or end time in case of ties)
		const sorted_segments = segments.sort((a: Segment, b: Segment) => {
			if (a.start != b.start) {
				return a.start - b.start;
			} else {
				return a.end - b.end;
			}
		});

		// When only start/end changed, the region is already visually correct
		// (wavesurfer updated its DOM in-place). Skip the full re-render.
		const boundary_only = new_active === undefined && new_label === undefined;
		if (boundary_only) skip_full_render = true;
		try {
			model.set("segments", sorted_segments);
			model.save_changes();
		} finally {
			skip_full_render = false;
		}
	};

	regions_plugin.on("region-created", (region: Region) => {
		if (region.id !== "selection") return;

		// keep track of selection region
		if (selection) selection.remove();
		selection = region;
		wavesurfer.pause();
		loopActive = false;
	});

	regions_plugin.on("region-updated", (region: Region) => {
		update_region(region, {});
	});

	regions_plugin.on("region-removed", (region: Region) => {
		if (region.id === "selection") {
			selection = null;
			wavesurfer.pause();
			loopActive = false;
		}
		if (loop_region && region.id === loop_region.id) {
			loop_region = null;
		}
	});

	regions_plugin.on("region-clicked", (region: Region, e: MouseEvent) => {
		e.stopPropagation();
		if (region.id.startsWith(MARKER_REGION_PREFIX)) {
			wavesurfer.setTime(region.start);
			return;
		}

		const active_label = model.get("active_label");
		if (active_label === null || labelFromSelection) {
			update_region(region, {toggle_active: true});
		} else {
			update_region(region, {change_label: active_label});
		}

		wavesurfer.setTime(region.start);
	});

	regions_plugin.on("region-in", (region: Region) => {
		// do not play beep for markers, selection region,
		// or when entering any region without actually crossing its start boundary (e.g. when looping)
		if (region.id.startsWith(MARKER_REGION_PREFIX)) return;
		if (model.get("beep") && region.id !== "selection" && region.start <= wavesurfer.getCurrentTime()) {
			play_beep("region-in");
		}
	});

	regions_plugin.on("region-out", (region: Region) => {
		// do not play beep for markers, selection region,
		// or when leaving any region without actually crossing its end boundary (e.g. when looping)
		if (region.id.startsWith(MARKER_REGION_PREFIX)) return;
		if (model.get("beep") && region.id !== "selection" && region.end <= wavesurfer.getCurrentTime()) {
			play_beep("region-out");
		}

		if (selection && region.id === selection.id && loopActive && model.get("playing")) {
			wavesurfer.setTime(selection.start);
			selection.play();
		}

		if (loop_region && region.id === loop_region.id && model.get("playing")) {
			wavesurfer.setTime(loop_region.start);
			loop_region.play();
		}
	});

	function select_next_label(direction: 1 | -1): string | undefined {
		const labels: {[label: string]: [color:string] } = model.get("labels");
		if (Object.keys(labels).length === 0) return;

		const active_label = model.get("active_label");
		let idx = Object.keys(labels).indexOf(active_label ?? "");
		if (idx === -1) idx = 0;
		else idx = (idx + direction + Object.keys(labels).length) % Object.keys(labels).length;
		
		const new_active_label = Object.keys(labels)[idx];

		model.set("active_label", new_active_label);
		model.save_changes();

		return new_active_label
	}

	function get_next_segment_id(direction: -1 | 1): string | undefined {
		const segments: Segment[] = model.get("segments");
		if (segments.length === 0) return undefined;

		// sort segments by chronological order (start time, then end time)
		const sorted = [...segments].sort((a, b) => a.start - b.start || a.end - b.end);
		const currentIdx = sorted.findIndex(seg => seg.active);

		let nextIdx;
		if (currentIdx === -1) {
			// No active segment: pick closest before/after current time
			const currentTime = wavesurfer.getCurrentTime();
			if (direction === -1) {
				// backward: last segment starting before current time, or last
				const before = sorted.filter(seg => seg.start < currentTime);
				nextIdx = before.length > 0 ? sorted.indexOf(before[before.length - 1]) : sorted.length - 1;
			} else {
				// forward: first segment starting after current time, or first
				const after = sorted.filter(seg => seg.start > currentTime);
				nextIdx = after.length > 0 ? sorted.indexOf(after[0]) : 0;
			}
		} else {
			nextIdx = (currentIdx + direction + sorted.length) % sorted.length;
		}
		return sorted[nextIdx].id;
	}

	function get_active_region(): Region | undefined {
		const segments: Segment[] = model.get("segments");

		const active = segments.find(seg => seg.active);
		if (!active) return undefined;

		const region = regions_plugin.getRegions().find((r: Region) => r.id.replace(" active", "") === active.id);

		return region;
	}

	function update_active_region_boundary(boundary: 'start' | 'end', direction: -1 | 1, step: number) {
		shift_active_region_boundary(boundary, direction * step);
	}

	function shift_active_region_boundary(boundary: 'start' | 'end', delta: number) {
		const segments: Segment[] = model.get("segments");

		const active = segments.find(seg => seg.active);
		if (!active) return;

		const region = regions_plugin.getRegions().find((r: Region) => r.id.replace(" active", "") === active.id);
		if (!region) return;

		if (boundary === 'start') {
			let new_start = region.start + delta;
			new_start = Math.max(0, Math.min(new_start, region.end - 0.01));
			region.setOptions({ start: new_start });
		} else {
			let new_end = region.end + delta;
			new_end = Math.max(region.start + 0.01, Math.min(new_end, wavesurfer.getDuration()));
			region.setOptions({ end: new_end });
		}

		update_region(region, {});

		// If this region is currently being looped, reposition playback so the
		// loop reflects the new bounds without waiting for the next cycle.
		if (loop_region && loop_region.id === region.id && model.get("playing")) {
			restart_loop(region, boundary);
		}
	}

	function remove_active_region(direction: -1 | 1 = -1) {
		const active_region = get_active_region();
		if (!active_region) return;

		const segment = find_segment_by_id(active_region.id.replace(" active", ""));
		if (!segment) return;

		let segments: Segment[] = model.get("segments");
		const filtered_segments = segments.filter(seg => seg.id !== segment.id);

		if (filtered_segments.length > 0) {
			const next_segment_id = get_next_segment_id(direction);
			const updated_segments = filtered_segments.map(seg => ({...seg, active: seg.id === next_segment_id}));
			model.set("segments", updated_segments);
			model.set("active_segment_id", next_segment_id);
			model.save_changes();
		} else {
			model.set("segments", []);
			model.set("active_segment_id", null);
			model.save_changes();
		}
	}

	// helper to increment Excel-style id
	function increment_excel_id(id: string): string {
		let n = 0;
		for (let i = 0; i < id.length; i++) {
			n = n * 26 + (id.charCodeAt(i) - 65 + 1);
		}
		n += 1;
		let newId = "";
		while (n > 0) {
			n--;
			newId = String.fromCharCode(65 + (n % 26)) + newId;
			n = Math.floor(n / 26);
		}
		return newId;
	}

	function add_segment() {
		const current = wavesurfer.getCurrentTime();
		const duration = 1; // second
		const start = Math.max(0, current - duration / 2);
		const end = Math.min(wavesurfer.getDuration(), start + duration);

		// deactivate all other segments
		let segments: Segment[] = model.get("segments").map((seg: Segment) => ({...seg, active: false}));
		// sort by id length, then alphabetically
		segments.sort((a: Segment, b: Segment) => a.id.length - b.id.length || a.id.localeCompare(b.id));

		// generate new id by incrementing the last id in Excel-style (A, B, ..., Z, AA, AB, etc.)
		let id = "A";
		if (segments.length > 0) {
			id = increment_excel_id(segments[segments.length - 1].id);
		}

		let active_label = model.get("active_label");
		if (!active_label) {
			active_label = "N/A";
		}

		const newSegment: Segment = {
			start,
			end,
			id,
			label: active_label,
			active: true,
			track: 0
		};

		segments.push(newSegment);
		model.set("segments", segments);
		model.set("active_segment_id", newSegment.id);
		model.save_changes();

		start_looping_active_region();
	}

	function start_looping_active_region() {
		// Start a loop playback of the currently-active region. Called after
		// region creation so the user immediately hears their new region.
		const active = get_active_region();
		if (!active) return;
		loop_region = active;
		wavesurfer.setTime(active.start);
		active.play();
		model.set("playing", true);
		model.save_changes();
	}

	function split_region_at_current_time() {
		const current = wavesurfer.getCurrentTime();
		let segments: Segment[] = model.get("segments");

		// find all regions overlapping the current time
		const overlapping = segments.filter(seg => seg.start < current && seg.end > current);
		if (overlapping.length === 0) return;

		// prefer to split the active region first if present
		let region = overlapping.find(seg => seg.active) || overlapping[0];
		const idx = segments.findIndex(seg => seg.id === region.id);
		if (idx === -1) return;

		const sorted_segments = [...segments].sort((a, b) => a.id.length - b.id.length || a.id.localeCompare(b.id));
		const new_id = increment_excel_id(sorted_segments[sorted_segments.length - 1].id);

		const seg1 = { ...region, end: current, active: false };
		const seg2 = { ...region, id: new_id, start: current, active: region.active };
		const new_segments = [
			...segments.slice(0, idx),
			seg1,
			seg2,
			...segments.slice(idx + 1)
		];

		model.set("segments", new_segments);
		model.save_changes();
	}

	// Capture keydown events on document so we run before host-app handlers
	// (Jupyter Lab / Notebook attach their keymap to document). When the
	// waveform widget has focus, any branch that calls `event.preventDefault()`
	// also stops the event from reaching other listeners — this is achieved by
	// overriding `preventDefault` for the lifetime of the event.
	const handle_keydown = (event: KeyboardEvent) => {
		if (document.activeElement !== el) return;

		const native_preventDefault = event.preventDefault.bind(event);
		event.preventDefault = () => {
			native_preventDefault();
			event.stopImmediatePropagation();
		};

		// play/pause on space key
		if (event.code === "Space") {
			event.preventDefault();
			show_keyboard("Space", "Play/pause");
			wavesurfer.isPlaying() ? pause() : play();
			return;
		}

		// H: toggle the action HUD (always flashes the new state so the user
		// can see the toggle even when the HUD is being turned off)
		if (event.key.toLowerCase() === "h" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			hud_enabled = !hud_enabled;
			flash_hud("Keyboard", hud_enabled ? "HUD on" : "HUD off", ["H"]);
			return;
		}

		// G: toggle gap visualization (layout-independent via event.key)
		if (event.key.toLowerCase() === "g" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			show_keyboard("G", "Toggle gap viz");
			showSegmentDistances = !showSegmentDistances;
			drawSegmentDistances();
			return;
		}

		if  (event.code === "Escape") {
			event.preventDefault();
			show_keyboard("Esc", "Unselect / clear");

			// delete selection on escape key
			selection?.remove();
			selection = null;
			loopActive = false;

			// unselect active region
			const region = get_active_region();
			if (region) update_region(region, {toggle_active: true});

			// reset active label
			model.set("active_label", null);
			model.save_changes();

			return;
		}

		// select next active region
		if (event.code === "Tab") {
			event.preventDefault();
			show_keyboard("Tab", event.shiftKey ? "Prev region" : "Next region", event.shiftKey);
			const segments: Segment[] = model.get("segments");
			const direction = event.shiftKey ? -1 : 1;
			const next_segment_id = get_next_segment_id(direction);
			if (next_segment_id) {
				const next_segment = segments.find(s => s.id === next_segment_id);
				const updated_segments = segments.map(seg => ({...seg, active: seg.id === next_segment_id}));
				model.set("segments", updated_segments);
				model.set("active_segment_id", next_segment_id);
				if (next_segment) followSelection(next_segment.label);
				model.save_changes();
			}
			return;
		}

		// Left/Right: edit selection or active region start (priority over scrub)
		// Shift+Left/Right: edit selection or active region end
		if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
			const has_active_segment = (model.get("segments") as Segment[]).some(s => s.active);
			if (selection || has_active_segment) {
				event.preventDefault();
				const step = 0.1;
				const direction = event.code === "ArrowLeft" ? -1 : 1;
				const boundary: 'start' | 'end' = event.shiftKey ? 'end' : 'start';
				const target = selection ? "selection" : "region";
				const arrow = event.code === "ArrowLeft" ? "←" : "→";
				show_keyboard(arrow, `Edit ${target} ${boundary}`, event.shiftKey);
				if (selection) {
					shift_selection_boundary(boundary, direction * step);
				} else {
					update_active_region_boundary(boundary, direction, step);
				}
				return;
			}
		}

		// L: loop play of selection or active region
		if (event.key.toLowerCase() === "l" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			show_keyboard("L", "Loop");
			gamepad_toggle_loop_selection_or_active_region();
			return;
		}

		// B: toggle beep sound on region in/out
		if (event.key.toLowerCase() === "b" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			show_keyboard("B", "Toggle beep");
			model.set("beep", !model.get("beep"));
			model.save_changes();
			return;
		}

		// S: toggle a 1-second selection at the playhead
		if (event.key.toLowerCase() === "s" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			show_keyboard("S", "Toggle selection");
			gamepad_toggle_selection_at_current_time();
			return;
		}

		// move playback backward/forward with arrow keys
		const seek_step = event.shiftKey ? 1 : 0.1; // seconds
		if (event.code === "ArrowLeft") {
			event.preventDefault();
			show_keyboard("←", event.shiftKey ? "Scrub back ×10" : "Scrub back", event.shiftKey);
			if (wavesurfer.isPlaying()) return;

			const current = wavesurfer.getCurrentTime();
			wavesurfer.setTime(Math.max(0, current - seek_step));
			return;
		}

		if (event.code === "ArrowRight") {
			event.preventDefault();
			show_keyboard("→", event.shiftKey ? "Scrub fwd ×10" : "Scrub fwd", event.shiftKey);
			if (wavesurfer.isPlaying()) return;

			const current = wavesurfer.getCurrentTime();
			wavesurfer.setTime(Math.min(wavesurfer.getDuration(), current + seek_step));
			return;
		}

		// remove active region and select next one on Delete (Suppr) key or Shift+Backspace
		if (event.code === "Delete") {
			event.preventDefault();
			show_keyboard("Delete", "Delete region");
			remove_active_region(1);
			return;
		}

		if (event.code === "Backspace") {
			event.preventDefault();
			show_keyboard("Backspace", event.shiftKey ? "Delete (next)" : "Delete (prev)", event.shiftKey);
			remove_active_region(event.shiftKey ? 1 : -1);
			return;
		}

		// Enter: create a new region (Shift+Enter: split the region at the playhead)
		if (event.code === "Enter" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			if (event.shiftKey) {
				show_keyboard("Enter", "Split", true);
				split_region_at_current_time();
			} else {
				show_keyboard("Enter", "Create region");
				gamepad_add_segment();
			}
			return;
		}

		// Z: zoom in, Shift+Z: zoom out
		if (event.key.toLowerCase() === "z" && !event.ctrlKey && !event.altKey && !event.metaKey) {
			event.preventDefault();
			show_keyboard("Z", event.shiftKey ? "Zoom out" : "Zoom in", event.shiftKey);
			const current_zoom = model.get("zoom");
			// Use fit-to-container as the effective floor so the first press
			// is already visible (below fit, wavesurfer caps at container width).
			const duration = wavesurfer.getDuration();
			const fit_zoom = duration > 0 ? container.clientWidth / duration : 1;
			const floor = Math.max(1, fit_zoom);
			const base = Math.max(current_zoom, floor);
			const factor = event.shiftKey ? 1 / 1.5 : 1.5;
			const new_zoom = Math.max(floor, Math.min(MAX_ZOOM, base * factor));
			if (new_zoom !== current_zoom) wavesurfer.zoom(new_zoom);
			return;
		}

		if(["<", ">"].includes(event.key)) {
			event.preventDefault();
			show_keyboard(event.key, "Cycle label");
			const active_label = select_next_label(event.shiftKey ? 1 : -1);

			const active_region = get_active_region();
			if (!active_region || !active_label) return;

			update_region(active_region, {change_label: active_label});
			return;
		}
	};

	window.addEventListener("keydown", handle_keydown, { capture: true });

	// --- Gamepad support ---------------------------------------------------
	// Standard gamepad layout: https://w3c.github.io/gamepad/#remapping
	const GP = {
		A: 0, B: 1, X: 2, Y: 3,
		L1: 4, R1: 5, L2: 6, R2: 7,
		SELECT: 8, START: 9, L3: 10, R3: 11,
		DPAD_UP: 12, DPAD_DOWN: 13, DPAD_LEFT: 14, DPAD_RIGHT: 15,
	} as const;
	const AXIS = { LEFT_X: 0, LEFT_Y: 1, RIGHT_X: 2, RIGHT_Y: 3 } as const;

	// 0.15 is the radial deadzone for actual motion. The larger threshold below
	// is used by the audible-scrub branch so stick *drift* on worn controllers
	// can't masquerade as intentional scrubbing and auto-resume playback.
	const STICK_DEADZONE = 0.15;
	const AUDIBLE_SCRUB_THRESHOLD = 0.4;
	const STICK_MAX_SPEED = 0.5; // seconds of motion per second at full tilt
	const FAST_STICK_MULTIPLIER = 5.0; // applied to left stick (playback) while A is held

	const prev_buttons: Map<number, boolean[]> = new Map();
	let gamepad_frame: number | null = null;
	let last_gamepad_time = performance.now();

	// Region currently being looped via the B-button toggle of the active
	// region. Separate from `selection` so Escape / new selections do not
	// interfere with this mode.
	let loop_region: Region | null = null;

	// Scrub-playback state: when the user moves a stick to scrub the playhead, we
	// briefly start audio playback so they can hear the position they're moving
	// through. When the stick returns to neutral, we restore the prior play state.
	let scrub_active = false;
	let scrub_was_playing = false;

	function apply_deadzone(v: number): number {
		const mag = Math.abs(v);
		if (mag < STICK_DEADZONE) return 0;
		const sign = v < 0 ? -1 : 1;
		return sign * (mag - STICK_DEADZONE) / (1 - STICK_DEADZONE);
	}

	function gamepad_select_next_segment(direction: -1 | 1) {
		const segments: Segment[] = model.get("segments");
		const next_segment_id = get_next_segment_id(direction);
		if (!next_segment_id) return;
		const next_segment = segments.find(s => s.id === next_segment_id);
		const updated = segments.map(seg => ({...seg, active: seg.id === next_segment_id}));
		model.set("segments", updated);
		model.set("active_segment_id", next_segment_id);
		if (next_segment) followSelection(next_segment.label);
		model.save_changes();
	}

	function shift_playback(delta: number) {
		const current = wavesurfer.getCurrentTime();
		const duration = wavesurfer.getDuration();
		const target = Math.max(0, Math.min(duration, current + delta));
		wavesurfer.setTime(target);
	}

	function gamepad_unselect_segment() {
		const segments: Segment[] = model.get("segments");
		const active = segments.find(s => s.active);
		if (!active) return;
		const region = regions_plugin.getRegions().find((r: Region) =>
			r.id.replace(" active", "") === active.id
		);
		if (region) update_region(region, {toggle_active: true});
	}

	function gamepad_select_segment_at_playhead() {
		const segments: Segment[] = model.get("segments");
		if (segments.some(s => s.active)) return;
		const current = wavesurfer.getCurrentTime();
		const overlapping = segments.filter(s => s.start <= current && current <= s.end);
		if (overlapping.length === 0) return;
		const region = regions_plugin.getRegions().find((r: Region) =>
			r.id.replace(" active", "") === overlapping[0].id
		);
		if (region) update_region(region, {toggle_active: true});
	}

	function gamepad_zoom(direction: -1 | 1) {
		const current_zoom = model.get("zoom");
		const new_zoom = direction > 0
			? Math.min(MAX_ZOOM, current_zoom + 10)
			: Math.max(1, current_zoom - 10);
		wavesurfer.zoom(new_zoom);
	}

	function gamepad_add_segment() {
		// If a selection exists, create a segment matching its extent and
		// remove the selection. Otherwise, fall back to the default 1-second
		// region centered on the playhead.
		if (!selection) {
			add_segment();
			return;
		}
		const sel_start = selection.start;
		const sel_end = selection.end;
		selection.remove();

		let segments: Segment[] = model.get("segments").map((seg: Segment) => ({...seg, active: false}));
		segments.sort((a: Segment, b: Segment) => a.id.length - b.id.length || a.id.localeCompare(b.id));

		let id = "A";
		if (segments.length > 0) {
			id = increment_excel_id(segments[segments.length - 1].id);
		}
		let active_label = model.get("active_label");
		if (!active_label) active_label = "N/A";

		const new_segment: Segment = {
			start: sel_start,
			end: sel_end,
			id,
			label: active_label,
			active: true,
			track: 0,
		};
		segments.push(new_segment);
		model.set("segments", segments);
		model.set("active_segment_id", new_segment.id);
		model.save_changes();

		start_looping_active_region();
	}

	function gamepad_toggle_selection_at_current_time() {
		// Toggle the gamepad selection: pressing R3 creates a 1-second
		// selection centered on the playhead, pressing it again removes
		// the existing selection.
		if (selection) {
			selection.remove();
			return;
		}
		const SELECTION_DEFAULT_HALF_WIDTH = 0.5;
		const duration = wavesurfer.getDuration();
		const current = wavesurfer.getCurrentTime();
		const start = Math.max(0, current - SELECTION_DEFAULT_HALF_WIDTH);
		const end = Math.min(
			duration > 0 ? duration : current + SELECTION_DEFAULT_HALF_WIDTH,
			current + SELECTION_DEFAULT_HALF_WIDTH,
		);
		// Creating a region with id "selection" triggers the region-created
		// listener, which assigns it to `selection` and pauses playback.
		regions_plugin.addRegion({
			start,
			end,
			id: "selection",
			color: "#05966930",
			drag: true,
			resize: true,
		});

		// Auto-arm the selection loop, then start playback.
		wavesurfer.setTime(start);
		loopActive = true;
		play();
	}

	function shift_selection_boundary(boundary: 'start' | 'end', delta: number) {
		if (!selection) return;
		const duration = wavesurfer.getDuration();
		const MIN_WIDTH = 0.01;
		let new_start = selection.start;
		let new_end = selection.end;
		if (boundary === 'start') {
			new_start = Math.max(0, Math.min(selection.end - MIN_WIDTH, selection.start + delta));
		} else {
			new_end = Math.min(duration, Math.max(selection.start + MIN_WIDTH, selection.end + delta));
		}
		selection.setOptions({ start: new_start, end: new_end });

		// If the selection is currently being looped, reposition playback so
		// the loop reflects the new bounds without waiting for the next cycle.
		if (loopActive && model.get("playing")) {
			restart_loop(selection, boundary);
		}
	}

	// Reposition playback within a region that is currently being looped.
	// On a start edit, jump to the new start. On an end edit, jump to 1 s
	// before the new end (clamped to start) so the user hears the tail.
	// Throttled to keep continuous stick edits from re-seeking every frame.
	const RESTART_LOOP_COOLDOWN_MS = 250;
	let last_restart_loop_time = 0;
	function restart_loop(region: Region, boundary: 'start' | 'end') {
		const now = performance.now();
		if (now - last_restart_loop_time < RESTART_LOOP_COOLDOWN_MS) return;
		last_restart_loop_time = now;
		const target = boundary === 'start'
			? region.start
			: Math.max(region.start, region.end - 1);
		wavesurfer.setTime(target);
		// Plain wavesurfer.play() resumes from `target` without resetting
		// position; region.play() would seek back to region.start. The
		// region-out handler picks up looping when the playhead later
		// crosses the region's end.
		wavesurfer.play();
	}

	function gamepad_cycle_label(direction: -1 | 1) {
		const new_active_label = select_next_label(direction);
		const active_region = get_active_region();
		if (!active_region || !new_active_label) return;
		update_region(active_region, {change_label: new_active_label});
	}

	function gamepad_toggle_active_segment() {
		if ((model.get("segments") as Segment[]).some(s => s.active)) {
			gamepad_unselect_segment();
		} else {
			gamepad_select_segment_at_playhead();
		}
	}

	function gamepad_toggle_loop_active_segment() {
		const active_region = get_active_region();
		if (!active_region) return;
		if (loop_region && loop_region.id === active_region.id) {
			pause();
			loop_region = null;
			return;
		}
		loop_region = active_region;
		wavesurfer.setTime(active_region.start);
		active_region.play();
		model.set("playing", true);
		model.save_changes();
	}

	function gamepad_play_pause_no_loop() {
		if (wavesurfer.isPlaying()) {
			pause();
			return;
		}
		// Force linear playback even if a selection or loop_region is set.
		loop_region = null;
		force_no_loop = true;
		try {
			play();
		} finally {
			force_no_loop = false;
		}
	}

	function gamepad_unselect_all() {
		// Drop the loop-selection region (the gamepad-created "selection")
		// and unselect any active labelled region.
		if (selection) {
			selection.remove();
		}
		if ((model.get("segments") as Segment[]).some(s => s.active)) {
			gamepad_unselect_segment();
		}
	}

	function gamepad_toggle_loop_selection_or_active_region() {
		// Selection takes priority. Arm the selection loop on press, disarm
		// (and pause) on the next press.
		if (selection) {
			if (wavesurfer.isPlaying()) {
				pause();
			} else {
				loopActive = true;
				play();
			}
			return;
		}
		gamepad_toggle_loop_active_segment();
	}

	function handle_gamepad_button(idx: number) {
		switch (idx) {
			case GP.L3: show_gamepad("Play/pause", "Left stick", "Press"); gamepad_play_pause_no_loop(); break;
			case GP.A: show_gamepad("Unselect", "A"); gamepad_unselect_all(); break;
			case GP.B: show_gamepad("Loop", "B"); gamepad_toggle_loop_selection_or_active_region(); break;
			case GP.X: show_gamepad("Create region", "X"); gamepad_add_segment(); break;
			case GP.Y: show_gamepad("Delete region", "Y"); remove_active_region(1); break;
			case GP.L2: show_gamepad("Select region", "L₂"); gamepad_toggle_active_segment(); break;
			case GP.R2: show_gamepad("Split region", "R₂"); split_region_at_current_time(); break;
			case GP.L1: show_gamepad("Prev region", "L₁"); gamepad_select_next_segment(-1); break;
			case GP.R1: show_gamepad("Next region", "R₁"); gamepad_select_next_segment(1); break;
			case GP.R3: show_gamepad("Toggle selection", "Right stick", "Press"); gamepad_toggle_selection_at_current_time(); break;
			case GP.DPAD_UP: show_gamepad("Next label", "✜", "↑"); gamepad_cycle_label(1); break;
			case GP.DPAD_DOWN: show_gamepad("Prev label", "✜", "↓"); gamepad_cycle_label(-1); break;
		}
	}

	function poll_gamepads() {
		gamepad_frame = requestAnimationFrame(poll_gamepads);

		const now = performance.now();
		const dt = Math.min(0.1, (now - last_gamepad_time) / 1000);
		last_gamepad_time = now;

		let gamepads: (Gamepad | null)[];
		try {
			gamepads = navigator.getGamepads();
		} catch (error) {
			stop_gamepad_polling();
			if (!(error instanceof DOMException && error.name === "SecurityError")) throw error;
			return;
		}
		if (!gamepads.some(gp => gp?.connected)) {
			clear_gamepad_input();
			return;
		}
		for (const gp of gamepads) {
			if (!gp) continue;

			// Edge-triggered button presses
			const prev = prev_buttons.get(gp.index) ?? [];
			const curr: boolean[] = gp.buttons.map(b => b.pressed);
			for (let i = 0; i < curr.length; i++) {
				if (curr[i] && !prev[i]) {
					handle_gamepad_button(i);
				}
			}
			prev_buttons.set(gp.index, curr);

			// Continuous stick input:
			//  - left/right stick X: when a selection exists, edit its
			//    start/end; otherwise edit the active region's start/end
			//    (if a region is selected). The left stick also scrubs
			//    playback when nothing is selected (faster when A is held);
			//    the right stick does not scrub.
			//  - right stick Y: zooms in / out (up = zoom in).
			const left_x = apply_deadzone(gp.axes[AXIS.LEFT_X] ?? 0);
			const right_x = apply_deadzone(gp.axes[AXIS.RIGHT_X] ?? 0);
			const right_y = apply_deadzone(gp.axes[AXIS.RIGHT_Y] ?? 0);
			const has_active_segment = (model.get("segments") as Segment[]).some(s => s.active);
			const a_held = gp.buttons[GP.A]?.pressed ?? false;
			let scrubbing_now = false;
			let stick_label: StickAction | null = null;
			if (left_x !== 0) {
				if (selection) {
					shift_selection_boundary('start', left_x * STICK_MAX_SPEED * dt);
					stick_label = "Edit selection start";
				} else if (has_active_segment) {
					shift_active_region_boundary('start', left_x * STICK_MAX_SPEED * dt);
					stick_label = "Edit region start";
				} else {
					const speed = STICK_MAX_SPEED * (a_held ? FAST_STICK_MULTIPLIER : 1);
					shift_playback(left_x * speed * dt);
					// Only count this as "scrubbing" (which triggers audible
					// playback resume) when the user clearly tilted the stick
					// past the drift threshold; otherwise stick wear could
					// keep auto-resuming playback after a manual pause.
					if (Math.abs(left_x) >= AUDIBLE_SCRUB_THRESHOLD) {
						scrubbing_now = true;
					}
					stick_label = a_held ? "Scrub fast" : "Scrub";
				}
			}
			if (right_x !== 0) {
				if (selection) {
					shift_selection_boundary('end', right_x * STICK_MAX_SPEED * dt);
					stick_label = "Edit selection end";
				} else if (has_active_segment) {
					shift_active_region_boundary('end', right_x * STICK_MAX_SPEED * dt);
					stick_label = "Edit region end";
				}
				// Right stick X intentionally does not scrub playback —
				// playback scrubbing is reserved for the left stick.
			}

			// Audible scrubbing: while the user is moving the playhead with a stick,
			// keep audio playing so they can hear the position. When the stick
			// returns to neutral, restore whatever play state was in effect before.
			if (scrubbing_now && !scrub_active) {
				scrub_active = true;
				scrub_was_playing = wavesurfer.isPlaying();
				if (!scrub_was_playing) play();
			} else if (!scrubbing_now && scrub_active) {
				scrub_active = false;
				if (!scrub_was_playing) pause();
			}
			if (right_y !== 0) {
				const current_zoom = model.get("zoom");
				// Below the fit-to-container value, changing `minPxPerSec` has
				// no visible effect (wavesurfer caps at container width). Use
				// fit as the effective floor so the very first stick motion is
				// already visible.
				const duration = wavesurfer.getDuration();
				const fit_zoom = duration > 0
					? container.clientWidth / duration
					: 1;
				const floor = Math.max(1, fit_zoom);
				// Multiplicative zoom: matches the exponential way zoom is
				// perceived. `ZOOM_RATE_PER_SECOND` is the factor at full tilt
				// for one second.
				const ZOOM_RATE_PER_SECOND = 4;
				const factor = Math.pow(ZOOM_RATE_PER_SECOND, -right_y * dt);
				const base = Math.max(current_zoom, floor);
				const new_zoom = Math.max(floor, Math.min(MAX_ZOOM, base * factor));
				if (new_zoom !== current_zoom) wavesurfer.zoom(new_zoom);
				// Y-axis label overrides any X-axis label that may also be set.
				stick_label = right_y < 0 ? "Zoom in" : "Zoom out";
			}

			show_stick_action(stick_label);
		}
	}

	// A browser may expose the controller only after the first button press.
	// Keep checking while focused, even if the initial list is empty.
	function start_gamepad_polling() {
		if (gamepad_frame !== null || !navigator.getGamepads) return;
		last_gamepad_time = performance.now();
		gamepad_frame = requestAnimationFrame(poll_gamepads);
	}

	function clear_gamepad_input() {
		prev_buttons.clear();
		if (scrub_active) {
			scrub_active = false;
			if (!scrub_was_playing) pause();
		}
	}

	function stop_gamepad_polling() {
		if (gamepad_frame !== null) {
			cancelAnimationFrame(gamepad_frame);
			gamepad_frame = null;
		}
		clear_gamepad_input();
	}

	el.addEventListener("focus", start_gamepad_polling);
	el.addEventListener("blur", stop_gamepad_polling);

	// force init regions when segments
	render_regions();

	el.classList.add("ipyannote");
	el.tabIndex = 0;  // Make outer element focusable for keyboard events
	el.appendChild(container);

	// callback executed when the widget is removed from the DOM
	return () => {
		window.removeEventListener("keydown", handle_keydown, { capture: true });
		el.removeEventListener("focus", start_gamepad_polling);
		el.removeEventListener("blur", stop_gamepad_polling);
		wavesurfer_wrapper.removeEventListener("click", start_pointer_seek, { capture: true });
		media_element.removeEventListener("seeked", finish_pointer_seek);
		if (pointer_seek_timeout !== null) clearTimeout(pointer_seek_timeout);
		stop_gamepad_polling();
		resizeObserver.disconnect();
		regions_plugin.destroy();
		wavesurfer.destroy();
		audio_context.close();
	};

}

export default { render };
