"""Authored constructor guidance; defaults and parameter order come from Python."""

# Type shown to readers, purpose, and an example argument value.
COMMON = {
    "audio": (
        "path or audio mapping",
        (
            "Audio to display. Use a WAV filename or `Path`, or a mapping with a CPU "
            "`torch.Tensor` under `waveform` (channels × samples) and an integer "
            "`sample_rate`. All annotation timestamps refer to the start of this audio. "
            "See [audio formats](audio.html) for details."
        ),
        "sample.AUDIO",
    ),
    "annotation": (
        "Annotation or list of segments",
        (
            "Speaker turns to draw over the waveform. Each dictionary needs `start` and "
            "`end` in seconds and a `speaker` (or `label`); `id` is optional. "
            "A `pyannote.core.Annotation` is also accepted. Omit to start without regions."
        ),
        '[{"start": 0.1, "end": 2.7, "speaker": "SPEAKER_00"}]',
    ),
    "labels": (
        "Labels widget or None",
        (
            "Shared speaker names and colors. Pass the same `Labels` instance to several "
            "widgets to keep their colors consistent. Omit to create a label pool automatically; "
            "this parameter accepts a widget, not a color dictionary."
        ),
        'Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})',
    ),
    "markers": (
        "list of dictionaries or None",
        (
            "Vertical markers at specific times. Each dictionary requires `time` in seconds; "
            "`label`, `id`, and `color` are optional. Useful for highlighting an event without "
            "creating an annotation region."
        ),
        '[{"time": 13.065, "label": "Overlap", "color": "#e11d48"}]',
    ),
    "allowed_speed_rates": (
        "list of positive numbers",
        (
            "Playback-speed choices shown in the menu. `1.0` means normal speed. "
            "Include the speed you intend to use: assigning a `playback_rate` outside this list "
            "raises `TraitError`. The controls must be "
            "[linked to a Waveform](synchronization.html#link-other-traits) to play audio."
        ),
        "[0.5, 1.0, 1.5, 2.0]",
    ),
    "transcript": (
        "list of dictionaries",
        (
            "Use timestamps at any level of detail. Each entry can represent a word, "
            "a phrase, or an entire speaker turn. Include `speaker`, `text`, and "
            "the `start` and `end` times in seconds."
        ),
        '[{"start": 0.1, "end": 0.3, "speaker": "SPEAKER_00", "text": "Hello"}]',
    ),
    "width": (
        "CSS size string",
        (
            "Width of the horizontal transcript. Use a percentage to follow the container "
            "or a pixel value for a fixed width."
        ),
        '"600px"',
    ),
    "height": (
        "integer pixels or None",
        "Height of each plot in pixels. `None` lets the frontend choose its height.",
        "120",
    ),
    "duration": (
        "number of seconds",
        (
            "Time span represented by the data. For uniformly sampled scores, use "
            "the number of samples multiplied by the sampling interval. Pass a number "
            "explicitly; `None` is not a usable duration."
        ),
        "30.0",
    ),
    "overlay": (
        "bool",
        (
            "Set `True` to draw series on top of each other, or `False` to stack "
            "them vertically. Double-clicking the rendered plot toggles this setting."
        ),
        "True",
    ),
    "fill": (
        "bool",
        (
            "Fill the area beneath each curve. This makes probability tracks easier "
            "to compare at a glance."
        ),
        "True",
    ),
    "missing_value": (
        "number or None",
        (
            "An additional sentinel for missing samples. These values become gaps "
            "with shaded backgrounds. `np.nan` is always treated as missing; "
            "`None` means no additional sentinel."
        ),
        "-1.0",
    ),
    "primary_tick_interval": (
        "number of seconds",
        "Spacing between primary labeled ticks on the time ruler.",
        "10.0",
    ),
    "secondary_tick_interval": (
        "number of seconds",
        "Spacing between secondary ticks between the primary labels.",
        "5.0",
    ),
    "offset": (
        "number of seconds",
        (
            "Absolute time at the left edge of the standalone ruler. Use a nonzero "
            "value for a ruler covering a crop later in the recording."
        ),
        "10.0",
    ),
    "display_labels": (
        "bool",
        "Show frequency labels on the spectrogram’s vertical axis.",
        "True",
    ),
    "split_channels": (
        "bool",
        "Display audio channels in separate spectrograms instead of a combined view.",
        "True",
    ),
    "fft_samples": (
        "integer, power of two",
        (
            "FFT window size in samples. Larger windows resolve frequencies more "
            "finely but blur short events in time. Use a power of two."
        ),
        "512",
    ),
    "min_freq": (
        "integer hertz",
        "Lowest frequency shown. Choose a lower bound below `max_freq`.",
        "0",
    ),
    "max_freq": (
        "integer hertz",
        (
            "Highest frequency shown. For the 16 kHz sample audio, 8,000 Hz is "
            "the Nyquist frequency."
        ),
        "8000",
    ),
    "scale": (
        "str",
        (
            "Frequency-axis scale. Choose `linear`, `logarithmic`, `mel`, `bark`, "
            "or `erb`. `linear` uses equal spacing per hertz; `mel` emphasizes "
            "the lower frequencies important to speech."
        ),
        '"linear"',
    ),
    "window_func": (
        "str",
        (
            "Window applied before the FFT to limit spectral leakage. Supported names: "
            "`bartlett`, `bartlettHann`, `blackman`, `cosine`, `gauss`, `hamming`, "
            "`hann`, `lanczoz`, `rectangular`, and `triangular`."
        ),
        '"hann"',
    ),
    "transcription": (
        "list of dictionaries",
        (
            "Timed transcript entries with `start`, `end`, `speaker`, and `text`. "
            "Times are seconds. The viewer connects each entry to audio playback."
        ),
        '[{"start": 0.1, "end": 0.3, "speaker": "SPEAKER_00", "text": "Hello"}]',
    ),
    "diarization": (
        "Annotation, list of segments, or None",
        (
            "Speaker turns shown on the waveform. Pass an Annotation or dictionaries "
            "with `start`, `end`, and `speaker`. When omitted, the transcription "
            "entries also define the waveform regions."
        ),
        '[{"start": 0.1, "end": 2.7, "speaker": "SPEAKER_00"}]',
    ),
    "permutation_invariant": (
        "bool",
        (
            "Match hypothesis speaker names to reference speakers before computing "
            "errors. Use `True` when the two annotations use arbitrary, unrelated "
            "speaker IDs; use `False` when names already identify the same speakers."
        ),
        "True",
    ),
    "variant": (
        "str",
        (
            "Word-error alignment strategy: `orc`, `tcorc`, `cp`, or `tcp`. "
            "`orc` allows optimal reassignment of reference utterances; `cp` "
            "matches concatenated speaker transcripts. The `t` variants also "
            "constrain alignment using timestamps. Install meeteval with `uv add ipyannote --extra wer`."
        ),
        '"orc"',
    ),
    "kwargs": (
        "additional widget keyword arguments",
        (
            "Initial widget traits, such as `zoom` or a widget `layout`. "
            "See the synchronized-state section for traits supported by this widget."
        ),
        "zoom=64.0",
    ),
}

