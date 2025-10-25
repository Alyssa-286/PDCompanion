"""
Feature extraction helpers.

What to implement (if time permits):
- RMS, variance, zero-crossing rate
- FFT-based band powers (3-7 Hz)
- Simple filters (high-pass to remove gravity)

Keep functions pure and easy to unit test.
"""

from typing import List, Dict
import numpy as np


def rms(x: List[float]) -> float:
    x = np.asarray(x, dtype=float)
    return float(np.sqrt(np.mean(np.square(x))))


def variance(x: List[float]) -> float:
    x = np.asarray(x, dtype=float)
    return float(np.var(x))


def zero_crossing_rate(x: List[float]) -> float:
    x = np.asarray(x, dtype=float)
    return float(((x[:-1] * x[1:]) < 0).mean())


def fft_peak(x: List[float], fs: float) -> Dict[str, float]:
    """Return peak frequency and normalized power (0-1) as a rough score."""
    x = np.asarray(x, dtype=float)
    n = len(x)
    if n == 0 or fs <= 0:
        return {"freq": 0.0, "power": 0.0}

    X = np.fft.rfft(x * np.hanning(n))
    freqs = np.fft.rfftfreq(n, d=1.0 / fs)
    mag = np.abs(X)
    if len(mag) < 2:
        return {"freq": 0.0, "power": 0.0}

    idx = int(np.argmax(mag[1:])) + 1
    peak_freq = float(freqs[idx])
    peak_power = float(mag[idx] / (mag.max() + 1e-9))
    return {"freq": peak_freq, "power": peak_power}
