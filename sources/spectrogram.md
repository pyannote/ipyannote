Inspect the frequency content of the same recording while navigating its waveform.

```python
from ipyannote import sample

audio = sample.AUDIO
# The first 30 seconds of the conversation.
```

```python
from ipyannote.blocks.spectrogram import Spectrogram

widget = Spectrogram(audio, height=180, fft_samples=512,
                     max_freq=8000, scale="linear")
widget
```

Download the runnable notebook: ../notebooks/spectrogram.ipynb


## Usage

```python
from ipyannote.blocks.spectrogram import Spectrogram

Spectrogram(
    audio: Union[str, pathlib._local.Path, Mapping, NoneType] = None,
    height: int | None = None,
    display_labels: bool = True,
    split_channels: bool = False,
    fft_samples: int = 1024,
    min_freq: int = 0,
    max_freq: int = 8000,
    scale: str = 'mel',
    window_func: str = 'hann',
    **kwargs,
)
```

Import Spectrogram from `ipyannote.blocks.spectrogram`. The `fft_samples` value must be a power of two. Choose `min_freq`, `max_freq`, and a frequency `scale`: `linear`, `logarithmic`, `mel`, `bark`, or `erb`. Supported window functions are listed in the constructor documentation below.

Set `split_channels=True` to show channels separately, and `display_labels=False` to hide frequency labels. The example uses a linear 0–8000 Hz scale to show the speech spectrum.

### Parameters

<dl class="parameter-list"><dt><code>audio</code> <span class="parameter-type">path or audio mapping</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Audio to display. Use a WAV filename or <code>Path</code>, or a mapping with a CPU <code>torch.Tensor</code> under <code>waveform</code> (channels × samples) and an integer <code>sample_rate</code>. All annotation timestamps refer to the start of this audio. See <a href="audio.html">audio formats</a> for details.</p><p class="parameter-example"><span>Example value</span> <code>sample.AUDIO</code></p></dd><dt><code>height</code> <span class="parameter-type">integer pixels or None</span><span class="parameter-default">Optional · default: <code>None</code></span></dt><dd><p>Height of each plot in pixels. <code>None</code> lets the frontend choose its height.</p><p class="parameter-example"><span>Example value</span> <code>120</code></p></dd><dt><code>display_labels</code> <span class="parameter-type">bool</span><span class="parameter-default">Optional · default: <code>True</code></span></dt><dd><p>Show frequency labels on the spectrogram’s vertical axis.</p><p class="parameter-example"><span>Example value</span> <code>True</code></p></dd><dt><code>split_channels</code> <span class="parameter-type">bool</span><span class="parameter-default">Optional · default: <code>False</code></span></dt><dd><p>Display audio channels in separate spectrograms instead of a combined view.</p><p class="parameter-example"><span>Example value</span> <code>True</code></p></dd><dt><code>fft_samples</code> <span class="parameter-type">integer, power of two</span><span class="parameter-default">Optional · default: <code>1024</code></span></dt><dd><p>FFT window size in samples. Larger windows resolve frequencies more finely but blur short events in time. Use a power of two.</p><p class="parameter-example"><span>Example value</span> <code>512</code></p></dd><dt><code>min_freq</code> <span class="parameter-type">integer hertz</span><span class="parameter-default">Optional · default: <code>0</code></span></dt><dd><p>Lowest frequency shown. Choose a lower bound below <code>max_freq</code>.</p><p class="parameter-example"><span>Example value</span> <code>0</code></p></dd><dt><code>max_freq</code> <span class="parameter-type">integer hertz</span><span class="parameter-default">Optional · default: <code>8000</code></span></dt><dd><p>Highest frequency shown. For the 16 kHz sample audio, 8,000 Hz is the Nyquist frequency.</p><p class="parameter-example"><span>Example value</span> <code>8000</code></p></dd><dt><code>scale</code> <span class="parameter-type">str</span><span class="parameter-default">Optional · default: <code>&#x27;mel&#x27;</code></span></dt><dd><p>Frequency-axis scale. Choose <code>linear</code>, <code>logarithmic</code>, <code>mel</code>, <code>bark</code>, or <code>erb</code>. <code>linear</code> uses equal spacing per hertz; <code>mel</code> emphasizes the lower frequencies important to speech.</p><p class="parameter-example"><span>Example value</span> <code>&quot;linear&quot;</code></p></dd><dt><code>window_func</code> <span class="parameter-type">str</span><span class="parameter-default">Optional · default: <code>&#x27;hann&#x27;</code></span></dt><dd><p>Window applied before the FFT to limit spectral leakage. Supported names: <code>bartlett</code>, <code>bartlettHann</code>, <code>blackman</code>, <code>cosine</code>, <code>gauss</code>, <code>hamming</code>, <code>hann</code>, <code>lanczoz</code>, <code>rectangular</code>, and <code>triangular</code>.</p><p class="parameter-example"><span>Example value</span> <code>&quot;hann&quot;</code></p></dd><dt><code>**kwargs</code> <span class="parameter-type">additional widget keyword arguments</span><span class="parameter-default">Optional keyword arguments</span></dt><dd><p>Initial widget traits, such as <code>zoom</code> or a widget <code>layout</code>. See the synchronized-state section for traits supported by this widget.</p><p class="parameter-example"><span>Example value</span> <code>zoom=64.0</code></p></dd></dl>

