import type { RenderContext } from "@anywidget/types";
import "./htranscript.css";
import { isLightColor } from "./utils";


/**
 * Enum representing the various alignment statuses that can be assigned to a transcript segment,
 * allowing downstream code to differentiate between segments that were correctly transcribed versus
 * those that were inserted, deleted, or substituted during comparison or alignment processes.
 */
enum TranscriptSegmentStatus {
    Insertion = "insertion",
    Deletion = "deletion",
    Substitution = "substitution",
    Correct = "correct"
}

enum TranscriptSegmentSource {
    NotApplicable = "N/A",
    Reference = "reference",
    Hypothesis = "hypothesis",
}

interface TranscriptSegment {
    // start and end time in seconds
    start: number;
    end: number;
    // transcript of the segment
    text: string;
    speaker: string;
    status: TranscriptSegmentStatus;
    source: TranscriptSegmentSource;
}

interface WidgetModel {

    // list of segments
    transcript: TranscriptSegment[];

    current_time: number;
    scroll_left: number;

    // list of possible labels, mapped to their colors
    labels: { [label: string]: [color: string] };

    width: string;
}

function render({ model, el }: RenderContext<WidgetModel>) {

    const container = document.createElement("div");
    container.tabIndex = -1;
    container.classList.add("horizontal-displayer");

    container.style.height = "50px";
    container.style.width = model.get("width");

    container.style.overflowX = "auto";  // Enable horizontal scrolling

    container.addEventListener("scroll", () => {
        model.set("scroll_left", container.scrollLeft);
        model.save_changes();
    });

 
    /**
     * Renders the transcript segments.
     */
    function on_change_transcript() {
        const labels = { ...model.get("labels") };
        const transcript: TranscriptSegment[] = model.get("transcript") as TranscriptSegment[];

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
            div.style.whiteSpace = "nowrap"; // do not wrap long text

            div.setAttribute("data-start", segment.start.toString());
            div.setAttribute("data-end", segment.end.toString());

            div.classList.add("transcript-segment");
            div.classList.add(`${segment.source}`);
            div.classList.add(`${segment.status}`);

            const speaker = segment.speaker;
            const color = labels[speaker] ? labels[speaker] : "#ffffff";
            div.style.setProperty("--speaker-color", color);

            div.style.setProperty("--speaker-text-color", isLightColor(color) ? "#000000" : "#ffffff");

            container.appendChild(div);

            // add event listener to div:
            div.addEventListener("click", () => {
                model.set("current_time", segment.start);
                model.save_changes();
            });
        });
    }

    /**
     * Center a segment into the container viewport
     * @param segment segment to be centered
     * @param container segment's container
     */
    function center_segment(segment: HTMLElement, container: HTMLElement) {
        const segmentCenter = segment.offsetLeft + segment.offsetWidth / 2;
        const scrollLeft =
            segmentCenter - container.clientWidth / 2;
        container.scrollTo({ left: scrollLeft, behavior: "auto" });
    }

    function on_change_scroll_left() {
        container.scrollTo({ left: model.get("scroll_left") });
    };

    // tracks which segment is currently centered so we only scroll when the target
    // segment actually changes, instead of re-issuing a scroll on every current_time tick 
    let centered_segment: HTMLDivElement | null = null;

    /**
     * Centers the active segment, or the nearest segment during gaps.
     */
    function on_change_current_time() {
        const current_time: number = model.get('current_time') as number;
        // loop on each segment in transcript
        // and set the class active on the segment that contains the current time
        const segments = container.querySelectorAll("div");
        let new_active_segment: HTMLDivElement | null = null;
        let nearest_segment: HTMLDivElement | null = null;
        let nearest_distance = Infinity;

        segments.forEach((segment: HTMLDivElement) => {
            const start = parseFloat(segment.getAttribute("data-start") || "0");
            const end = parseFloat(segment.getAttribute("data-end") || "0");
            const distance = Math.max(start - current_time, current_time - end, 0);
            if (distance < nearest_distance) {
                nearest_distance = distance;
                nearest_segment = segment;
            }
            segment.classList.toggle("future", current_time < start);
            if (current_time >= start && current_time < end) {
                segment.classList.add("active");
                new_active_segment = segment;
            } else {
                segment.classList.remove("active");
            }
        });

        const target_segment = new_active_segment ?? nearest_segment;
        if (target_segment !== centered_segment) {
            centered_segment = target_segment;
            if (centered_segment) {
                center_segment(centered_segment, container);
            }
        }
    }

    model.on("change:transcript", () => { on_change_transcript(); on_change_current_time(); });
    model.on("change:labels", () => { on_change_transcript(); on_change_current_time(); });
    
    // initial rendering
    on_change_transcript();

    model.on("change:current_time", on_change_current_time);



    model.on("change:scroll_left", on_change_scroll_left);
    model.on("change:width", () => { container.style.width = model.get("width") });

    el.classList.add("ipyannote", "ipyannote-transcript");
    el.appendChild(container);
    on_change_current_time();

    return () => {
        // callback executed when the widget is removed from the DOM
    }
}

export default { render };
