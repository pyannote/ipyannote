import io
import scipy.io.wavfile
import base64

import numpy as np


def to_base64(waveform: np.ndarray, sample_rate: int) -> str:
    with io.BytesIO() as content:
        scipy.io.wavfile.write(content, sample_rate, waveform)
        content.seek(0)
        b64 = base64.b64encode(content.read()).decode()
        b64 = f"data:audio/x-wav;base64,{b64}"
    return b64
