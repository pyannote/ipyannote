import type { RenderContext } from "@anywidget/types";
import "./vtranscript.css";
import { isLightColor } from "./utils";


interface TranscriptSegment {
	// start and end time in seconds
	start: number;
	end: number;
	// transcript of the segment
	text: string;
	speaker: string;
}

interface WidgetModel {

	// list of segments
	transcript: TranscriptSegment[];

	current_time: number;

	// list of possible labels, mapped to their colors
	labels: {[label: string]: [color:string] };

	height: string;

}

function render({ model, el }: RenderContext<WidgetModel>) {

	const container = document.createElement("div");
	container.tabIndex = -1;
	const height = model.get("height") as string;
	container.style.height = height; // Set the height dynamically
	container.style.overflowY = "auto"; // Enable vertical scrolling

	function on_change_transcript() {
		const labels = { ...model.get('labels') };
		const transcript: TranscriptSegment[] = model.get('transcript') as TranscriptSegment[];

		// remove all div from container
		while (container.firstChild) {
			container.removeChild(container.firstChild);
		} 

		// loop on each segment in transcript
		// and create a div for each segment
		// with the text of the segment
		// and append it to the container
		transcript.forEach((segment: TranscriptSegment) => {
			const div = document.createElement("div");
			div.textContent = segment.text;
			div.classList.add("transcript-segment");
			// add start and end time to div as data attributes
			div.setAttribute("data-start", segment.start.toString());
			div.setAttribute("data-end", segment.end.toString());

			// set background color of div based on the speaker (use white by default)
			const speaker = segment.speaker;
			const color = labels[speaker] ? labels[speaker] : "#ffffff";
			div.style.setProperty("--speaker-color", color);
			// set the text color to white for dark background and black for light backgroun
			div.style.setProperty("--speaker-text-color", isLightColor(color) ? "#000000" : "#ffffff");

			container.appendChild(div);

			// add event listener to div
			div.addEventListener("click", () => {
				// set the current time to the start time of the segment
				model.set("current_time", segment.start);
				model.save_changes();
			});

		});

	};


	let centered: HTMLDivElement | undefined;
	function on_change_current_time() {
		const current_time: number = model.get('current_time') as number;
		// loop on each segment in transcript
		// and set the class active on the segment that contains the current time
		const segments = container.querySelectorAll("div");
		let active: HTMLDivElement | undefined;
		segments.forEach((segment: HTMLDivElement) => {
			const start = parseFloat(segment.getAttribute("data-start") || "0");
			const end = parseFloat(segment.getAttribute("data-end") || "0");
			segment.classList.toggle("future", current_time < start);
			if (current_time >= start && current_time < end) {
				segment.classList.add("active");
				active ??= segment;
			} else {
				segment.classList.remove("active");
			}
		});
        // Keep playback scrolling inside the transcript, even in a long notebook.
        if (active && active !== centered) {
            const row = active.getBoundingClientRect();
            const box = container.getBoundingClientRect();
            container.scrollBy({top: row.top - box.top + (row.height - box.height) / 2, behavior: "smooth"});
        }
        centered = active;
	}

    model.on("change:transcript", () => { on_change_transcript(); on_change_current_time(); });
    model.on("change:labels", () => { on_change_transcript(); on_change_current_time(); });
	
    // initial rendering
    on_change_transcript();

	model.on("change:current_time", on_change_current_time);

	el.classList.add("ipyannote", "ipyannote-transcript");
    el.appendChild(container);
    on_change_current_time();

	return () => {
		// callback executed when the widget is removed from the DOM	
	};

}

export default { render };
