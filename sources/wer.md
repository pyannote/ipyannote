Inspect aligned transcription errors with reference and hypothesis word strips.

## Live example

```python
from ipyannote import sample

audio = sample.AUDIO
words = sample.WORDS

from ipyannote.apps import IWordErrorRate

hypothesis = [dict(word) for word in words]
hypothesis[5]["text"] = "Thursday"  # Substitute "Thursday" for "Tuesday".
del hypothesis[2]  # Delete "like".
hypothesis.insert(1, {  # Insert "just" between "So" and "picture".
    "start": 0.21, "end": 0.36, "speaker": "SPEAKER_00", "text": "just",
})
```

```python
view = IWordErrorRate(audio, reference=words, hypothesis=hypothesis, variant="orc")
view
```

Download the runnable notebook: ../notebooks/wer.ipynb


## Usage

```python
from ipyannote.apps import IWordErrorRate

IWordErrorRate(
    audio: str,
    reference: list[dict],
    hypothesis: list[dict],
    variant: str = 'orc',
)
```

Run `uv add ipyannote --extra wer` to install meeteval. Reference and hypothesis use timed transcript dictionaries. `variant` selects the meeteval alignment, defaulting to `orc`; supported choices are determined by your installed meeteval version.

Compare the first few words in the two rows. The hypothesis adds “just” (insertion), skips “like” (deletion), and replaces “Tuesday” with “Thursday” (substitution).

Python computes the alignment and error counts when you run the example. You can play the audio and click words to navigate in the exported page.

### Parameters

<dl class="parameter-list"><dt><code>audio</code> <span class="parameter-type">path or audio mapping</span><span class="parameter-default">Required</span></dt><dd><p>Audio to display. Use a WAV filename or <code>Path</code>, or a mapping with a CPU <code>torch.Tensor</code> under <code>waveform</code> (channels × samples) and an integer <code>sample_rate</code>. All annotation timestamps refer to the start of this audio. See <a href="audio.html">audio formats</a> for details.</p><p class="parameter-example"><span>Example value</span> <code>sample.AUDIO</code></p></dd><dt><code>reference</code> <span class="parameter-type">list of timed transcript dictionaries</span><span class="parameter-default">Required</span></dt><dd><p>Ground-truth words or utterances, with <code>start</code>, <code>end</code>, <code>speaker</code>, and <code>text</code>. Times are in seconds and share the audio’s time origin.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 0.3, &quot;speaker&quot;: &quot;SPEAKER_00&quot;, &quot;text&quot;: &quot;Hello&quot;}]</code></p></dd><dt><code>hypothesis</code> <span class="parameter-type">list of timed transcript dictionaries</span><span class="parameter-default">Required</span></dt><dd><p>Predicted words or utterances, with the same fields as the reference. The viewer aligns the transcripts and marks insertions, deletions, and substitutions.</p><p class="parameter-example"><span>Example value</span> <code>[{&quot;start&quot;: 0.1, &quot;end&quot;: 0.3, &quot;speaker&quot;: &quot;SPEAKER_00&quot;, &quot;text&quot;: &quot;Hi&quot;}]</code></p></dd><dt><code>variant</code> <span class="parameter-type">str</span><span class="parameter-default">Optional · default: <code>&#x27;orc&#x27;</code></span></dt><dd><p>Word-error alignment strategy: <code>orc</code>, <code>tcorc</code>, <code>cp</code>, or <code>tcp</code>. <code>orc</code> allows optimal reassignment of reference utterances; <code>cp</code> matches concatenated speaker transcripts. The <code>t</code> variants also constrain alignment using timestamps. Install meeteval with <code>uv add ipyannote --extra wer</code>.</p><p class="parameter-example"><span>Example value</span> <code>&quot;orc&quot;</code></p></dd></dl>