OVERRIDES = {
    ("waveform", "audio"): (*COMMON["audio"][:2], None),
    ("labels", "labels"): (
        "dictionary of colors or None",
        (
            "Initial mapping from speaker names to CSS colors. Omit to start with "
            "an empty mapping; looking up an unknown name assigns it a color "
            "from the built-in cycle."
        ),
        '{"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"}',
    ),
    ("vtranscript", "height"): (
        "CSS size string",
        (
            "Height of the scrolling transcript viewport. Use a CSS size, "
            "rather than the integer pixel height used by plots."
        ),
        '"220px"',
    ),
    ("timeline", "height"): ("integer pixels", "Height of the time ruler.", "35"),
    ("timeline", "duration"): (
        "number of seconds",
        (
            "Length of the standalone time ruler. It covers `offset` through "
            "`offset + duration`, unless a shared time axis is set with `sync_views`."
        ),
        "30.0",
    ),
    ("series", "kwargs"): (
        "named series of numbers",
        (
            "Each extra keyword defines a curve: its name becomes the series label "
            "and its value is a list or array of samples on a 0–1 scale. "
            "All samples are spaced uniformly across `duration`. These keywords "
            "are data series, not arbitrary widget settings."
        ),
        "SPEAKER_00=[0.1, 0.8, 0.4], SPEAKER_01=[0.0, 0.2, 0.1]",
    ),
    ("controls", "kwargs"): (
        "additional widget keyword arguments",
        (
            "Initial control traits, such as the displayed time. See the synchronized-state "
            "section for available controls. This does not connect the controls to audio."
        ),
        "current_time=5.0",
    ),
    ("der", "reference"): (
        "pyannote.core.Annotation",
        (
            "Ground-truth speaker turns. Segment boundaries are in seconds. "
            "Create an Annotation and assign a speaker to each Segment; "
            "the example above shows how to do this with `sample.DIARIZATION`."
        ),
        'Annotation.from_records([(Segment(0.1, 2.7), "turn-0", "SPEAKER_00")])',
    ),
    ("der", "hypothesis"): (
        "pyannote.core.Annotation",
        (
            "Predicted speaker turns to compare with the reference. Must use the "
            "same recording and time origin. The viewer highlights missed speech, "
            "false alarms, and speaker confusion."
        ),
        'Annotation.from_records([(Segment(0.1, 2.7), "turn-0", "SPEAKER_01")])',
    ),
    ("wer", "reference"): (
        "list of timed transcript dictionaries",
        (
            "Ground-truth words or utterances, with `start`, `end`, `speaker`, "
            "and `text`. Times are in seconds and share the audio’s time origin."
        ),
        '[{"start": 0.1, "end": 0.3, "speaker": "SPEAKER_00", "text": "Hello"}]',
    ),
    ("wer", "hypothesis"): (
        "list of timed transcript dictionaries",
        (
            "Predicted words or utterances, with the same fields as the reference. "
            "The viewer aligns the transcripts and marks insertions, deletions, "
            "and substitutions."
        ),
        '[{"start": 0.1, "end": 0.3, "speaker": "SPEAKER_00", "text": "Hi"}]',
    ),
}


def parameter_help(slug, name):
    if (slug, name) in OVERRIDES:
        return OVERRIDES[slug, name]
    return COMMON[name]
