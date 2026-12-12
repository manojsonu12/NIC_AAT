"""Explicit, non-classification optimization accuracy metrics."""
import math

TOLERANCE = 1e-3


def reference_optimum(function, mode, lower, upper, supplied=None):
    """Return a known feasible benchmark optimum, or a user-supplied target."""
    if supplied is not None and supplied != '':
        value = float(supplied)
        if not math.isfinite(value):
            raise ValueError('Reference objective must be finite')
        return value
    if mode == 'min' and function in ('sphere', 'rastrigin', 'rosenbrock'):
        coordinate = 1 if function == 'rosenbrock' else 0
        if lower <= coordinate <= upper:
            return 0.0
    return None


def accuracy_metrics(fitness, reference, tolerance=TOLERANCE):
    if reference is None:
        return dict(accuracy_pct=None, absolute_error=None, target_reached=None)
    error = abs(float(fitness) - reference)
    # Bounded closeness score; not classification accuracy or percent error.
    score = 100.0 / (1.0 + error / max(1.0, abs(reference)))
    return dict(accuracy_pct=score, absolute_error=error, target_reached=error <= tolerance)
