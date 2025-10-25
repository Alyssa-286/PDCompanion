"""
FallModel - placeholder model wrapper.

Heuristic idea:
- Use impact magnitude and post-impact inactivity proxy to set probability.
- features might include: impact_magnitude, motion_variance, accel_rms
"""

from typing import Dict, Any, List, Union

FeatureInput = Union[Dict[str, float], List[float]]

class FallModel:
    def __init__(self):
        self.version = "heuristic-v0"

    def predict(self, features: FeatureInput) -> Dict[str, Any]:
        if isinstance(features, list):
            # Assume vector order: [impact_magnitude, motion_variance]
            fv = {
                "impact_magnitude": features[0] if len(features) > 0 else 0.0,
                "motion_variance": features[1] if len(features) > 1 else 1.0,
            }
        else:
            fv = features

        impact = float(fv.get("impact_magnitude", fv.get("accel_magnitude", 0.0)))
        inactivity = float(max(0.0, 1.0 - fv.get("motion_variance", 1.0)))  # lower variance -> more inactivity

        prob = min(1.0, 0.6 * (impact / 3.0) + 0.4 * inactivity)
        detected = prob > 0.6

        return {
            "probability": round(prob, 3),
            "detected": detected,
            "model_version": self.version,
            "confidence": round(0.4 + prob * 0.6, 2),
        }
