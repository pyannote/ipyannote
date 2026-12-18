import type { RenderProps } from "@anywidget/types";
import "./trait_inspector.css";

const deviceIcons = new Map([
    ["Mouse", ""],
    ["Keyboard", "⌨️"],
    ["Gamepad", "🎮"],
]);

interface Row {
    name: string;
    title?: string;
    field: string;
    type: string;
    description: string;
    example: string;
    availability: string;
    interactions: Record<string, string>;
    read_only: boolean;
    editor?: {kind: string; min?: number; max?: number; source?: string; values?: string[]};
}
interface InspectorModel {
    rows: Row[];
    [key: string]: unknown;
}

// Bound previews before serializing: audio and score arrays can be large.
function preview(value: unknown, depth = 0): unknown {
    if (typeof value === "string") return value.length > 160 ? value.slice(0, 160) + "…" : value;
    if (typeof value === "number") return Number.isFinite(value) ? Number(value.toFixed(3)) : String(value);
    if (Array.isArray(value)) {
        if (depth >= 2) return `[${value.length} items]`;
        const result = value.slice(0, 6).map(item => preview(item, depth + 1));
        if (value.length > 6) result.push(`… ${value.length - 6} more`);
        return result;
    }
    if (value && typeof value === "object") {
        const entries = Object.entries(value);
        if (depth >= 2) return `{${entries.length} entries}`;
        const result = Object.fromEntries(entries.slice(0, 6).map(([key, item]) => [key, preview(item, depth + 1)]));
        if (entries.length > 6) result["…"] = `${entries.length - 6} more entries`;
        return result;
    }
    return value;
}
function format(value: unknown): string {
    if (value === null || value === undefined) return "None";
    if (typeof value === "boolean") return value ? "True" : "False";
    return JSON.stringify(preview(value));
}