## Synchronized state

**In a notebook**, each heading below shows how to read an attribute in Python. To change a writable attribute, assign it a new value. Try this after running the example above.

```python
print(widget.current_time)  # Read the current value
widget.current_time = 10.0  # Move the playhead to 10 seconds
```

**On this page**, interact with the widget above and watch the values below change. You can also edit values here to update the widget. Reload the page to reset your changes.

The Jupyter <img class="jupyter-icon" src="assets/jupyter.svg" alt="" width="18" height="20"> icon marks settings that need a live notebook. To see a shortened value in full, hover over it or focus it with <kbd>Tab</kbd>.

### `widget.audio_as_base64` · Unicode

Encoded WAV audio as a data URL. Prefer assigning the `audio` property to load a file and perform the required preprocessing.

Example `"data:audio/x-wav;base64,..."`



Requires Jupyter. Load another recording in the notebook to change this value.

### `widget.current_time` · Float

Playhead position in seconds. Read the current position or assign a value to seek linked views.

Example `12.5`

**Mouse** Click the plot to move the playhead.

Editable in the demo.

### `widget.display_labels` · Bool

Whether to show frequency labels on the spectrogram’s vertical axis. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `True`



Requires Jupyter. Set before display and rerun the cell.

### `widget.fft_samples` · Int

FFT window size in samples; use a power of two. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `512`

**In this demo** The spectrogram uses a fixed FFT window of 512 samples. **Requires a live notebook** Change fft_samples and rerun the cell to compare frequency resolutions.

Requires Jupyter. Set before display and rerun the cell.

### `widget.height` · Int

Plot height in pixels; `None` uses the frontend’s automatic sizing. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `120`



Requires Jupyter. Set before display and rerun the cell.

### `widget.max_freq` · Int

Upper frequency bound in hertz. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `8000`



Requires Jupyter. Set before display and rerun the cell.

### `widget.min_freq` · Int

Lower frequency bound in hertz. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `0`



Requires Jupyter. Set before display and rerun the cell.

### `widget.scale` · Unicode

Frequency scale: `linear`, `logarithmic`, `mel`, `bark`, or `erb`. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `"mel"`



Requires Jupyter. Set before display and rerun the cell.

### `widget.scroll_time` · Float

Horizontal scroll position in seconds along the displayed axis.

Example `5.0`

**Mouse** Zoom in, then scroll horizontally across the plot.

Editable in the demo.

### `widget.split_channels` · Bool

Whether to draw a separate spectrogram for each audio channel. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `False`



Requires Jupyter. Set before display and rerun the cell.

### `widget.window_func` · Unicode

FFT window function, such as `hann` or `hamming`; see the constructor documentation for supported names. Set before displaying the widget; changing it does not rebuild an existing browser view.

Example `"hann"`



Requires Jupyter. Set before display and rerun the cell.

### `widget.zoom` · Float

Horizontal scale in pixels per second. Larger values zoom in; the frontend may clamp values to its supported range.

Example `64.0`

**Mouse** Hold <kbd>Ctrl</kbd> and scroll the mouse wheel over the plot.

Editable in the demo.
