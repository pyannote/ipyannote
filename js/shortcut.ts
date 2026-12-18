/** Build the same keyboard and controller keycaps used in the widget guides. */
export function renderShortcut(
	hud: HTMLElement, device: "Keyboard" | "Gamepad", action: string, inputs: string[],
) {
	const icon = document.createElement("span");
	icon.className = "hud-device";
	icon.setAttribute("role", "img");
	icon.setAttribute("aria-label", device);
	icon.textContent = device === "Keyboard" ? "⌨️" : "🎮";
	const keys = document.createElement("span");
	keys.className = "hud-keys";
	for (const input of inputs) {
		if (input === "+") {
			keys.append("+");
			continue;
		}
		const key = document.createElement("kbd");
		if (input === "Left stick" || input === "Right stick") {
			key.setAttribute("role", "img");
			key.setAttribute("aria-label", input);
			for (const side of ["Left stick", "Right stick"]) {
				const stick = document.createElement("span");
				stick.textContent = "🕹️";
				if (side !== input) stick.className = "hud-inactive";
				key.append(stick);
			}
		} else {
			key.textContent = input;
		}
		keys.append(key);
	}
	hud.dataset.device = device;
	hud.replaceChildren(icon, keys, action);
}
