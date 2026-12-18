import type { RenderContext } from "@anywidget/types";
import "./controls.css";

interface WidgetModel {

	// player status
	current_time: number;
	playing: boolean;
    // playback speed
	playback_rate: number;
    // available playback speeds
    allowed_speed_rates: number[];
}

function render({ model, el }: RenderContext<WidgetModel>) {

	const container = document.createElement("div");
	container.tabIndex = -1;

    // add play/pause button
    const button = document.createElement("button");

    function update_button() {
        const playing = model.get('playing');
        button.textContent = playing ? "⏸️": "▶️";
    };

    function update_text() {
        const current_time = model.get('current_time');
        textArea.value = current_time.toFixed(2);
    };

    button.addEventListener("click", () => {
        const playing = model.get('playing');
        model.set('playing', !playing);
        model.save_changes();
    });
    container.appendChild(button);
    
    // add text area to update current_time
    const textArea = document.createElement("textarea");
    textArea.rows = 1;
    textArea.cols = 8;
    textArea.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            const current_time = parseFloat(textArea.value);
            if (!isNaN(current_time)) {
                model.set('current_time', current_time);
                model.save_changes();
            }
        }
    });

    container.appendChild(textArea);

    // add playback speed rate selector
    const speedRateSelect = document.createElement("select");
    speedRateSelect.title = "Playback speed";

    function update_allowed_speed_rates() {
        const allowed_speed_rates = model.get("allowed_speed_rates") as number[];
        // reset speed rate options
        for (let i = speedRateSelect.options.length - 1; i >= 0; i--) {
            speedRateSelect.options.remove(i);
        }

        allowed_speed_rates.forEach(rate => {
            const option = document.createElement("option");
            option.value = rate.toString();
            option.text = rate + "x";
            speedRateSelect.appendChild(option);
        });
    }

    function update_playback_rate() {
        let playback_rate = model.get("playback_rate") as number;
        speedRateSelect.value = playback_rate.toString();
    }

    speedRateSelect.addEventListener("change", () => {
        const playback_rate = parseFloat(speedRateSelect.value);
        model.set("playback_rate", playback_rate);
        model.save_changes();
    });

    container.appendChild(speedRateSelect);

    // gamepad connection indicator
    const gamepadIndicator = document.createElement("button");
    gamepadIndicator.type = "button";
    gamepadIndicator.classList.add("ipyannote-gamepad-indicator");
    gamepadIndicator.textContent = "🎮";

    function any_gamepad_connected(): boolean {
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const gp of gamepads) {
            if (gp) return true;
        }
        return false;
    }

    function update_gamepad_indicator() {
        const connected = any_gamepad_connected();
        gamepadIndicator.classList.toggle("connected", connected);
        gamepadIndicator.title = connected
            ? "Gamepad connected — click to view shortcuts"
            : "No gamepad detected — click for help";
        if (modal_status_pill) {
            modal_status_pill.textContent = connected ? "Connected" : "Not detected";
            modal_status_pill.classList.toggle("connected", connected);
        }
        if (modal_troubleshooting) {
            modal_troubleshooting.style.display = connected ? "none" : "block";
        }
    }

    // --- Modal showing gamepad shortcuts ----------------------------------
    let modal_status_pill: HTMLElement | null = null;
    let modal_troubleshooting: HTMLElement | null = null;

    const modal = document.createElement("div");
    modal.classList.add("ipyannote-gamepad-modal");
    modal.style.display = "none";
    modal.innerHTML = `
        <div class="ipyannote-gamepad-modal-backdrop"></div>
        <div class="ipyannote-gamepad-modal-dialog" role="dialog" aria-modal="true" aria-label="Gamepad shortcuts">
            <button type="button" class="ipyannote-gamepad-modal-close" aria-label="Close">&times;</button>
            <header>
                <h2>🎮 Gamepad shortcuts</h2>
                <span class="ipyannote-gamepad-modal-status">Not detected</span>
            </header>
            <p class="ipyannote-gamepad-modal-note">
                <strong>Gamepad input is supported only in Google Chrome.</strong>
                Bindings follow the W3C standard layout — labels below use Xbox-style names.
                On Nintendo-style controllers, A/B and X/Y are physically swapped.
                Click the waveform to focus it before using the gamepad.
            </p>
            <div class="ipyannote-gamepad-modal-grid">
                <div class="ipyannote-gamepad-modal-column">
                    <section>
                        <h3>Playback</h3>
                        <ul>
                            <li><kbd>L 🕹️</kbd> <kbd>⊙</kbd><span>Toggle play/pause</span></li>
                            <li><kbd>L 🕹️</kbd> <kbd>↔</kbd><span>Scrub playback</span></li>
                            <li><kbd>L 🕹️</kbd> <kbd>↔</kbd> + <kbd>A</kbd><span>Scrub playback faster</span></li>
                            <li><kbd>R 🕹️</kbd> <kbd>↕</kbd><span>Zoom in/out</span></li>
                            <li><kbd>B</kbd><span>Loop on selection or selected region</span></li>
                        </ul>
                    </section>
                    <section>
                        <h3>Selection</h3>
                        <ul>
                            <li><kbd>R 🕹️</kbd> <kbd>⊙</kbd><span>Toggle selection</span></li>
                            <li><kbd>L 🕹️</kbd> <kbd>↔</kbd><span>Edit selection start</span></li>
                            <li><kbd>R 🕹️</kbd> <kbd>↔</kbd><span>Edit selection end</span></li>
                            <li><kbd>A</kbd><span>Remove the selection</span></li>
                        </ul>
                    </section>
                </div>
                <div class="ipyannote-gamepad-modal-column">
                    <section>
                        <h3>Regions</h3>
                        <ul>
                            <li><kbd>X</kbd><span>Create a region</span></li>
                            <li><kbd>R₂</kbd><span>Split region</span></li>
                            <li><kbd>Y</kbd><span>Delete selected region</span></li>
                            <li><kbd>L₂</kbd><span>Select region</span></li>
                            <li><kbd>L₁</kbd>/<kbd>R₁</kbd><span>Select previous/next region</span></li>
                            <li><kbd>L 🕹️</kbd> <kbd>↔</kbd><span>Edit selected region start</span></li>
                            <li><kbd>R 🕹️</kbd> <kbd>↔</kbd><span>Edit selected region end</span></li>
                            <li><kbd>A</kbd><span>Unselect region</span></li>
                        </ul>
                    </section>
                    <section>
                        <h3>Labels</h3>
                        <ul>
                            <li><kbd>✜</kbd> <kbd>↕</kbd><span>Cycle next/previous label for selected region</span></li>
                        </ul>
                    </section>
                </div>
            </div>
            <section class="ipyannote-gamepad-modal-troubleshooting">
                <h3>Not detecting your gamepad?</h3>
                <ul>
                    <li>Press a controller button with the Chrome tab active. Look for “Connected” at the top of this panel.</li>
                    <li>Check the cable or, for Bluetooth controllers, that pairing is active.</li>
                    <li>Some controllers expose multiple modes (XInput / DirectInput) — switch the controller's mode and reconnect.</li>
                    <li>Reload the page after plugging the controller in if nothing appears.</li>
                </ul>
            </section>
        </div>
    `;

    modal_status_pill = modal.querySelector(".ipyannote-gamepad-modal-status") as HTMLElement;
    modal_troubleshooting = modal.querySelector(".ipyannote-gamepad-modal-troubleshooting") as HTMLElement;
    const modal_backdrop = modal.querySelector(".ipyannote-gamepad-modal-backdrop") as HTMLElement;
    const modal_close = modal.querySelector(".ipyannote-gamepad-modal-close") as HTMLElement;

    function open_modal() {
        update_gamepad_indicator();
        modal.style.display = "block";
    }
    function close_modal() {
        modal.style.display = "none";
    }
    gamepadIndicator.addEventListener("click", open_modal);
    modal_backdrop.addEventListener("click", close_modal);
    modal_close.addEventListener("click", close_modal);
    const on_keydown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && modal.style.display !== "none") close_modal();
    };
    window.addEventListener("keydown", on_keydown);

    const on_gamepad_connected = () => update_gamepad_indicator();
    const on_gamepad_disconnected = () => update_gamepad_indicator();
    window.addEventListener("gamepadconnected", on_gamepad_connected);
    window.addEventListener("gamepaddisconnected", on_gamepad_disconnected);

    container.appendChild(gamepadIndicator);
    container.appendChild(modal);

	model.on("change:playing", () => {
        update_button();
    });

    model.on("change:current_time", () => {
        update_text();
    });

    model.on("change:allowed_speed_rates", () => {
        update_allowed_speed_rates();
        update_playback_rate();
    });

    model.on("change:playback_rate", () => {
        update_playback_rate();
    });

    update_button();
    update_text();
    update_allowed_speed_rates();
    update_playback_rate();
    update_gamepad_indicator();

	el.classList.add("ipyannote", "ipyannote-controls");
    el.appendChild(container);

	return () => {
		window.removeEventListener("gamepadconnected", on_gamepad_connected);
		window.removeEventListener("gamepaddisconnected", on_gamepad_disconnected);
		window.removeEventListener("keydown", on_keydown);
	};

}

export default { render };
