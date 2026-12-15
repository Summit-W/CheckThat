"""Which desktop tests must really run: CI names them in CHECKTHAT_REQUIRE (e.g.
"plasmoid", "gnome", "cinnamon"). There a missing tool fails the run instead of skipping
the tests, so a job can't pass green having tested nothing; elsewhere they skip as usual."""
import os
import unittest


def needs(name, ready, why):
    if name in os.environ.get("CHECKTHAT_REQUIRE", "").split(","):
        if not ready:
            raise RuntimeError(f"CHECKTHAT_REQUIRE={name}, but this test {why}")
        return lambda cls: cls
    return unittest.skipUnless(ready, why)
