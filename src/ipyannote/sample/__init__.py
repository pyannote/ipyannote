"""A 30-second conversation with precomputed speaker turns, words and scores.

AUDIO is the path to the bundled WAV file. Times are in seconds from its start.
"""

import json
from pathlib import Path

__all__ = ["AUDIO", "DIARIZATION", "PROBABILITIES", "TRANSCRIPT", "WORDS"]

AUDIO = Path(__file__).with_name("excerpt.wav")
_metadata = json.loads(AUDIO.with_name("metadata.json").read_text(encoding="utf-8"))
DIARIZATION = _metadata["diarization"]
WORDS = _metadata["words"]
TRANSCRIPT = _metadata["transcript"]
PROBABILITIES = _metadata["probabilities"]
