import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, ArrowDownRight, ArrowUpRight, Atom, BarChart3, Check,
  Clock3, Download, Flame, FlaskConical, History, Play, RefreshCw,
  Sparkles, Target, Waves, Zap
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, BarChart, Bar
} from "recharts";
import { fetchBenchmarks, fetchExperiments, runComparison } from "./api";
import Simulation from "./Simulation";

const defaults = {
  function: "rastrigin", algorithms: ["firefly", "harmony"],
  dimensions: 10, population: 25, iterations: 150, seed: 42, repeats: 3
};

const algoMeta = {
  firefly: { label: "Firefly Algorithm", short: "FA", color: "#ffb454", icon: Flame, desc: "Attraction, brightness and distance-guided movement." },
  harmony: { label: "Harmony Search", short: "HSA", color: "#8b9cff", icon: Waves, desc: "Harmony memory, memory consideration and pitch adjustment." }
};

function Stat({ label, value, sub, icon: Icon }) {
  return <motion.div className="stat-card" whileHover={{ y: -4 }}>
    <div className="stat-icon"><Icon size={18}/></div>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-sub">{sub}</div>
  </motion.div>;
}

function App() {
  const [config, setConfig] = useState(defaults);
  const [benchmarks, setBenchmarks] = useState({});
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    fetchBenchmarks().then(setBenchmarks).catch(e => setError(e.message));
    fetchExperiments().then(setHistory).catch(() => {});
  }, []);

  const setField = (key, value) => setConfig(prev => ({ ...prev, [key]: value }));
  const toggleAlgo = (algo) => setConfig(prev => {
    const next = prev.algorithms.includes(algo)
      ? prev.algorithms.filter(x => x !== algo)
      : [...prev.algorithms, algo];
    return { ...prev, algorithms: next };
  });

  async function simulate() {
    setLoading(true); setError("");
    try {
      const data = await runComparison(config);
      setResult(data);
      setActiveTab("results");
      fetchExperiments().then(setHistory);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  const chartData = useMemo(() => {
    if (!result) return [];
    const arrays = Object.entries(result.results).map(([name, values]) => [name, values.convergence]);
    const length = Math.max(...arrays.map(x => x[1].length));
    return Array.from({ length }, (_, i) => {
      const row = { iteration: i };
      arrays.forEach(([name, values]) => { row[name] = values[Math.min(i, values.length - 1)]; });
      return row;
    });
  }, [result]);

  const barData = useMemo(() => result ? Object.entries(result.results).map(([name, v]) => ({
    name: algoMeta[name]?.short || name, fitness: v.mean_fitness, accuracy: v.mean_accuracy_pct, time: v.mean_execution_time_ms
  })) : [], [result]);

  const winner = result?.winner;
  const winnerName = winner && algoMeta[winner]?.label;
  const format = (n) => Number(n).toExponential(3);
  const percent = (n) => n == null ? "N/A" : Number(n).toFixed(4) + "%";
  const downloadCsv = () => {
    if (result?.experiment_id) window.open(`/api/experiments/${result.experiment_id}/csv`, "_blank");
  };

  return <div className="app-shell">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Atom size={20}/></span><span>NI<span className="brand-accent">LAB</span></span></a>
      <nav><a href="#algorithm-simulation">3D Simulation</a><a href="#lab">Comparison</a><a href="#methodology">Methodology</a><a href="#history">History</a></nav>
      <div className="top-status"><span className="pulse-dot"/> SYSTEM READY</div>
    </header>

    <main>
      <section className="hero">
        <div className="hero-copy">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="eyebrow"><Sparkles size={14}/> NATURE-INSPIRED COMPUTING / AAT PROJECT</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 }}>Nature has a way<br/>of finding <span>the best.</span></motion.h1>
          <p className="hero-description">An experimental lab comparing two optimization strategies inspired by the natural world: the collective glow of fireflies and the improvisation of musical harmony.</p>
          <div className="hero-actions"><a className="primary-link" href="#lab">Explore the simulation <ArrowDownRight size={17}/></a><span className="hero-note">FIREFLY ALGORITHM <b>×</b> HARMONY SEARCH</span></div>
        </div>
        <div className="hero-visual" aria-label="Abstract animated optimization particles">
          <div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/>
          {Array.from({length: 18}, (_, i) => <motion.span key={i} className={`particle p${i%6}`}
            style={{ left: `${12 + (i*37)%78}%`, top: `${10 + (i*53)%78}%` }}
            animate={{ y: [0, -12-(i%4)*4, 0], x: [0, (i%2?8:-8), 0], opacity: [.35, 1, .35], scale: [.8, 1.25, .8] }}
            transition={{ duration: 2.5 + (i%5)*.7, repeat: Infinity, delay: i*.12 }}/>)}
          <div className="visual-core"><Atom size={54}/><span>OPTIMIZE</span></div>
          <div className="floating-label label-top"><span className="mini-dot orange"/> EXPLORATION</div>
          <div className="floating-label label-bottom"><span className="mini-dot violet"/> CONVERGENCE</div>
        </div>
      </section>

      <section className="algorithm-grid">
        {Object.entries(algoMeta).map(([key, item], i) => <motion.article key={key} className={`algorithm-card ${key}`} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{delay:.15+i*.12}} whileHover={{y:-5}}>
          <div className="algo-card-top"><span className="algo-index">0{i+1} / ALGORITHM</span><item.icon size={21}/></div>
          <h3>{item.label}</h3><p>{item.desc}</p>
          <div className="algo-tags"><span>{key === "firefly" ? "Brightness" : "Harmony memory"}</span><span>{key === "firefly" ? "Attractiveness" : "Improvisation"}</span></div>
        </motion.article>)}
      </section>

      <Simulation />

      <section className="section-heading" id="lab">
        <div><div className="eyebrow">01 / EXPERIMENT WORKSPACE</div><h2>Configure your experiment</h2><p>Keep the conditions identical to make the comparison meaningful.</p></div>
        <div className="experiment-id"><span className="pulse-dot"/> LIVE SIMULATION ENVIRONMENT</div>
      </section>

      <section className="workspace">
        <div className="config-panel panel">
          <div className="panel-title"><div><FlaskConical size={18}/> <b>Experiment parameters</b></div><span className="muted-code">CONFIG / 01</span></div>
          <label className="field-label">BENCHMARK FUNCTION</label>
          <select value={config.function} onChange={e=>setField("function",e.target.value)}>
            {Object.entries(benchmarks).map(([key,b])=><option key={key} value={key}>{b.name}</option>)}
          </select>
          <div className="function-description">{benchmarks[config.function]?.description || "Loading benchmark details..."}</div>
          <label className="field-label">ALGORITHMS TO COMPARE</label>
          <div className="algorithm-select">
            {Object.entries(algoMeta).map(([key, item])=><button key={key} onClick={()=>toggleAlgo(key)} className={`algo-toggle ${config.algorithms.includes(key)?"selected":""} ${key}`}>
              <span className="toggle-check">{config.algorithms.includes(key)&&<Check size={13}/>}</span><span>{item.label}</span>
            </button>)}
          </div>
          <div className="two-fields">
            <div><label className="field-label">DIMENSIONS</label><input type="number" min="2" max="50" value={config.dimensions} onChange={e=>setField("dimensions",Number(e.target.value))}/></div>
            <div><label className="field-label">POPULATION SIZE</label><input type="number" min="5" max="100" value={config.population} onChange={e=>setField("population",Number(e.target.value))}/></div>
            <div><label className="field-label">ITERATIONS</label><input type="number" min="10" max="1000" value={config.iterations} onChange={e=>setField("iterations",Number(e.target.value))}/></div>
            <div><label className="field-label">REPEAT RUNS</label><input type="number" min="1" max="20" value={config.repeats} onChange={e=>setField("repeats",Number(e.target.value))}/></div>
          </div>
          <div><label className="field-label">RANDOM SEED</label><input type="number" value={config.seed} onChange={e=>setField("seed",Number(e.target.value))}/></div>
          <button className="run-button" onClick={simulate} disabled={loading || config.algorithms.length===0}>
            {loading ? <><RefreshCw className="spin" size={17}/> Running simulation...</> : <><Play size={17} fill="currentColor"/> Run comparison <Zap size={16}/></>}
          </button>
          <p className="micro-note"><Activity size={13}/> Both selected algorithms use the same benchmark, dimension, population, iteration budget and seed schedule.</p>
          {error && <div className="error-box">{error}</div>}
        </div>

        <div className="results-panel">
          <div className="tabs"><button className={activeTab==="overview"?"active":""} onClick={()=>setActiveTab("overview")}>Overview</button><button className={activeTab==="results"?"active":""} onClick={()=>setActiveTab("results")}>Results</button></div>
          {!result ? <div className="empty-state">
            <div className="empty-icon"><BarChart3 size={30}/></div><h3>Your results will appear here</h3><p>Choose a benchmark and run the simulation to reveal convergence behaviour, fitness scores and runtime metrics.</p>
            <div className="empty-steps"><span>01 · Configure</span><span>02 · Simulate</span><span>03 · Compare</span></div>
          </div> : <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} className="result-content">
              {activeTab==="overview" ? <>
                <div className="winner-banner"><div className="winner-symbol"><Target size={21}/></div><div><span className="field-label">BEST MEAN FITNESS IN THIS EXPERIMENT</span><h3>{winnerName || "Comparison result"}</h3><p>{result.interpretation}</p></div></div>
                <div className="metric-grid">
                  {Object.entries(result.results).map(([name,v])=><div className="metric-card" key={name}><span className="metric-name">{algoMeta[name].short} / BEST FITNESS</span><strong>{format(v.best_fitness)}</strong><small>Mean: {format(v.mean_fitness)}</small><div className="accuracy-overview">Mean accuracy: {percent(v.mean_accuracy_pct)}</div></div>)}
                </div>
                <div className="chart-card"><div className="chart-title"><div><b>Convergence overview</b><span>Best objective value by iteration · lower is better</span></div><Activity size={18}/></div>
                  <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid strokeDasharray="3 5" stroke="#273047"/><XAxis dataKey="iteration" stroke="#8993aa"/><YAxis scale="auto" domain={["auto","auto"]} stroke="#8993aa" tickFormatter={v=>Number(v).toExponential(0)}/><Tooltip contentStyle={{background:"#10182a",border:"1px solid #29334a",borderRadius:12}}/><Legend/>{Object.keys(result.results).map(name=><Line key={name} type="monotone" dataKey={name} name={algoMeta[name].label} stroke={algoMeta[name].color} dot={false} strokeWidth={2.5} isAnimationActive animationDuration={1200}/>)}</LineChart></ResponsiveContainer></div>
                </div>
              </> : <>
                <div className="results-header"><div><span className="field-label">EXPERIMENT #{result.experiment_id}</span><h3>Performance breakdown</h3></div><button className="export-button" onClick={downloadCsv}><Download size={15}/> Export CSV</button></div>
                <div className="table-wrap"><table><thead><tr><th>METRIC</th>{Object.keys(result.results).map(k=><th key={k}>{algoMeta[k].short}</th>)}</tr></thead><tbody>
                  <tr><td>Mean optimization accuracy ↑</td>{Object.values(result.results).map((v,i)=><td className="accuracy-value" key={i}>{percent(v.mean_accuracy_pct)}</td>)}</tr>
                  <tr><td>Best optimization accuracy ↑</td>{Object.values(result.results).map((v,i)=><td key={i}>{percent(v.best_accuracy_pct)}</td>)}</tr>
                  <tr><td>Success rate (error ≤ 0.001) ↑</td>{Object.values(result.results).map((v,i)=><td key={i}>{percent(v.success_rate_pct)}</td>)}</tr>
                  <tr><td>Mean absolute error ↓</td>{Object.values(result.results).map((v,i)=><td key={i}>{v.mean_absolute_error==null?'N/A':format(v.mean_absolute_error)}</td>)}</tr>
                  <tr><td>Best fitness ↓</td>{Object.values(result.results).map((v,i)=><td key={i}>{format(v.best_fitness)}</td>)}</tr>
                  <tr><td>Mean fitness ↓</td>{Object.values(result.results).map((v,i)=><td key={i}>{format(v.mean_fitness)}</td>)}</tr>
                  <tr><td>Std. deviation ↓</td>{Object.values(result.results).map((v,i)=><td key={i}>{format(v.std_fitness)}</td>)}</tr>
                  <tr><td>Mean runtime (ms) ↓</td>{Object.values(result.results).map((v,i)=><td key={i}>{v.mean_execution_time_ms.toFixed(2)}</td>)}</tr>
                </tbody></table></div>
                <div className="chart-card"><div className="chart-title"><div><b>Optimization accuracy comparison</b><span>Mean closeness score across {result.config.repeats} run(s) · higher is better</span></div><Target size={18}/></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={barData}><CartesianGrid strokeDasharray="3 5" stroke="#273047"/><XAxis dataKey="name" stroke="#8993aa"/><YAxis domain={[0,100]} tickFormatter={v=>v+'%'} stroke="#8993aa"/><Tooltip formatter={v=>percent(v)} contentStyle={{background:"#10182a",border:"1px solid #29334a",borderRadius:12}}/><Bar dataKey="accuracy" name="Mean accuracy" fill="#53d8aa" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer></div></div>
                <div className="accuracy-explainer">Accuracy is a bounded optimization closeness score: 100 / (1 + |best fitness − optimum| / max(1, |optimum|)). The benchmark optimum is 0. Mean accuracy averages individual run scores. Success rate is the percentage of runs within 0.001 of the optimum. This is not classification accuracy.</div>
                <div className="chart-card"><div className="chart-title"><div><b>Mean fitness comparison</b><span>Across {result.config.repeats} run(s)</span></div><BarChart3 size={18}/></div>
                  <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={barData}><CartesianGrid strokeDasharray="3 5" stroke="#273047"/><XAxis dataKey="name" stroke="#8993aa"/><YAxis stroke="#8993aa"/><Tooltip contentStyle={{background:"#10182a",border:"1px solid #29334a",borderRadius:12}}/><Bar dataKey="fitness" fill="#8b9cff" radius={[7,7,0,0]} isAnimationActive/></BarChart></ResponsiveContainer></div>
                </div>
                <div className="method-note"><b>Interpretation:</b> For minimization problems, lower fitness is better. Compare mean fitness and standard deviation across repeated runs; use runtime as a secondary efficiency measure.</div>
              </>}
            </motion.div>
          </AnimatePresence>}
        </div>
      </section>

      <section className="method-section" id="methodology">
        <div className="section-heading"><div><div className="eyebrow">02 / METHODOLOGY</div><h2>Two ideas. One objective.</h2><p>Different natural metaphors, tested under a common experimental setup.</p></div></div>
        <div className="method-grid">
          <div className="method-card firefly-method"><div className="method-icon"><Flame/></div><span className="field-label">FIREFLY ALGORITHM</span><h3>Follow the brighter signal.</h3><p>Each firefly represents a candidate solution. In a minimization problem, a lower objective value means a brighter firefly. Less bright fireflies move towards brighter ones, with distance-dependent attraction and a random component.</p><div className="formula">β(r) = β₀ e<sup>−γr²</sup></div></div>
          <div className="method-card harmony-method"><div className="method-icon"><Waves/></div><span className="field-label">HARMONY SEARCH</span><h3>Improvise a better harmony.</h3><p>A harmony memory stores candidate solutions. A new harmony is generated by considering values from memory, optionally adjusting them, or selecting random values. Better candidates replace weaker ones.</p><div className="formula">HMCR · PAR · BW</div></div>
        </div>
      </section>

      <section className="history-section" id="history">
        <div className="section-heading"><div><div className="eyebrow">03 / EXPERIMENT LOG</div><h2>Recent experiments</h2><p>Past runs stored in the local SQLite database.</p></div><button className="refresh-button" onClick={()=>fetchExperiments().then(setHistory)}><RefreshCw size={15}/> Refresh</button></div>
        <div className="history-panel panel">
          {history.length===0 ? <div className="history-empty"><History size={22}/> No saved experiments yet. Run your first comparison above.</div> :
            <div className="history-list">{history.map(item=><div className="history-row" key={item.id}><span className="history-number">#{item.id}</span><div className="history-main"><b>{item.function.toUpperCase()}</b><span>{item.dimensions}D · {item.population} population · {item.iterations} iterations · {item.repeats} run(s)</span></div><span className="history-winner">{item.winner==="insufficient_comparison"?"Single algorithm":algoMeta[item.winner]?.short || item.winner}</span><span className="history-date">{new Date(item.created_at+"Z").toLocaleString()}</span></div>)}</div>}
        </div>
      </section>
      <footer><div className="brand"><span className="brand-mark"><Atom size={17}/></span><span>NI<span className="brand-accent">LAB</span></span></div><span>Nature-Inspired Computing · Academic AAT Simulation</span><span>FA × HSA / 2026</span></footer>
    </main>
  </div>;
}

export default App;
