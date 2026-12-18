Compare reference and hypothesis diarization with colored error regions.

## Live example

```python
from ipyannote import sample
from pyannote.core import Annotation, Segment

audio = sample.AUDIO
diarization = sample.DIARIZATION
annotation = Annotation()
for track, turn in enumerate(diarization):
    annotation[Segment(turn["start"], turn["end"]), track] = turn["speaker"]

from ipyannote.apps import IDiarizationErrorRate
hypothesis = annotation.copy()

# Miss a complete turn from SPEAKER_00.
del hypothesis[Segment(6.925, 9.465)]

# Report SPEAKER_01 talking over SPEAKER_00 during a solo turn.
hypothesis[Segment(20., 22.), "extra"] = "SPEAKER_01"

# Attribute a complete turn from SPEAKER_01 to SPEAKER_00.
turn = Segment(25.225, 26.605)
track, = hypothesis.get_tracks(turn)
hypothesis[turn, track] = "SPEAKER_00"
```

```python
view = IDiarizationErrorRate(audio, reference=annotation, hypothesis=hypothesis)
view
```

Download the runnable notebook: ../notebooks/der.ipynb


## Usage

```python
from ipyannote.apps import IDiarizationErrorRate

IDiarizationErrorRate(
    audio: str,
    reference: pyannote.core.annotation.Annotation,
    hypothesis: pyannote.core.annotation.Annotation,
    permutation_invariant: bool = False,
)
```

Reference and hypothesis must be pyannote.core Annotation objects. Set `permutation_invariant=True` when hypothesis speaker names are arbitrary and should be matched to the reference before comparison.

The view includes reference, hypothesis, and error waveforms. Error colors distinguish false alarm, missed detection, and speaker confusion. The example uses the Precision-3 diarization as its reference and introduces three errors in a copy:

| Time (seconds) | Error | What to listen for |
| --- | --- | --- |
| 6.925–9.465 | Missed detection | SPEAKER_00 speaks, but the hypothesis shows silence. |
| 20.000–22.000 | False alarm | Only SPEAKER_00 speaks. The hypothesis adds SPEAKER_01 as a second voice. |
| 25.225–26.605 | Speaker confusion | SPEAKER_01 speaks. The hypothesis assigns the entire turn to SPEAKER_00. |

**Static export limitation:** the application uses Python observers for global transport and mutually exclusive playback. Those do not run here. Click and focus an individual waveform, then use <kbd>Space</kbd> to play it. Stop it before playing another. Seeking and linked navigation remain browser-side. Use a notebook for the full transport behavior.

### Parameters

<dl class="parameter-list"><dt><code>audio</code> <span class="parameter-type">path or audio mapping</span><span class="parameter-default">Required</span></dt><dd><p>Audio to display. Use a WAV filename or <code>Path</code>, or a mapping with a CPU <code>torch.Tensor</code> under <code>waveform</code> (channels × samples) and an integer <code>sample_rate</code>. All annotation timestamps refer to the start of this audio. See <a href="audio.html">audio formats</a> for details.</p><p class="parameter-example"><span>Example value</span> <code>sample.AUDIO</code></p></dd><dt><code>reference</code> <span class="parameter-type">pyannote.core.Annotation</span><span class="parameter-default">Required</span></dt><dd><p>Ground-truth speaker turns. Segment boundaries are in seconds. Create an Annotation and assign a speaker to each Segment; the example above shows how to do this with <code>sample.DIARIZATION</code>.</p><p class="parameter-example"><span>Example value</span> <code>Annotation.from_records([(Segment(0.1, 2.7), &quot;turn-0&quot;, &quot;SPEAKER_00&quot;)])</code></p></dd><dt><code>hypothesis</code> <span class="parameter-type">pyannote.core.Annotation</span><span class="parameter-default">Required</span></dt><dd><p>Predicted speaker turns to compare with the reference. Must use the same recording and time origin. The viewer highlights missed speech, false alarms, and speaker confusion.</p><p class="parameter-example"><span>Example value</span> <code>Annotation.from_records([(Segment(0.1, 2.7), &quot;turn-0&quot;, &quot;SPEAKER_01&quot;)])</code></p></dd><dt><code>permutation_invariant</code> <span class="parameter-type">bool</span><span class="parameter-default">Optional · default: <code>False</code></span></dt><dd><p>Match hypothesis speaker names to reference speakers before computing errors. Use <code>True</code> when the two annotations use arbitrary, unrelated speaker IDs; use <code>False</code> when names already identify the same speakers.</p><p class="parameter-example"><span>Example value</span> <code>True</code></p></dd></dl>

