# Nature-Inspired Computing AAT: Firefly Algorithm vs Harmony Search

A full-stack web application for simulating and comparing the **Firefly Algorithm (FA)** and **Harmony Search Algorithm (HSA)** on standard optimization benchmark functions.

## Features
- Interactive React dashboard with animated hero, algorithm cards, metric cards and charts.
- FastAPI backend with actual Python implementations of Firefly and Harmony Search.
- Benchmark functions: Sphere, Rastrigin and Rosenbrock.
- Run one or both algorithms with configurable dimensions, iterations, population, and random seed.
- Compare best fitness, execution time, convergence, and run-to-run stability.
- Experiment history saved in SQLite.
- CSV export for experiment results.
- API documentation at `/docs`.

## Project structure
```text
Firefly_vs_Harmony_AAT/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── algorithms.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── benchmarks.py
│   ├── requirements.txt
│   └── README.md
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── api.js
│       └── styles.css
└── README.md
```

## Requirements
- Python 3.10+
- Node.js 18+

## Run locally

### 1. Start backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend: http://127.0.0.1:8000  
API docs: http://127.0.0.1:8000/docs

### 2. Start frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

The Vite development server proxies `/api` requests to the FastAPI backend.

## How the experiment works
Both algorithms minimize the same selected benchmark function using the same dimension, population size, iteration count, and random seed. A lower objective value is better. The algorithms are stochastic, so repeat experiments with multiple seeds before drawing a strong conclusion.

### Firefly Algorithm
Each firefly represents a candidate solution. Brighter fireflies (lower objective value in this minimization task) attract less bright fireflies. Attraction decreases with distance, and random movement helps exploration.

### Harmony Search
A harmony is a candidate solution stored in Harmony Memory. New harmonies are improvised by considering values from memory, optionally adjusting them, or selecting random values. Better candidates replace worse memory members.

## Academic fairness notes
- Both methods are evaluated on the same objective function and search bounds.
- Use identical population sizes and iteration budgets for a fair baseline.
- Runtime depends on the computer and should be interpreted cautiously.
- One run is not enough to establish a universally superior algorithm. Repeat with several seeds and report mean and standard deviation.
- The winner can differ by benchmark function and parameter settings.

## API endpoints
- `GET /api/health`
- `GET /api/benchmarks`
- `POST /api/compare`
- `GET /api/experiments`
- `GET /api/experiments/{experiment_id}`
- `GET /api/experiments/{experiment_id}/csv`

## 3D animated laboratories (new)

Click **3D Simulation** in the top navigation, then select Firefly garden or Harmony workshop. Set the problem, bounds, seed and parameters. Enter an optional initial matrix (one row per solution; match population and dimensions). Click **Initialize and play 3D simulation** to start immediately, or Initialize / apply inputs to inspect before playing. Drag the scene to orbit and scroll to zoom. Reset camera restores the default view. Start and Reset replay initialization. Use Next step / Previous step to inspect calculation events and Next iteration / Previous iteration to jump to completed iterations.

Firefly garden: individually modelled 3D fireflies have glowing abdomens, wings and ground shadows. They fly between the exact backend-computed coordinates. Cyan arrows indicate the actual brighter target, gold arrows indicate actual displacement. Brightness is normalized from current fitness, relative to the best and worst. For two variables, the ground coordinates represent x1 and x2; the model height and flapping are illustrative. For three or more variables, the third coordinate determines altitude; remaining variables are in the table. The demo gamma defaults to 0.08 so attraction is easier to see across the default bounds; change it freely.

Harmony workshop: initial harmonies fill 3D memory racks. A copy of the selected memory value (or a randomly selected value) moves to the new-harmony desk, one variable at a time. When pitch adjustment is applied, a separate step displays the base value and actual signed adjustment. On acceptance, candidate blocks move into the replaced memory row. On rejection, the candidate moves to the reject station without modifying memory. All labels and statistics use real backend states.

The scenes use software-rendered 3D meshes and perspective projection on HTML Canvas, with camera orbit and zoom. No additional 3D library is required. Motion between calculated states is visual interpolation; it does not add algorithm iterations or evaluations. Pause stops advancing calculation steps; the current short transition can finish. Use a slower delay (e.g. 1000–1800 ms) to observe each event. The backend precomputes each trace on initialization; it is replayed interactively, rather than computed during each individual animation frame. Editing parameters requires initializing again.

### Example for both labs
Sphere, minimize, dimensions 2, population 5, iterations 5, bounds -5 to 5, seed 42. Paste:
```
3, 4
1, 1
-3, -2
4, -3
1, -4
```
Firefly: alpha 0.25, beta 1, gamma 0.08. Harmony: HMCR 1, PAR 1, bandwidth 0.5 for a demonstration in which memory selection and pitch adjustment are always visible. Return HMCR and PAR to chosen experimental settings afterward.

### Verification and scope
Run backend tests with `python -m unittest discover -s tests`. Five tests pass, covering objective evaluation, deterministic replay, movement calculations, harmony selection and pitch adjustment, memory replacement, and maximization. JSX syntax and drawing calls were checked independently. A full Vite build and end-to-end browser playback could not be verified because dependencies could not be downloaded in the build environment. Run `npm install` on your PC. The original comparison page remains iteration-based (not equal objective-evaluation budgets); PDF export is not implemented. The new 3D labs support custom objectives through the existing arithmetic expression parser (sin, cos, sqrt, exp, log, fabs). The lab is limited to dimensions 2–8, population 2–30, iterations 1–200, and up to 18,000 trace frames. Keep the demo small for readable labels and smooth rendering.

## Optimization accuracy (new)

Both 3D laboratories now display live optimization accuracy based on best observed fitness, absolute error, reference optimum, and target reached status. The comparison Results tab adds mean/best accuracy, mean absolute error, success rate, an accuracy chart and CSV fields.

Accuracy score (%) = 100 / (1 + |best fitness - reference optimum| / max(1, |reference optimum|)). This is a defined bounded closeness score, not classification accuracy or a universal standard. For the three built-in minimization benchmarks, the reference is 0 when the known minimizer lies within the selected bounds. For custom problems, maximization, or bounds excluding the known optimum, enter a known reference manually; otherwise accuracy is N/A. A supplied reference is not independently verified. Success rate = percentage of repeated runs with absolute error <= 0.001. Mean accuracy averages each run's score. Comparing different objective scales can be misleading. Existing simulation and optimization algorithms are unchanged; comparison remains iteration-based, not equal evaluation-budget based.
