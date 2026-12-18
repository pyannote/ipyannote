"""Keep widget model registries isolated between tests, including link models."""

import pytest
from ipywidgets.widgets import widget
from ipywidgets.widgets.widget_link import Link


@pytest.fixture(autouse=True)
def close_test_widgets():
    before = set(widget._instances)
    yield
    created = [
        value for key, value in tuple(widget._instances.items()) if key not in before
    ]
    # Links can outlive explicitly closed endpoints, which breaks the global
    # registry traversal used by ipywidgets.embed.dependency_state.
    for value in sorted(created, key=lambda item: not isinstance(item, Link)):
        value.close()
