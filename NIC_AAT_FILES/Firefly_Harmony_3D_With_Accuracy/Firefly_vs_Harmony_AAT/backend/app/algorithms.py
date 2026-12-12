import time
import numpy as np
from .benchmarks import objective

def firefly_algorithm(function, dim, population, iterations, lower, upper, seed,
                      alpha=0.25, beta0=1.0, gamma=1.0):
    rng = np.random.default_rng(seed)
    positions = rng.uniform(lower, upper, (population, dim))
    scores = np.array([objective(function, x) for x in positions])
    history = [float(np.min(scores))]
    span = upper - lower

    for t in range(iterations):
        # Gradually reduce random movement to shift from exploration to exploitation.
        alpha_t = alpha * (0.97 ** t)
        for i in range(population):
            for j in range(population):
                if scores[j] < scores[i]:
                    distance = np.linalg.norm(positions[i] - positions[j])
                    beta = beta0 * np.exp(-gamma * distance ** 2)
                    random_step = alpha_t * (rng.random(dim) - 0.5) * span
                    positions[i] = positions[i] + beta * (positions[j] - positions[i]) + random_step
                    positions[i] = np.clip(positions[i], lower, upper)
                    scores[i] = objective(function, positions[i])
        history.append(float(np.min(scores)))

    best_idx = int(np.argmin(scores))
    return positions[best_idx].tolist(), float(scores[best_idx]), history

def harmony_search(function, dim, population, iterations, lower, upper, seed,
                   hmcr=0.9, par=0.3, bandwidth=0.01):
    rng = np.random.default_rng(seed)
    memory = rng.uniform(lower, upper, (population, dim))
    scores = np.array([objective(function, x) for x in memory])
    history = [float(np.min(scores))]
    span = upper - lower

    for _ in range(iterations):
        candidate = np.empty(dim)
        for k in range(dim):
            if rng.random() < hmcr:
                chosen = int(rng.integers(0, population))
                value = memory[chosen, k]
                if rng.random() < par:
                    value += rng.uniform(-1, 1) * bandwidth * span
                candidate[k] = value
            else:
                candidate[k] = rng.uniform(lower, upper)
        candidate = np.clip(candidate, lower, upper)
        candidate_score = objective(function, candidate)
        worst_idx = int(np.argmax(scores))
        if candidate_score < scores[worst_idx]:
            memory[worst_idx] = candidate
            scores[worst_idx] = candidate_score
        history.append(float(np.min(scores)))

    best_idx = int(np.argmin(scores))
    return memory[best_idx].tolist(), float(scores[best_idx]), history

def run_algorithm(name, function, dim, population, iterations, lower, upper, seed):
    start = time.perf_counter()
    if name == "firefly":
        solution, fitness, history = firefly_algorithm(
            function, dim, population, iterations, lower, upper, seed
        )
    elif name == "harmony":
        solution, fitness, history = harmony_search(
            function, dim, population, iterations, lower, upper, seed
        )
    else:
        raise ValueError("Algorithm must be 'firefly' or 'harmony'.")
    elapsed = (time.perf_counter() - start) * 1000
    return {
        "algorithm": name,
        "best_solution": solution,
        "best_fitness": fitness,
        "execution_time_ms": round(elapsed, 4),
        "convergence": history,
    }
