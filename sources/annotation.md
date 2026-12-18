A ready-made annotation editor combining a Waveform, Controls, and Labels.

## Live example

```python
from ipyannote import sample
from pyannote.core import Annotation, Segment
from ipyannote import IAnnotation, Labels

audio = sample.AUDIO
diarization = sample.DIARIZATION
annotation = Annotation()
for track, turn in enumerate(diarization):
    annotation[Segment(turn["start"], turn["end"]), track] = turn["speaker"]
labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})

from ipyannote import IAnnotation
```

```python
view = IAnnotation(audio, annotation=annotation, labels=labels)
view
```

Download the runnable notebook: ../notebooks/annotation.ipynb


## Usage

```python
from ipyannote import IAnnotation

IAnnotation(
    audio: str,
    annotation: pyannote.core.annotation.Annotation | list[dict] | None = None,
    labels: ipyannote.blocks.labels.Labels | None = None,
)
```

Use IAnnotation when you want a compact audio annotation workflow without wiring each block yourself. Pass audio and an Annotation or timed segment list. `labels` is optional.

```python
from ipyannote import sample, IAnnotation

editor = IAnnotation(sample.AUDIO, annotation=sample.DIARIZATION)
# After editing in a live notebook:
updated = editor.annotation
```

### Parameters

<dl class="parameter-list"><dt><code>audio</code> <span class="parameter-type">path or audio mapping</span><span class="parameter-default">Required</span></dt><dd><p>Audio to display. Use a WAV filename or <code>Path</code>, or a mapping with a CPU <code>torch.Tensor</code> under <code>waveform</code> (channels × samples) and an integer <code>sample_rate</code>. All annotation timestamps refer to the start of this audio. See <a href="audio.html">audio formats</a> for details.</p><p class="parameter-example"><span>Example value</span> <code>sample.AUDIO</code></p></dd><dt><code>annotation</code> <span class="parameter-type">Annotation or list of segments</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Speaker turns to draw over the waveform. Each dictionary needs <code>start</code> and <code>end</code> in seconds and a <code>speaker</code> (or <code>label</code>); <code>id</code> is optional. A <code>pyannote.core.Annotation</code> is also accepted. Omit to start without regions.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 2.7, &quot;speaker&quot;: &quot;SPEAKER_00&quot;}]</code></p></dd><dt><code>labels</code> <span class="parameter-type">Labels widget or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Shared speaker names and colors. Pass the same <code>Labels</code> instance to several widgets to keep their colors consistent. Omit to create a label pool automatically; this parameter accepts a widget, not a color dictionary.</p><p class="parameter-example"><span>Example value</span> <code>Labels({&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;})</code></p></dd></dl>

