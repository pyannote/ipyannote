## A widget is blank

In a notebook, verify anywidget and ipywidgets are installed in the kernel environment, then restart the kernel. In static HTML, check that CDN scripts are allowed and that the exported state includes every referenced model and link. The live examples here display a loading message and a network hint if rendering takes too long.

## Playback does not start

Browsers normally require a user gesture before playing audio. Click the play control or focus the Waveform and press <kbd>Space</kbd>. A Controls widget alone cannot play anything: connect its `playing` and `playback_rate` traits to a Waveform with `js_sync`.

## Gamepad input is missing

**ipyannote supports gamepad input only in Google Chrome.**

Open the [gamepad tester](shortcuts.html#gamepad-layout) in Chrome and press a controller button with the tab active.

- **Waiting for a controller** — Check the USB cable or Bluetooth pairing, reconnect the controller and reload the page.
- **Connected** — Open the [Waveform demo](waveform.html), click the first colored region and press the right shoulder button. The next region should become active.

## Cursors do not line up

Call `sync_views` on the whole group. Check that all `Waveform` widgets have the same duration and that each `TimeSeries` has the correct `offset` and `duration`. If you want the same event to appear under each cursor, check that its timestamps match across recordings.

`HTranscript` sizes words by their text width. The active word follows the playhead, but its position on screen can differ from the waveform cursor.

## A probability plot is saturated

TimeSeries expects values on a 0–1 scale. The scores in `sample.PROBABILITIES` already use that scale. If you use a raw pyannoteAI response instead, divide its 0–100 probabilities by 100. Use the sampling interval, not a duration guessed from the last speaker turn.

## Non-WAV audio fails

The core Waveform loader uses torchcodec for non-WAV files. Run `uv add ipyannote --extra io` and install compatible versions of FFmpeg and PyTorch. Converting the input to WAV is the most portable option.

## A static page ignores my Python callback

Static widget export preserves JavaScript frontend behavior and links. It does not execute Python callbacks, `observe` handlers, `sync`, or `exclusive_sync`. Export precomputed results or provide a Python runtime for those features.

## Edits disappear on reload

The documentation examples keep edits in browser memory. In a live notebook, retrieve `waveform.annotation` or `waveform.segments` and explicitly save the result. A static export does not persist changes back to your source data.
