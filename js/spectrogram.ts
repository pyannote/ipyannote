import type { RenderContext } from "@anywidget/types";
import "./spectrogram.css";
import SpectrogramPlugin from "wavesurfer.js/dist/plugins/spectrogram.js";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover.js";
import ZoomPlugin from "wavesurfer.js/dist/plugins/zoom.js";
import WaveSurfer from "wavesurfer.js"
import { bindCurrentTimeSync, bindScrollSync, bindZoomSync } from "./sync";

interface WidgetModel {

	// audio as base64 string
	audio_as_base64: string;
    current_time: number;
    display_labels: boolean;
	fft_samples: number;
    height: number;
	max_freq: number;
	min_freq: number;
	scale: string;
	window_func: string;
    scroll_time: number;
    split_channels: boolean;
    zoom: number;
}

function render({ model, el }: RenderContext<WidgetModel>) {

	const container = document.createElement("div");
    container.classList.add("ipyannote", "ipyannote-spectrogram");
	container.tabIndex = -1;

	let ready = false;

	const hover_plugin = HoverPlugin.create({
		// cast seconds to a string with 10e-3 precision
		formatTimeCallback: (seconds: number) => seconds.toFixed(3),
		lineColor: "#059669",
		lineWidth: 2,
		labelBackground: "#555",
		labelColor: "#fff",
		labelSize: "11px",
	});

    const spectrogram_plugin = SpectrogramPlugin.create({
        height: model.get("height"),
        labels: model.get("display_labels"),
        splitChannels: model.get("split_channels"),
		frequencyMax: model.get("max_freq"),
		frequencyMin: model.get("min_freq"),
		scale: model.get("scale"),
		windowFunc: model.get("window_func"),
		// performance settings: https://wavesurfer.xyz/examples/?spectrogram.js
		useWebWorker: true,
		maxCanvasWidth: 30000,
		fftSamples: model.get("fft_samples"),
    });

	const zoom_plugin = ZoomPlugin.create({
		exponentialZooming: true,
		maxZoom: 1000,
	});

    const wavesurfer = WaveSurfer.create({
		container: container,
		// hide the waveform, we only want the spectrogram
        height: 0,
        minPxPerSec: model.get("zoom"),
		hideScrollbar: true,
		plugins: [hover_plugin , spectrogram_plugin, zoom_plugin],
    });

	// Require Ctrl to be held for wheel zoom. Without Ctrl, stop the wheel
	// event from reaching the ZoomPlugin listener on the container so the
	// browser handles the wheel normally (e.g. page scroll).
	wavesurfer.getWrapper().addEventListener("wheel", (e: WheelEvent) => {
		if (!e.ctrlKey) {
			e.stopPropagation();
		}
	});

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

		spectrogram_plugin.clearCache();
	}
	
	// load audio blob once wavesurfer is ready
	wavesurfer.on("init", () => {
		ready = false;
		on_change_audio();
	});

	wavesurfer.on("ready", () => {
		ready = true;
	});

	bindCurrentTimeSync(wavesurfer, model);
	bindZoomSync(wavesurfer, model);
	bindScrollSync(wavesurfer, model, { skipSetWhilePlaying: true });

	// load audio blob when it changes on Python side
	model.on("change:audio_as_base64", () => {
		ready = false;
		on_change_audio();
	});

	// play/pause on space key
	container.addEventListener("keydown", (event) => {  
		event.stopPropagation();
		if (event.code === "Space") {
			event.preventDefault();
			wavesurfer.playPause();
		}
	});

	el.appendChild(container);

	// callback executed when the widget is removed from the DOM
	return () => {
		wavesurfer.destroy();
		spectrogram_plugin.destroy();
		zoom_plugin.destroy();
		hover_plugin.destroy();
	};

}

export default { render };
