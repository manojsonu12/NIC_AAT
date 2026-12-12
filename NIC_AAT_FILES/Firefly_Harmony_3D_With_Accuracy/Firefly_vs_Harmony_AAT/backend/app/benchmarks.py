import numpy as np

BENCHMARKS = {
    "sphere": {
        "name": "Sphere",
        "description": "A smooth, convex function. Global minimum is 0 at the origin.",
        "bounds": [-5.12, 5.12],
        "optimum": 0.0,
    },
    "rastrigin": {
        "name": "Rastrigin",
        "description": "A highly multimodal function with many local minima. Global minimum is 0 at the origin.",
        "bounds": [-5.12, 5.12],
        "optimum": 0.0,
    },
    "rosenbrock": {
        "name": "Rosenbrock",
        "description": "A curved valley function that tests the ability to navigate narrow valleys. Global minimum is 0 at (1, ..., 1).",
        "bounds": [-2.048, 2.048],
        "optimum": 0.0,
    },
}

def objective(name: str, x: np.ndarray) -> float:
    x = np.asarray(x, dtype=float)
    if name == "sphere":
        return float(np.sum(x ** 2))
    if name == "rastrigin":
        return float(10 * x.size + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x)))
    if name == "rosenbrock":
        if x.size < 2:
            return float((1 - x[0]) ** 2)
        return float(np.sum(100 * (x[1:] - x[:-1] ** 2) ** 2 + (1 - x[:-1]) ** 2))
    raise ValueError(f"Unknown benchmark: {name}")
