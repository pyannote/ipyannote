The live examples throughout this documentation use the same embedding feature you can use on your own website. When we build the site, Python exports the widgets and their links into HTML. Try clicking a word below to move the waveform’s playhead. The interaction runs entirely in your browser, without a Python kernel.

## Try the exported widgets

{{example:overview}}

## Export a complete HTML page

```python
from ipywidgets.embed import dependency_state, embed_minimal_html
from ipyannote import sample, Labels, Waveform, HTranscript
from ipyannote.utils.sync import sync_views

labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
transcript = HTranscript(sample.WORDS, labels=labels)
sync_views(waveform, transcript)
views = [waveform, labels, transcript]
embed_minimal_html(
    "example.html", views=views,
    state=dependency_state(views, drop_defaults=False),
    drop_defaults=False,
)
```

`dependency_state` includes referenced widgets and JavaScript links between included models. Include shared Labels widgets in the exported state when their interactions should remain linked. Explicitly scope the export rather than exporting every widget in a notebook session.

## Embed inside your layout

```python
from ipywidgets.embed import dependency_state, embed_snippet
from ipyannote import sample, Labels, Waveform, HTranscript
from ipyannote.utils.sync import sync_views

labels = Labels({"SPEAKER_00": "#008b61", "SPEAKER_01": "#7661c4"})
waveform = Waveform(sample.AUDIO, annotation=sample.DIARIZATION, labels=labels)
transcript = HTranscript(sample.WORDS, labels=labels)
sync_views(waveform, transcript)
views = [waveform, labels, transcript]

snippet = embed_snippet(
    views, state=dependency_state(views, drop_defaults=False),
    drop_defaults=False,
)
```

Insert the snippet in a trusted HTML template. Include the loader and state once per page. Widget view scripts can appear at different positions in the document, with prose between them.

## Isolate the example in an iframe

```html
<iframe src="example.html"
        title="Interactive diarization example"
        loading="lazy"
        style="width:100%;height:900px;border:0">
</iframe>
```

An iframe keeps widget CSS separate from the site's theme. Serve it over HTTP(S). The standard exporter loads RequireJS, the HTML widget manager, and the anywidget package from CDNs; your site's content security policy must permit those dependencies and the widget modules. The audio and widget data are embedded and publicly readable.

## What stays interactive?

| Feature | Static HTML |
| --- | --- |
| Playback, seeking, speed | Yes, using the JavaScript frontends |
| Transcript word clicks | Yes |
| `sync_views` and `js_sync` | Yes |
| Waveform edits | Yes, local to the page |
| Python observers and button callbacks | No |
| `sync` and `exclusive_sync` | No, require a kernel |
| Saving edits back to Python | No |
| New API calls | Need a separate JavaScript, Pyodide, or backend integration |
