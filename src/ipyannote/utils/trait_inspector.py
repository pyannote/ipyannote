"""Live trait values for notebooks and static widget exports."""

from pathlib import Path

from anywidget import AnyWidget
from ipywidgets import Widget, jsdlink, jslink, widget_serialization
from traitlets import Any, Dict, Instance, List


class TraitInspector(AnyWidget):
    """Display live sections for another widget's synchronized traits.

    Parameters
    ----------
    widget : Widget
        Widget to inspect. It need not be displayed next to the inspector.
    names : list of str, optional
        Synchronized traits to show, in order. Defaults to public synchronized
        traits except layout, styling, and container bookkeeping.
    descriptions : dict of str, optional
        Plain-text descriptions keyed by trait name.
    examples : dict of str, optional
        Example values, formatted as strings, keyed by trait name.
    interactions : dict of dict, optional
        Per-trait instructions keyed by input method, such as Mouse or Keyboard.
    availability : dict of str, optional
        Notes for traits that require a notebook to change.
    editors : dict of dict, optional
        Opt into two-way browser links for selected traits. Each entry supplies
        an editor kind and its options. Other traits remain read-only.

    Notes
    -----
    Browser-side links keep values live in HTML exports without a Python kernel.
    Python changes are also observed while a kernel is running. Large values
    are abbreviated for display. Closing the inspector releases its observers
    and links, without closing the inspected widget.
    """

    _esm = Path(__file__).parent.parent / "static" / "trait_inspector.js"
    _css = Path(__file__).parent.parent / "static" / "trait_inspector.css"
    rows = List(Dict()).tag(sync=True)
    _links = List(Instance(Widget)).tag(sync=True, **widget_serialization)

    def __init__(
        self,
        widget,
        names=None,
        *,
        descriptions=None,
        examples=None,
        availability=None,
        interactions=None,
        editors=None,
        **kwargs,
    ):
        if not isinstance(widget, Widget):
            raise TypeError("widget must be an ipywidgets.Widget")
        traits = widget.traits()
        if names is None:
            excluded = {
                "layout",
                "style",
                "tabbable",
                "tooltip",
                "children",
                "box_style",
            }
            names = sorted(
                name
                for name, trait in traits.items()
                if trait.metadata.get("sync")
                and not name.startswith("_")
                and name not in excluded
            )
        names = list(names)
        if len(set(names)) != len(names):
            raise ValueError("Trait names must be unique")
        for name in names:
            if name not in traits or not traits[name].metadata.get("sync"):
                raise ValueError(f"{name!r} is not a synchronized trait")
        editors = editors or {}
        for name, config in editors.items():
            if name not in names or traits[name].read_only:
                raise ValueError(f"{name!r} must be a displayed, writable trait")
            if config.get("kind") not in {
                "number",
                "toggle",
                "choice",
                "colors",
                "json",
            }:
                raise ValueError(f"Unsupported editor for {name!r}")
        super().__init__(**kwargs)
        self._inspected_widget = widget
        self._fields = {name: f"value_{i}" for i, name in enumerate(names)}
        descriptions, examples, availability = (
            descriptions or {},
            examples or {},
            availability or {},
        )
        self.add_traits(
            **{field: Any().tag(sync=True) for field in self._fields.values()}
        )
        for name, field in self._fields.items():
            setattr(self, field, widget.get_state(key=name)[name])
        self.rows = [
            {
                "name": name,
                "field": field,
                "type": type(traits[name]).__name__,
                "description": descriptions.get(name, traits[name].help or ""),
                "editor": editors.get(name),
                "interactions": (interactions or {}).get(name, {}),
                "example": examples.get(name, ""),
                "availability": availability.get(name, ""),
                "read_only": traits[name].read_only,
            }
            for name, field in self._fields.items()
        ]
        self._links = [
            (jslink if name in editors else jsdlink)((widget, name), (self, field))
            for name, field in self._fields.items()
        ]
        if names:
            widget.observe(self._on_value, names=names)

    def _on_value(self, change):
        name = change["name"]
        setattr(
            self, self._fields[name], self._inspected_widget.get_state(key=name)[name]
        )

    def close(self):
        widget = getattr(self, "_inspected_widget", None)
        if widget is not None:
            if self._fields:
                widget.unobserve(self._on_value, names=list(self._fields))
            self._inspected_widget = None
            for link in self._links:
                link.close()
            self._links = []
        super().close()
