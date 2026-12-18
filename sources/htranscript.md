Display timed words or segments in a horizontal strip that follows playback.

```python
from ipyannote import sample

words = sample.WORDS
# [{"start": 0.125, "end": 0.205, "speaker": "SPEAKER_00", "text": "So"}, ...]

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
# SPEAKER_00 is green and SPEAKER_01 is purple.
```

```python
from ipyannote import HTranscript, Labels

widget = HTranscript(words, labels=Labels(colors))
widget
```

Download the runnable notebook: ../notebooks/htranscript.ipynb


## Usage

```python
from ipyannote import HTranscript

HTranscript(
    transcript: list[dict],
    labels: ipyannote.blocks.labels.Labels | None = None,
    width: str = '100%',
)
```

Each entry needs `start`, `end`, `speaker`, and `text`. Clicking a word updates `current_time`.

To compare two transcripts, see [Highlight word errors](#highlight-word-errors) for the optional `status` and `source` fields.

The strip is laid out by word width, not by elapsed time. It synchronizes the active word rather than aligning its pixels with a waveform. `scroll_left` is a pixel position; use `js_sync` to link that trait between aligned transcript rows.

### Parameters

<dl class="parameter-list"><dt><code>transcript</code> <span class="parameter-type">list of dictionaries</span><span class="parameter-default">Required</span></dt><dd><p>Use timestamps at any level of detail. Each entry can represent a word, a phrase, or an entire speaker turn. Include <code>speaker</code>, <code>text</code>, and the <code>start</code> and <code>end</code> times in seconds.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 0.3, &quot;speaker&quot;: &quot;SPEAKER_00&quot;, &quot;text&quot;: &quot;Hello&quot;}]</code></p></dd><dt><code>labels</code> <span class="parameter-type">Labels widget or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Shared speaker names and colors. Pass the same <code>Labels</code> instance to several widgets to keep their colors consistent. Omit to create a label pool automatically; this parameter accepts a widget, not a color dictionary.</p><p class="parameter-example"><span>Example value</span> <code>Labels({&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;})</code></p></dd><dt><code>width</code> <span class="parameter-type">CSS size string</span><span class="parameter-default">Optional · default: <code>&#x27;100%&#x27;</code></span></dt><dd><p>Width of the horizontal transcript. Use a percentage to follow the container or a pixel value for a fixed width.</p><p class="parameter-example"><span>Example value</span> <code>&quot;600px&quot;</code></p></dd></dl>

### One row per speaker

Create one `HTranscript` for each speaker and give it only that speaker’s words. Share a `Labels` widget to keep the colors consistent, then use `sync_views` to link the playheads.

```python
from ipywidgets import VBox
from ipyannote import HTranscript, Labels, sample
from ipyannote.utils.sync import sync_views

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
labels = Labels(colors)
rows = []
for speaker in colors:
    words = [word for word in sample.WORDS if word["speaker"] == speaker]
    rows.append(HTranscript(words, labels=labels))

sync_views(*rows)
VBox(rows)
```

Click a word in either row. Both rows move to the same point in the recording. If the other speaker is silent at that moment, their row scrolls to the nearest word.

### Highlight word errors

Suppose someone said **“We really like red apples”** and a speech recognizer returned **“We like big apples too”**. Put the expected words in the top row (`source="reference"`) and the recognizer’s output in the bottom row (`source="hypothesis"`).

The `status` of each word controls the bar above it. The `source` tells the widget where to leave a gap.

| `status` | What you see |
| --- | --- |
| `correct` | “We”, “like” and “apples” appear in both rows without a bar. |
| `deletion` | An orange bar marks “really” in the reference. The recognizer missed it, so the bottom row has a gap. |
| `substitution` | Red bars mark “red” in the reference and “big” in the hypothesis. |
| `insertion` | A purple bar marks the extra “too” in the hypothesis. The top row has a gap. |

Click **red** in the top row. Notice how **big** becomes active at the same time in the bottom row.

```python
from ipywidgets import Label, VBox
from ipyannote import HTranscript
from ipyannote.utils.sync import js_sync

# Each column covers one second in this example.
alignment = [
    # reference, hypothesis, status
    ("We",       "We",       "correct"),
    ("really",   None,       "deletion"),
    ("like",     "like",     "correct"),
    ("red",      "big",      "substitution"),
    ("apples",   "apples",   "correct"),
    (None,       "too",      "insertion"),
]


def row(source):
    words = []
    for i, (ref, hyp, status) in enumerate(alignment):
        # Reuse the other word's width for a hidden gap.
        text = (ref or hyp) if source == "reference" else (hyp or ref)
        words.append(dict(start=i, end=i + 1, speaker="Alice",
                          text=text, status=status, source=source))
    return HTranscript(words)


reference = row("reference")
hypothesis = row("hypothesis")
js_sync(reference, hypothesis, ["current_time", "scroll_left"])
VBox([Label("Reference"), reference, Label("Hypothesis"), hypothesis])
```

For a single transcript, you can leave both fields out. With `source="N/A"`, the widget shows every word, including insertions and deletions. Omitting `status` has the same visual effect as `"correct"`.

`HTranscript` displays the alignment you supply. To align two transcripts and calculate the word error rate automatically, use the [Transcription errors app](wer.html).

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.current_time)  # Read the current value
widget.current_time = 10.0  # Move the playhead to 10 seconds
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**In this demo** The playhead follows the selected word. This transcript has no audio attached. **Mouse** Click a word to move to its start time.

Editable in the demo.

### `widget.labels` · Dict

Mapping from label names to CSS colors. This trait holds a dictionary, not the `Labels` widget accepted by constructors.

Example `{"SPEAKER_00": "#008b61"}`



Editable in the demo.

### `widget.scroll_left` · Float

Horizontal transcript scroll position in pixels, rather than seconds.

Example `120.0`

**Mouse** Scroll horizontally along the transcript.

Editable in the demo.

### `widget.transcript` · List

Timed entries with `start`, `end`, `speaker`, and `text`; optional `status` and `source` fields describe alignment results. Times are in seconds. Replace the list to update the transcript.

Example `[{"start": 1.0, "end": 1.4, "speaker": "SPEAKER_00", "text": "Hello"}]`



Editable in the demo.

### `widget.width` · Unicode

Horizontal transcript width as a CSS size, such as `"100%"` or `"600px"`.

Example `"100%"`



Editable in the demo.
