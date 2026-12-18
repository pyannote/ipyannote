### One row per speaker

Create one `HTranscript` for each speaker and give it only that speaker’s words. Share a `Labels` widget to keep the colors consistent, then use `sync_views` to link the playheads.

<!-- live -->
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

<!-- live -->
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