function render({ model, el }: RenderProps<InspectorModel>) {
    const container = document.createElement("div");
    container.className = "ipyannote-trait-inspector";
    function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", cls = "") {
        const node = document.createElement(tag);
        node.className = cls;
        node.textContent = text;
        return node;
    }
    function notebook(note: string) {
        const tag = element("span", "", "trait-notebook");
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 32 36");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = '<path fill="#f37726" d="M2 14C6 1 26 1 30 14C23 7 9 7 2 14M2 22C9 29 23 29 30 22C26 35 6 35 2 22"/><g fill="#929292"><circle cx="24" cy="3" r="2.5"/><circle cx="5" cy="5" r="1.7"/><circle cx="8" cy="32" r="3"/></g>';
        const message = "Changing this value only works in a live Jupyter notebook. " + note;
        tag.tabIndex = 0;
        tag.setAttribute("role", "img");
        tag.setAttribute("aria-label", message);
        tag.append(svg, element("span", message, "trait-tooltip"));
        return tag;
    }

    // Serialize the complete value only on demand, especially for audio.
    function expandablePreview(row: Row, value: HTMLElement) {
        const panel = element("pre", "", "trait-full-value");
        panel.tabIndex = 0;
        panel.setAttribute("aria-label", "Full value of " + (row.title ?? row.name));
        const wrapper = element("div", "", "trait-preview-wrapper");
        wrapper.append(value, panel);
        wrapper.tabIndex = 0;
        wrapper.setAttribute("aria-label", "Live value of " + (row.title ?? row.name));
        let abbreviated = false;
        const show = () => {
            if (row.editor?.kind !== "colors" && !abbreviated && value.scrollWidth <= value.clientWidth) return;
            const current = model.get(row.field);
            panel.textContent = typeof current === "string" ? current : JSON.stringify(current, null, 2);
            panel.classList.toggle("above", wrapper.getBoundingClientRect().bottom > window.innerHeight / 2);
            panel.hidden = false;
        };
        const hide = () => {
            panel.hidden = true;
            panel.textContent = "";
        };
        hide();
        wrapper.onmouseenter = show;
        wrapper.onmouseleave = () => { if (!wrapper.contains(document.activeElement)) hide(); };
        wrapper.addEventListener("focusin", event => { if (event.target === wrapper) show(); });
        wrapper.addEventListener("focusout", event => { if (!wrapper.contains(event.relatedTarget as Node | null)) hide(); });
        wrapper.onkeydown = event => {
            if (event.key === "Escape") {
                wrapper.focus();
                hide();
            }
        };
        return {
            wrapper,
            update(displayed: string) {
                if (row.editor?.kind !== "colors") value.textContent = displayed;
                abbreviated = displayed.includes("…") || /\[\d+ items\]|\{\d+ entries\}/.test(displayed);
                if (!panel.hidden) show();
            },
        };
    }

    function editor(row: Row, live: HTMLElement, section: HTMLElement, value: HTMLElement) {
        const config = row.editor;
        if (!config || row.read_only) return () => {};
        const field = (name: string) => model.get("rows").find(item => item.name === name)?.field;
        const read = (name: string) => model.get(field(name) ?? "");
        const write = (name: string, next: unknown) => {
            const key = field(name);
            if (key) model.set(key, next);
        };
        const commit = (next: unknown) => {
            if (row.name === "active_segment_id") {
                const segments = (read("segments") ?? []) as {id: string; active: boolean}[];
                write("segments", segments.map(segment => ({...segment, active: segment.id === next})));
            }
            model.set(row.field, next);
            model.save_changes();
        };
        const name = "Edit " + (row.title ?? row.name);
        if (config.kind === "toggle" || config.kind === "number") {
            const input = element("input");
            input.setAttribute("aria-label", name);
            const toggle = config.kind === "toggle";
            input.type = toggle ? "checkbox" : "number";
            if (!toggle) {
                input.required = true;
                input.step = "any";
                if (config.min != null) input.min = String(config.min);
                if (config.max != null) input.max = String(config.max);
                if (["Integer", "Int", "CInt"].includes(row.type)) input.step = "1";
            }
            const sync = () => {
                if (toggle) input.checked = Boolean(model.get(row.field));
                else if (document.activeElement !== input) input.value = format(model.get(row.field));
            };
            input.onchange = () => {
                if (input.reportValidity()) commit(toggle ? input.checked : input.valueAsNumber);
            };
            input.onkeydown = event => {
                if (!toggle && event.key === "Enter" && input.reportValidity()) input.blur();
            };
            input.onblur = sync;
            live.append(input);
            return sync;
        }
        if (config.kind === "choice") {
            const select = element("select");
            select.setAttribute("aria-label", name);
            live.append(select);
            let choices: unknown[] = [];
            const sync = () => {
                const source = config.source && read(config.source);
                if (config.source === "labels") choices = [null, ...Object.keys(source ?? {})];
                else if (config.source === "segments") choices = [null, ...((source ?? []) as {id:string}[]).map(s => s.id)];
                else choices = config.values ?? (source as number[]) ?? [];
                select.replaceChildren(...choices.map(choice => element("option", String(choice ?? "None"))));
                select.selectedIndex = choices.indexOf(model.get(row.field));
            };
            select.onchange = () => commit(choices[select.selectedIndex]);
            const dependency = config.source && field(config.source);
            if (dependency) {
                model.on(`change:${dependency}`, sync);
                cleanups.push(() => model.off(`change:${dependency}`, sync));
            }
            return sync;
        }
        if (config.kind === "colors") {
            value.classList.add("trait-palette");
            return () => {
                const colors = model.get(row.field) as Record<string, string>;
                value.replaceChildren("{");
                Object.entries(colors).forEach(([label, color], index) => {
                    if (index) value.append(", ");
                    const item = element("label", JSON.stringify(label) + ": ");
                    const input = element("input");
                    input.type = "color";
                    input.setAttribute("aria-label", "Edit color for " + label);
                    input.value = color;
                    input.onchange = () => commit({...colors, [label]: input.value});
                    item.append(input);
                    value.append(item);
                });
                value.append("}");
            };
        }
        const panel = element("details", "", "trait-json");
        const text = element("textarea");
        text.setAttribute("aria-label", name);
        text.spellcheck = false;
        const error = element("p");
        error.setAttribute("role", "alert");
        const apply = element("button", "Apply");
        const cancel = element("button", "Cancel");
        apply.type = cancel.type = "button";
        panel.append(element("summary", "Edit JSON"), text, apply, cancel, error);
        section.append(panel);
        let original: unknown;
        panel.ontoggle = () => {
            if (!panel.open) return;
            original = model.get(row.field);
            text.value = JSON.stringify(original, null, 2);
            error.textContent = "";
        };
        cancel.onclick = () => { panel.open = false; };
        apply.onclick = () => {
            try {
                if (original !== model.get(row.field)) throw Error("The widget changed. Close and reopen the editor to see its latest value.");
                const next = JSON.parse(text.value);
                const finite = (n: unknown) => typeof n === "number" && Number.isFinite(n);
                if (row.name === "time_series") {
                    if (!next || Array.isArray(next) || typeof next !== "object" || !Object.keys(next).length ||
                        !Object.values(next).every(a => Array.isArray(a) && a.length && a.every(n => n === null || (finite(n) && n >= 0 && n <= 1))))
                        throw Error("Use named arrays of scores from 0 to 1, with null for missing samples.");
                } else if (!Array.isArray(next)) throw Error("Enter a JSON array.");
                else if (row.name === "allowed_speed_rates") {
                    if (!next.includes(read("playback_rate")) || !next.every(n => finite(n) && n > 0 && n <= 4))
                        throw Error("Use positive speeds up to 4 and include the current speed.");
                } else if (row.name === "markers") {
                    next.forEach((m, i) => {
                        if (!m || !finite(m.time) || m.time < 0 || m.time > (config.max ?? Infinity)) throw Error("Use marker times within the recording.");
                        m.id ??= "marker-" + i;
                        m.color ??= "#e11d48";
                        m.label ??= "";
                        if (![m.id, m.color, m.label].every(v => typeof v === "string")) throw Error("Use strings for id, color and label.");
                    });
                } else {
                    const segments = row.name === "segments";
                    const ids = new Set();
                    next.forEach((item, i) => {
                        if (!item || !finite(item.start) || !finite(item.end) || item.start < 0 || item.end <= item.start || item.end > (config.max ?? Infinity))
                            throw Error("Use increasing start and end times within the recording.");
                        if (segments) {
                            item.id ??= "segment-" + i;
                            if (typeof item.id !== "string" || ids.has(item.id) || typeof item.label !== "string")
                                throw Error("Each segment needs a unique string id and a label.");
                            ids.add(item.id);
                            item.active = item.id === read("active_segment_id");
                        } else if (typeof item.text !== "string" || typeof item.speaker !== "string")
                            throw Error("Include text and speaker strings for each transcript entry.");
                    });
                    if (segments && !ids.has(read("active_segment_id"))) write("active_segment_id", null);
                }
                commit(next);
                panel.open = false;
            } catch (e) { error.textContent = String(e); }
        };
        return () => {};
    }
    let cleanups: (() => void)[] = [];
    function appendKeys(target: HTMLElement, instruction: string, device: string) {
        // Only render keycaps. Keep all other instruction text literal.
        instruction.split(/<kbd>([^<>]+)<\/kbd>/g).forEach((part, index) => {
            if (index % 2 === 0) {
                target.append(part);
                return;
            }
            const key = element("kbd", part);
            if (device === "Gamepad" && (part === "left stick" || part === "right stick")) {
                key.title = part;
                key.setAttribute("role", "img");
                key.setAttribute("aria-label", part);
                key.className = part === "left stick" ? "stick-left" : "stick-right";
                key.replaceChildren(element("span", "🕹️"), element("span", "🕹️"));
            }
            target.append(key);
        });
    }

    function draw() {
        cleanups.forEach(cleanup => cleanup());
        cleanups = [];
        container.replaceChildren();
        for (const row of model.get("rows")) {
            const section = element("section");
            section.dataset.trait = row.name;
            const title = element("h3");
            title.append(element("code", row.title ?? row.name), element("small", row.type));
            const header = element("div", "", "trait-header");
            const live = element("div", "", "trait-live-value");
            const value = element("span", "", "trait-preview");
            live.append(element("strong", "Live value"));
            if (!row.editor && row.availability) live.append(notebook(row.availability));
            const separator = element("span", "", "trait-separator");
            separator.setAttribute("aria-hidden", "true");
            live.append(separator);
            if (row.editor?.kind === "colors") live.classList.add("trait-colors");
            const previewControl = !row.editor || ["json", "colors", "toggle"].includes(row.editor.kind)
                ? expandablePreview(row, value) : null;
            if (previewControl) live.append(previewControl.wrapper);
            header.append(title, live);
            section.append(header);
            if (row.description) section.append(element("p", row.description));
            const sample = row.example ? element("details") : null;
            if (sample) {
                sample.append(element("summary", "Example value"), element("pre", row.example));
                section.append(sample);
            }
            for (const [device, instruction] of Object.entries(row.interactions ?? {})) {
                const tip = element("p", "", "trait-tip");
                if (device === "Gamepad") tip.classList.add("trait-gamepad");
                const icon = deviceIcons.get(device);
                const label = element("strong", icon ?? device);
                if (icon !== undefined) {
                    label.title = device;
                    label.setAttribute("role", "img");
                    label.setAttribute("aria-label", device);
                }
                tip.append(label);
                if (instruction.includes("\n")) {
                    const bindings = element("span", "", "trait-bindings");
                    for (const line of instruction.split("\n")) {
                        const [keys, action] = line.split(" — ");
                        const [base, modifier] = keys.split(" + ");
                        const binding = element("span", "", "shortcut-row");
                        const input = element("span");
                        const extra = element("span");
                        appendKeys(input, base, device);
                        if (modifier) appendKeys(extra, "+ " + modifier, device);
                        binding.append(input, extra, element("span", action));
                        bindings.append(binding);
                    }
                    tip.append(bindings);
                } else {
                    appendKeys(tip, instruction, device);
                }
                section.append(tip);
            }
            const refreshEditor = editor(row, live, section, value);
            container.append(section);
            let pending = 0;
            const update = () => {
                const current = model.get(row.field);
                const displayed = format(current);
                previewControl?.update(displayed);
                refreshEditor();
                if (sample) {
                    const empty = current == null || current === "" || displayed === "[]" || displayed === "{}";
                    sample.hidden = !empty && !displayed.includes("…");
                }
            };
            const schedule = () => {
                if (!pending) pending = requestAnimationFrame(() => { pending = 0; update(); });
            };
            update();
            model.on(`change:${row.field}`, schedule);
            cleanups.push(() => {
                model.off(`change:${row.field}`, schedule);
                if (pending) cancelAnimationFrame(pending);
            });
        }
    }
    draw();
    model.on("change:rows", draw);
    el.append(container);
    return () => {
        cleanups.forEach(cleanup => cleanup());
        model.off("change:rows", draw);
        container.remove();
    };
}
export default { render };
