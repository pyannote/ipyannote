**ipyannote** is a Python library for visualizing and editing audio annotations in Jupyter notebooks. The **i** in *ipyannote* stands for **interactive**. You can listen to a recording, click a word to hear it again, or drag the edge of a speaker turn to adjust its timing.

At [pyannoteAI](https://www.pyannote.ai/), we originally built ipyannote for our own team. We wanted to check speaker turns and transcripts against the audio without leaving our notebooks. We’re now sharing the library with the community so you can use the same tools and adapt them to your own work.

The best way to get to know ipyannote is to build something with it. In this introductory tutorial, you’ll learn how to combine widgets and keep them in sync as you recreate the built-in `ITranscription` app in your own notebook.

We’ll use a 30-second conversation between two people. Your app will display a **speaker-attributed transcript**, so you can see who said each word and when.

Let’s try the finished app first. Press play, then click a word in the transcript. Where does playback resume? Watch how the highlighted word and the cursor on the waveform move together.

<!-- live -->
```python
from ipyannote import sample
from ipyannote.apps import ITranscription

ITranscription(sample.AUDIO, sample.WORDS, sample.DIARIZATION)
```

To learn how to use your own recordings and transcripts, see the [ITranscription guide](itranscription.html).

What makes that interaction possible? The waveform and the transcript are two separate widgets. We’ll build them one at a time, then **synchronize** them so that changing the playback position in one updates the other.

You can experiment right here or [download the walkthrough notebook](notebooks/introduction.ipynb) and follow along in Jupyter. Once you’ve [installed ipyannote](installation.html), you have everything you need. The [sample recording, speaker turns, and timed words](audio.html#bundled-sample) come with the library.

## Build the transcription app

We’ll start with just the audio. Each of the next six cells runs on its own, so you can go back and compare any two steps.

### 1. Play the audio

`sample.AUDIO` gives you the path to the recording. Pass it to `Waveform` and leave the widget on the last line of the cell. When you run the cell, Jupyter displays the widget right below your code.

<!-- live -->
```python
from ipyannote import Waveform, sample

# sample.AUDIO is a path like Path(".../ipyannote/sample/excerpt.wav")
Waveform(sample.AUDIO)
```

Click the waveform so it receives your keystrokes. Press <kbd>Space</kbd> to play and again to pause. Can you hear where the second speaker comes in?

Want to mark that moment on the recording? The [Waveform widget page](waveform.html) shows you how to add a marker at a specific time.

### 2. See who spoke when

The task of figuring out **who spoke when** is called *speaker diarization*. We’ve already done that work for this recording. To learn how to diarize your own audio, see the [pyannoteAI API documentation](https://docs.pyannote.ai/).

Each entry in `sample.DIARIZATION` gives you a speaker, a start time, and an end time. Let’s pass those turns to the waveform through its `annotation` argument.

<!-- live -->
```python
from ipyannote import Waveform, sample

# sample.DIARIZATION starts with
# [{"start": 0.125, "end": 2.745, "speaker": "SPEAKER_00"}, ...]
Waveform(sample.AUDIO, annotation=sample.DIARIZATION)
```

Each colored region represents a speaker turn. The waveform picks the colors for us. Look near 13 seconds and listen again. Can you hear both speakers where the regions overlap?

### 3. Add the words

Now we know who spoke when. What did they say? `HTranscript` displays the timed words in `sample.WORDS` in a horizontal row. We’ll use [`VBox`](https://ipywidgets.readthedocs.io/en/stable/examples/Widget%20List.html#VBox) to stack the transcript below the waveform.

Before you try it, make a prediction. If you click **Tuesday** in the transcript, will the cursor on the waveform move?

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import HTranscript, Waveform, sample

waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION)
# sample.WORDS starts with
# [{"start": 0.125, "end": 0.205, "speaker": "SPEAKER_00", "text": "So"}, ...]
transcript = HTranscript(sample.WORDS)
VBox([waveform, transcript])
```

The word lights up, but the cursor stays put. `VBox` takes care of the layout. Each widget still keeps track of its own position in the recording through a value called `current_time`.

The HTranscript guide also shows how to display [one row per speaker](htranscript.html#one-row-per-speaker).

### 4. Synchronize the playheads

Let’s link those two `current_time` values. Look for the new line just above `VBox`, then click **Tuesday** in this version.

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import HTranscript, Waveform, sample
from ipyannote.utils.sync import sync_views

waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION)
transcript = HTranscript(sample.WORDS)
sync_views(waveform, transcript)
VBox([waveform, transcript])
```

This time the cursor jumps to the start of the word. Now try the reverse. Click farther along the waveform and watch the transcript scroll to the corresponding word. That’s what `sync_views` gives us with one call.

### 5. Share speaker colors

Suppose you want the first speaker to appear in green and the second in purple. Where should you define those colors? We can put them in a single `Labels` widget and pass that same widget to both views.

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import HTranscript, Labels, Waveform, sample
from ipyannote.utils.sync import sync_views

labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
transcript = HTranscript(sample.WORDS, labels=labels)
sync_views(waveform, transcript)
VBox([waveform, transcript, labels])
```

Notice that `labels` also appears in the last line. That’s what makes the speaker buttons visible. In your notebook, try changing the first color to `"#2563eb"` and rerunning the cell. Look for the change in all three widgets.

How can you tell which speaker someone selected? The [Labels widget page](labels.html) lets you watch `active_label` change as you click the buttons.

### 6. Add playback controls

We can already play the recording with <kbd>Space</kbd>. Let’s give our listener a play button, a clock, and a speed selector too.

Add `Controls` to `sync_views` so the clock follows the playhead. The play button and speed selector control two more values, `playing` and `playback_rate`. We’ll link those to the waveform with `js_sync`, then use [`HBox`](https://ipywidgets.readthedocs.io/en/stable/examples/Widget%20List.html#HBox) to put the controls beside the speaker buttons.

<!-- live -->
```python
from ipywidgets import HBox, VBox
from ipyannote import Controls, HTranscript, Labels, Waveform, sample
from ipyannote.utils.sync import js_sync, sync_views

labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
transcript = HTranscript(sample.WORDS, labels=labels)
controls = Controls()

sync_views(controls, waveform, transcript)
js_sync(controls, waveform, ["playing", "playback_rate"])
VBox([waveform, transcript, HBox([controls, labels])])
```

Voilà! Set the speed to 0.5×, press play, and click a word. You’ve just built the app you tried at the top of the page. You can now use `ITranscription` when you want the whole app or choose individual widgets when you want a different layout.

To choose which speeds appear in the menu or learn how to jump to a timestamp, visit the [Controls widget page](controls.html).

## Build an annotation editor

Imagine you’re checking the speaker turns and you spot a mistake. How would you correct it and use the result in your Python code? Let’s start with the built-in editor, then build our own version that keeps a running total of how long each person speaks.

### 1. Correct a speaker turn

You’ll recognize three familiar widgets in `IAnnotation`. Try dragging the right edge of the first region to shorten it. To change who spoke, select a speaker button and click a region. You can explore the other [editing shortcuts](shortcuts.html) later.

<!-- live -->
```python
from ipyannote import IAnnotation, Labels, sample

labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
editor = IAnnotation(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
editor
```

To learn which annotation formats you can pass to the editor, see the [IAnnotation guide](annotation.html).

### 2. Read your edits in Python

**For this step, switch to a live Jupyter notebook.** Edits you make on this page stay in your browser. Run the editor cell above in Jupyter and shorten the first turn there. Then run the next cell to read the corrected turns from `editor.annotation` as a [`pyannote.core.Annotation`](https://github.com/pyannote/pyannote-core).

```python
edited = editor.annotation
total = 0.0
for segment, track, speaker in edited.itertracks(yield_label=True):
    print(f"{segment.start:5.2f}–{segment.end:5.2f} s  {speaker}")
    total += segment.duration
print(f"Total speech duration: {total:.1f} s")
```

Check the end time on the first line. Does it match your edit? Move the boundary again and rerun just the cell that prints the timings. Each time you read `editor.annotation`, you get a fresh snapshot. The total counts both speakers during overlapping speech.

### 3. Build the editor from its parts

Can we get Python to update the total every time we edit a turn? To do that, we’ll need access to the waveform itself. Start with the transcription app you built earlier and leave out the transcript. This gives us a fresh editor with a variable called `waveform` that we can use in the next cell.

<!-- live -->
```python
from ipywidgets import HBox, VBox
from ipyannote import Controls, Labels, Waveform, sample
from ipyannote.utils.sync import js_sync, sync_views

labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
controls = Controls()
sync_views(controls, waveform)
js_sync(controls, waveform, ["playing", "playback_rate"])
VBox([waveform, HBox([controls, labels])])
```

### 4. Watch the totals change

**In Jupyter**, run the previous cell and then this one. The waveform stores its editable turns in `segments`. Calling `observe` asks Jupyter to run our function whenever that list changes. Inside the function, `change["new"]` contains the updated turns.

This time we’ll add up speech duration separately for each speaker. We’ll display the totals in an ipywidgets [`Label`](https://ipywidgets.readthedocs.io/en/stable/examples/Widget%20List.html#Label), a simple text widget.

```python
from collections import Counter
from ipywidgets import Label

totals = Label()

def update_totals(change):
    seconds = Counter()
    for turn in change["new"]:
        seconds[turn["label"]] += turn["end"] - turn["start"]
    totals.value = " · ".join(
        f"{speaker}: {duration:.1f} s" for speaker, duration in sorted(seconds.items())
    )

update_totals({"new": waveform.segments})
waveform.observe(update_totals, names="segments")
totals
```

Try two edits without rerunning any code. First, shorten a turn and watch one speaker’s total drop. Then assign a turn to the other speaker. How do the two totals change? Their sum should stay the same when only the speaker changes.

When you’re done, run `waveform.unobserve(update_totals, names="segments")` to stop listening. See [Respond to edits in Python](observe.html) to learn how to keep a history of corrections and restore an earlier version.

## Explore further

<div class="cards">
<a href="widgets.html"><b>Widgets</b><span>Inspect live values and try editing them.</span></a>
<a href="applications.html"><b>Applications</b><span>Try the built-in apps.</span></a>
<a href="synchronization.html"><b>Link more views</b><span>Share a playhead, zoom level or time axis.</span></a>
<a href="embedding.html"><b>Publish an interactive page</b><span>Export browser interactions without a Python server.</span></a>
</div>
