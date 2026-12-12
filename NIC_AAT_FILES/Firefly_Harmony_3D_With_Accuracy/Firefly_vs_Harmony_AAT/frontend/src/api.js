const API = "/api";

export async function fetchBenchmarks() {
  const response = await fetch(`${API}/benchmarks`);
  if (!response.ok) throw new Error("Could not load benchmark functions.");
  return response.json();
}
export async function runComparison(payload) {
  const response = await fetch(`${API}/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Simulation failed.");
  return data;
}
export async function fetchExperiments() {
  const response = await fetch(`${API}/experiments`);
  if (!response.ok) throw new Error("Could not load experiment history.");
  return response.json();
}
