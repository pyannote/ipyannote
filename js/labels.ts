import type { RenderContext } from "@anywidget/types";
import "./labels.css";
import { isLightColor, colorToHex } from "./utils";

interface WidgetModel {

	// list of possible labels, mapped to their colors
	labels: {[label: string]: [color:string] };

	// index of the current color in the color cycle
	color_cycle: number;

	active_label: string | null;

}

function render({ model, el }: RenderContext<WidgetModel>) {

	const container = document.createElement("div");
	container.tabIndex = -1;

	function on_change_labels() {
		const labels = { ...model.get('labels') };
		const active_label = model.get('active_label');
		// remove all buttons from container
		while (container.firstChild) {
			container.removeChild(container.firstChild);
		} 

		for (const label in labels) {
			const is_active = (label == active_label);
            const button = document.createElement("button");
			button.addEventListener("click", () => {
				const active_label = model.get('active_label');
				if (active_label == label) {
					model.set('active_label', null);
				} else {
					model.set('active_label', label);
				}
				model.save_changes();
			});
			button.textContent = label;
			button.style.backgroundColor = labels[label];
			const textColor = isLightColor(colorToHex(labels[label])) ? "black" : "white";
			button.style.color = textColor;

			if (is_active) {
				button.classList.add("active_label");

				if (textColor === "white") {
					button.style.backgroundImage = "repeating-linear-gradient(45deg, transparent, transparent 10px, #888 10px, #888 15px)";
				} else {
					button.style.backgroundImage = "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255, 255, 255, 1) 10px, rgba(255, 255, 255, 1) 15px)";
				}
			}
			container.appendChild(button);
		};
	};

    model.on("change:labels", on_change_labels);
	model.on("change:active_label", on_change_labels);
	on_change_labels();

	el.classList.add("ipyannote", "ipyannote-labels");
    el.appendChild(container);

	return () => {};

}

export default { render };
