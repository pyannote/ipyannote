You can [synchronize](synchronization.html) different recordings as long as their `Waveform` widgets have the same duration. The playhead follows elapsed time, so 5 seconds in one recording corresponds to 5 seconds in the other.

Audio is loaded into memory and encoded for the browser. Large recordings increase both memory use and exported page size.

## Bundled sample

Import `sample` from `ipyannote` to use the same 30-second conversation as the tutorials. Try the examples here or [download the notebook](notebooks/audio.ipynb).

<!-- live -->
```python
from ipywidgets import VBox
from ipyannote import HTranscript, Labels, Waveform, sample
from ipyannote.utils.sync import sync_views

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
labels = Labels(colors)
waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)

# sample.WORDS[0] is one timed word.
# {"start": 0.125, "end": 0.205, "speaker": "SPEAKER_00", "text": "So"}
words = HTranscript(sample.WORDS, labels=labels)
sync_views(waveform, words)
VBox([waveform, words])
```

Click a word to move the playhead. The colors identify the same speakers in both rows.

The sample includes simplified Precision-3 results. You can also inspect the [WAV recording](assets/sample/excerpt.wav) and [results in JSON](assets/sample/metadata.json). All `start` and `end` times are **seconds from the start of the excerpt**. Speaker IDs match across all sections.

| Python expression | Contents |
| --- | --- |
| `sample.AUDIO` | Path to the bundled WAV recording. |
| `sample.DIARIZATION` | Speaker turns with `start`, `end`, and `speaker`. Overlapping turns represent simultaneous speech. |
| `sample.WORDS` | One entry per word: `start`, `end`, `speaker`, and `text`. |
| `sample.TRANSCRIPT` | The same transcript grouped into longer speaker turns, with the same four fields. |
| `sample.PROBABILITIES["step"]` | Seconds between samples: `0.02` (20 ms). Sample index `i` corresponds to time `i * step`. |
| `sample.PROBABILITIES["speakers"]` | A mapping from each speaker ID to their speech-probability array. |
| `sample.PROBABILITIES["speech"]` | Probability that anyone is speaking at each sample. |
| `sample.PROBABILITIES["overlap"]` | Probability of overlapping speech at each sample. |

All probability values are already on a **0–1 scale**, and each array contains 1,500 samples spanning 30 seconds. Do not divide them by 100. Unused API fields have been removed. Segments crossing the end of the excerpt are clipped to 30 seconds. The final word may be cut off in the audio.

## WAV files

Pass a filename or a `pathlib.Path` directly to `Waveform`. Click the waveform and press <kbd>Space</kbd> to play or pause.

<!-- live -->
```python
from ipyannote import Waveform, sample

Waveform(sample.AUDIO)
```

Core widgets first try `scipy.io.wavfile.read`. For other formats they fall back to `torchcodec.decoders.AudioDecoder`, available with `uv add ipyannote --extra io`.

On a `Waveform`, `widget.audio` is write-only. Assigning a new recording resets the annotations and markers and updates `widget.duration`. Read `widget.annotation` first if you want to keep your corrections.

## Preloaded audio

If you already have audio in memory, pass a dictionary with a `waveform` tensor and an integer `sample_rate`. The tensor must be on the CPU and have shape **channels × samples**. If it tracks gradients, call `tensor.detach().cpu()` first.

This example reads the mono sample into memory and adds a channel dimension. If PyTorch is unavailable, the example plays the same file directly.

<!-- live -->
```python
from scipy.io import wavfile
from ipyannote import Waveform, sample

try:
    import torch
except ImportError:
    audio = sample.AUDIO
else:
    rate, samples = wavfile.read(sample.AUDIO)
    waveform = torch.from_numpy(samples).unsqueeze(0)
    audio = {"waveform": waveform, "sample_rate": rate}

Waveform(audio)
```

## Annotation data

Pass a `pyannote.core.Annotation` or a list of dictionaries to `Waveform`. Each dictionary needs `start`, `end`, and either `speaker` or `label`. You can add an `id` to identify a region across edits.

Here are two turns from the sample. Both speakers talk at once just after 13 seconds. Click near the overlap and press <kbd>Space</kbd> to listen.

<!-- live -->
```python
from pyannote.core import Annotation, Segment
from ipyannote import Labels, Waveform, sample

annotation = Annotation()
annotation[Segment(9.845, 13.345), "turn-1"] = "SPEAKER_00"
annotation[Segment(13.065, 14.105), "turn-2"] = "SPEAKER_01"

colors = {"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}
Waveform(sample.AUDIO, annotation=annotation, labels=Labels(colors))
```

## Audio normalization

Waveform and Spectrogram cast audio to float32 and normalize by the maximum absolute amplitude before encoding. These views are for navigation and inspection. They are not calibrated loudness meters.
