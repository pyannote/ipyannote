import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSync } from "esbuild";

// Load the TypeScript entry with the same bundler as the widget build.
const bundle = buildSync({
    entryPoints: ["js/timeline.ts"], bundle: true, write: false,
    format: "esm", loader: { ".css": "empty" },
});
const { tickOptions } = await import("data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64"));

test("a 30-second ruler always has a grid for one-second secondary labels", () => {
    assert.deepEqual(tickOptions(5, 1, 30), {
        primaryLabelInterval: 5, secondaryLabelInterval: 1, timeInterval: 1,
    });
});

test("both primary and secondary labels land on ticks", () => {
    assert.equal(tickOptions(5, 2, 30).timeInterval, 1);
    assert.equal(tickOptions(1.5, 0.6, 30).timeInterval, 0.3);
});

test("invalid or very dense grids fall back to adaptive spacing", () => {
    for (const interval of [0, -1, NaN, Infinity, 0.001, 0.01]) {
        assert.equal(tickOptions(5, interval, 3600).timeInterval, undefined);
    }
});
