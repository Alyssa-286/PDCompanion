"""
TremorModel - placeholder model wrapper.

What to do here:
- Replace the simple heuristics with a real ML model if time permits.
- You can load a scikit-learn .pkl or a tiny TensorFlow model.
- Input can be named features (dict) or a simple vector (list).

Heuristic idea (for demo):
- If fft_peak_freq is between 3-7 Hz and rms/peak_power are high -> higher severity.
"""

from typing import Dict, Any, List, Union

FeatureInput = Union[Dict[str, float], List[float]]

class TremorModel:
    def __init__(self):
        # TODO: Load a real model here if available
        self.version = "heuristic-v0"

    def predict(self, features: FeatureInput) -> Dict[str, Any]:
        # Normalize input format
        if isinstance(features, list):
            # Assume vector order: [rms, peak_freq, peak_power, variance]
            fv = {
                "rms": features[0] if len(features) > 0 else 0.0,
                "peak_freq": features[1] if len(features) > 1 else 0.0,
                "peak_power": features[2] if len(features) > 2 else 0.0,
                "variance": features[3] if len(features) > 3 else 0.0,
            }
        else:
            fv = features

        rms = float(fv.get("rms", fv.get("accel_rms", 0.0)))
        freq = float(fv.get("peak_freq", fv.get("fft_peak_freq", 0.0)))
        power = float(fv.get("peak_power", fv.get("fft_peak_power", 0.0)))

        # Heuristic scoring
        in_band = 3.0 <= freq <= 7.0
        score = 0.0
        if in_band:
            score = 0.4 * min(rms, 1.0) + 0.6 * min(power, 1.0)
        else:
            score = 0.2 * min(rms, 1.0)

        # Map score to class
        if score > 0.6:
            klass = "severe"
        elif score > 0.4:
            klass = "moderate"
        elif score > 0.2:
            klass = "mild"
        else:
            klass = "none"

        return {
            "class": klass,
            "severity_score": round(score, 3),
            "in_band": in_band,
            "model_version": self.version,
            "confidence": round(0.5 + min(score, 0.5), 2),  # fake confidence
        }
