from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from io import StringIO
import csv
import statistics

from .benchmarks import BENCHMARKS
from .accuracy import accuracy_metrics, TOLERANCE
from .algorithms import run_algorithm
from .models import CompareRequest
from .database import init_db, save_experiment, list_experiments, get_experiment, csv_for_experiment

app = FastAPI(title="Nature-Inspired Optimization Lab", version="1.0.0",
              description="Compare Firefly Algorithm and Harmony Search on benchmark functions.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Nature-Inspired Optimization Lab"}

@app.get("/api/benchmarks")
def benchmarks():
    return BENCHMARKS

@app.post("/api/compare")
def compare(request: CompareRequest):
    if not request.algorithms:
        raise HTTPException(status_code=400, detail="Select at least one algorithm.")
    bounds = BENCHMARKS[request.function]["bounds"]
    lower, upper = float(bounds[0]), float(bounds[1])
    all_results = {}
    reference = BENCHMARKS[request.function]["optimum"]

    for algo in request.algorithms:
        runs = []
        for repeat in range(request.repeats):
            runs.append(run_algorithm(
                algo, request.function, request.dimensions, request.population,
                request.iterations, lower, upper, request.seed + repeat
            ))
        fitnesses = [r["best_fitness"] for r in runs]
        times = [r["execution_time_ms"] for r in runs]
        metrics = [accuracy_metrics(f, reference) for f in fitnesses]
        # The first run's convergence curve is shown; aggregate statistics use all repeats.
        all_results[algo] = {
            "best_fitness": min(fitnesses),
            "best_accuracy_pct": max(m["accuracy_pct"] for m in metrics),
            "mean_accuracy_pct": statistics.mean(m["accuracy_pct"] for m in metrics),
            "mean_absolute_error": statistics.mean(m["absolute_error"] for m in metrics),
            "success_rate_pct": 100 * statistics.mean(m["target_reached"] for m in metrics),
            "reference_optimum": reference,
            "tolerance": TOLERANCE,
            "mean_fitness": statistics.mean(fitnesses),
            "std_fitness": statistics.pstdev(fitnesses) if len(fitnesses) > 1 else 0.0,
            "mean_execution_time_ms": statistics.mean(times),
            "best_solution": runs[int(fitnesses.index(min(fitnesses)))]["best_solution"],
            "convergence": runs[0]["convergence"],
            "runs": [{"best_fitness": r["best_fitness"], "execution_time_ms": r["execution_time_ms"]} | m for r, m in zip(runs, metrics)],
        }

    winner = min(all_results, key=lambda key: all_results[key]["mean_fitness"])
    if len(all_results) == 1:
        winner = "insufficient_comparison"
    config = request.model_dump()
    experiment_id = save_experiment(config, winner, all_results)
    return {
        "experiment_id": experiment_id,
        "config": config,
        "benchmark": BENCHMARKS[request.function],
        "winner": winner,
        "results": all_results,
        "interpretation": (
            f"{winner.title()} achieved the lower mean objective value in this experiment. "
            "This result applies to the selected benchmark and settings; it does not prove universal superiority."
            if winner != "insufficient_comparison" else
            "Only one algorithm was selected, so a head-to-head winner cannot be determined."
        )
    }

@app.get("/api/experiments")
def experiments():
    return list_experiments()

@app.get("/api/experiments/{experiment_id}")
def experiment_detail(experiment_id: int):
    item = get_experiment(experiment_id)
    if not item:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    return item

@app.get("/api/experiments/{experiment_id}/csv")
def experiment_csv(experiment_id: int):
    item = csv_for_experiment(experiment_id)
    if not item:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["algorithm", "best_fitness", "mean_fitness", "std_fitness", "mean_execution_time_ms", "best_accuracy_pct", "mean_accuracy_pct", "mean_absolute_error", "success_rate_pct", "reference_optimum", "tolerance"])
    for algo, values in item["results"].items():
        writer.writerow([algo, values["best_fitness"], values["mean_fitness"],
                         values["std_fitness"], values["mean_execution_time_ms"],
                         *[values.get(k, "") for k in ("best_accuracy_pct", "mean_accuracy_pct", "mean_absolute_error", "success_rate_pct", "reference_optimum", "tolerance")]])
    output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=experiment_{experiment_id}.csv"})

from .lab import router as lab_router
app.include_router(lab_router)
