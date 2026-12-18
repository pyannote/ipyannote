// Convert any valid CSS color string to hex code
export function colorToHex(color: string): string {
    // Return directly if already hex format
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) {
        return color;
    }

    const temp = document.createElement("div");
    temp.style.color = color;
    document.body.appendChild(temp);
    const computed = getComputedStyle(temp).color;
    document.body.removeChild(temp);

    // computed is typically in format: rgb(r, g, b) or rgba(r, g, b, a)
    const match = computed.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);

    // If parsing fails, fall back to a safe default hex color
    if (!match) return "#000000";

    const r = parseInt(match[1], 10);
    const g = parseInt(match[2], 10);
    const b = parseInt(match[3], 10);
    return "#" + [r, g, b].map(x => x.toString(16).padStart(2, "0")).join("");
}

// Determine if the background color is light or dark
const normalizeHexColor = (hex: string): string | null => {
    const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(hex);
    if (!match) {
        return null;
    }

    let hexPart = match[1];
    if (hexPart.length === 3) {
        // Expand #RGB to #RRGGBB
        hexPart = hexPart
            .split("")
            .map((c) => c + c)
            .join("");
    }

    return "#" + hexPart;
};

export const isLightColor = (hex: string) => {
    const normalized = normalizeHexColor(hex);
    if (!normalized) {
        // For invalid colors, default to "dark" (matches previous behavior where NaN produced 0 luminance)
        return false;
    }

    // Convert normalized hex color (#RRGGBB) to RGB
    const rgb = parseInt(normalized.slice(1), 16);
    const r = (rgb >> 16) & 0xff;
    const g = (rgb >> 8) & 0xff;
    const b = rgb & 0xff;

    // Calculate luminance
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luminance > 128; // Light if luminance is greater than 128
};
