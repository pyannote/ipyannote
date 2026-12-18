import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { buildSync } from "esbuild";

const bundle = buildSync({
    entryPoints: ["js/sync.ts"], bundle: true, write: false, format: "esm",
});
const { bindCurrentTimeSync } = await import("data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64"));

test("playback accepts external seeks without echoing its own updates", () => {
    const player = new EventEmitter();
    const model = new EventEmitter();
    const seeks = [];
    let position = 0;
    let playing = false;
    player.isPlaying = () => playing;
    player.getCurrentTime = () => 0;
    player.setTime = value => seeks.push(value);
    model.get = () => position;
    model.set = (key, value) => {
        position = value;
        model.emit("change:" + key);
    };
    model.save_changes = () => {};

    bindCurrentTimeSync(player, model, { offset: 10 });
    player.emit("timeupdate", 2);
    assert.equal(position, 12);
    assert.deepEqual(seeks, []);

    playing = true;
    model.set("current_time", 15);
    assert.deepEqual(seeks, [5]);
});
