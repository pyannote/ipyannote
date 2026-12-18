"""Trait inspectors retain browser links and clean up Python observers."""

import pytest
from ipywidgets import IntSlider, Widget
from ipywidgets.embed import dependency_state
from traitlets import Int

import ipyannote
from ipyannote import Labels
from ipyannote.utils.trait_inspector import TraitInspector


def test_inspector_is_internal():
    assert "TraitInspector" not in ipyannote.__all__
    assert not hasattr(ipyannote, "TraitInspector")


def test_defaults_and_python_updates():
    labels = Labels({"Alice": "#008b61"})
    inspector = TraitInspector(labels)
    try:
        assert [row["name"] for row in inspector.rows] == ["active_label", "labels"]
        field = inspector.rows[0]["field"]
        assert getattr(inspector, field) is None
        labels.active_label = "Alice"
        assert getattr(inspector, field) == "Alice"
        labels["Bob"] = "#7661c4"
        assert getattr(inspector, inspector.rows[1]["field"])["Bob"] == "#7661c4"
    finally:
        inspector.close()
        labels.close()


def test_export_includes_source_and_directional_links():
    slider = IntSlider(value=3)
    inspector = TraitInspector(slider, ["value"])
    try:
        state = dependency_state([inspector], drop_defaults=False)
        assert slider.model_id in state
        links = [
            model["state"]
            for model in state.values()
            if model["model_name"] == "DirectionalLinkModel"
        ]
        assert len(links) == 1
        assert links[0]["source"] == [f"IPY_MODEL_{slider.model_id}", "value"]
        assert links[0]["target"] == [f"IPY_MODEL_{inspector.model_id}", "value_0"]
        assert inspector.rows[0]["name"] == "value"
    finally:
        inspector.close()
        slider.close()


def test_close_detaches_without_closing_source():
    slider = IntSlider(value=3)
    inspector = TraitInspector(slider, ["value"])
    links = list(inspector._links)
    inspector.close()
    slider.value = 7
    assert inspector.value_0 == 3
    assert slider.comm is not None
    assert all(link.comm is None for link in links)
    inspector.close()
    slider.close()


def test_custom_descriptions_order_and_empty_names():
    slider = IntSlider(value=3, max=8)
    inspector = TraitInspector(
        slider,
        ["max", "value"],
        descriptions={"value": "Current value"},
        examples={"value": "4"},
        availability={"max": "View only"},
        interactions={"value": {"Mouse": "Drag the slider."}},
    )
    empty = TraitInspector(slider, [])
    try:
        assert [row["name"] for row in inspector.rows] == ["max", "value"]
        assert inspector.rows[1]["description"] == "Current value"
        assert inspector.rows[1]["example"] == "4"
        assert inspector.rows[0]["availability"] == "View only"
        assert inspector.rows[0]["interactions"] == {}
        assert inspector.get_state()["rows"][1]["interactions"] == {
            "Mouse": "Drag the slider."
        }
        assert empty.rows == []
        assert empty._links == []
    finally:
        inspector.close()
        empty.close()
        slider.close()


def test_invalid_names():
    class Example(Widget):
        local_value = Int()

    widget = Example()
    try:
        for names in [["missing"], ["local_value"], ["_model_name", "_model_name"]]:
            with pytest.raises(ValueError):
                TraitInspector(widget, names)
        with pytest.raises(TypeError):
            TraitInspector(object())
    finally:
        widget.close()


def test_only_editable_fields_export_two_way_links():
    slider = IntSlider(value=3)
    editor = {"kind": "number", "min": 0, "max": 10}
    inspector = TraitInspector(slider, ["value", "min"], editors={"value": editor})
    try:
        state = dependency_state([inspector], drop_defaults=False)
        assert [state[link.model_id]["model_name"] for link in inspector._links] == [
            "LinkModel",
            "DirectionalLinkModel",
        ]
        assert inspector.rows[0]["editor"] == editor
        assert inspector.rows[1]["editor"] is None
        with pytest.raises(ValueError, match="displayed"):
            TraitInspector(slider, ["min"], editors={"value": editor})
        with pytest.raises(ValueError, match="Unsupported"):
            TraitInspector(slider, ["value"], editors={"value": {"kind": "unknown"}})
    finally:
        inspector.close()
        slider.close()
