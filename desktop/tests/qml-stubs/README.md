Stand-ins for the Plasma and Kirigami QML modules, so tests/test_plasmoid.py can
load the widget with plain Qt (PyQt6 from pip) off screen. They provide only the
types and properties the widget uses, drawn with Qt Quick Controls; the real look
comes from Plasma.
