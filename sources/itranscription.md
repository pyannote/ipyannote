A combined diarization waveform and horizontal transcript.

## Live example

```python
from ipyannote import sample
from pyannote.core import Annotation, Segment
from ipyannote import Labels

audio = sample.AUDIO
diarization = sample.DIARIZATION
annotation = Annotation()
for track, turn in enumerate(diarization):
    annotation[Segment(turn["start"], turn["end"]), track] = turn["speaker"]
words = sample.WORDS
labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})

from ipyannote.apps import ITranscription
```

```python
view = ITranscription(audio, transcription=words, diarization=annotation,
                      labels=labels)
view
```

Download the runnable notebook: ../notebooks/itranscription.ipynb


## Usage

```python
from ipyannote.apps import ITranscription

ITranscription(
    audio: str,
    transcription: list[dict],
    diarization: pyannote.core.annotation.Annotation | list[dict] | None = None,
    labels: ipyannote.blocks.labels.Labels | None = None,
)
```

Import ITranscription from `ipyannote.apps`. Pass timed transcript dictionaries through `transcription`. If `diarization` is omitted, transcript spans are also used as waveform regions.

It shares speaker colors and synchronizes the playhead, play/pause, and playback speed. Click words to seek, use the transport to play, or focus the waveform and press <kbd>Space</kbd>.

### Parameters

<dl class="parameter-list"><dt><code>audio</code> <span class="parameter-type">path or audio mapping</span><span class="parameter-default">Required</span></dt><dd><p>Audio to display. Use a WAV filename or <code>Path</code>, or a mapping with a CPU <code>torch.Tensor</code> under <code>waveform</code> (channels × samples) and an integer <code>sample_rate</code>. All annotation timestamps refer to the start of this audio. See <a href="audio.html">audio formats</a> for details.</p><p class="parameter-example"><span>Example value</span> <code>sample.AUDIO</code></p></dd><dt><code>transcription</code> <span class="parameter-type">list of dictionaries</span><span class="parameter-default">Required</span></dt><dd><p>Timed transcript entries with <code>start</code>, <code>end</code>, <code>speaker</code>, and <code>text</code>. Times are seconds. The viewer connects each entry to audio playback.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 0.3, &quot;speaker&quot;: &quot;SPEAKER_00&quot;, &quot;text&quot;: &quot;Hello&quot;}]</code></p></dd><dt><code>diarization</code> <span class="parameter-type">Annotation, list of segments, or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Speaker turns shown on the waveform. Pass an Annotation or dictionaries with <code>start</code>, <code>end</code>, and <code>speaker</code>. When omitted, the transcription entries also define the waveform regions.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 2.7, &quot;speaker&quot;: &quot;SPEAKER_00&quot;}]</code></p></dd><dt><code>labels</code> <span class="parameter-type">Labels widget or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Shared speaker names and colors. Pass the same <code>Labels</code> instance to several widgets to keep their colors consistent. Omit to create a label pool automatically; this parameter accepts a widget, not a color dictionary.</p><p class="parameter-example"><span>Example value</span> <code>Labels({&quot;SPEAKER_00&quot;: &quot;#008b61&quot;, &quot;SPEAKER_01&quot;: &quot;#7661c4&quot;})</code></p></dd></dl>

