import ast, math, time
import numpy as np
from fastapi import APIRouter, HTTPException
from .accuracy import accuracy_metrics, reference_optimum, TOLERANCE
router=APIRouter()

def objective(name, expression, d):
    if name=='sphere': return lambda x: float(np.sum(x*x))
    if name=='rastrigin': return lambda x: float(10*d+np.sum(x*x-10*np.cos(2*np.pi*x)))
    if name=='rosenbrock': return lambda x: float(np.sum(100*(x[1:]-x[:-1]**2)**2+(1-x[:-1])**2))
    tree=ast.parse(expression.replace('^','**'),mode='eval')
    funcs={k:getattr(math,k) for k in ('sin','cos','sqrt','exp','log','fabs')}
    def calc(n,env):
        if isinstance(n,ast.Constant) and type(n.value) in (int,float): return n.value
        if isinstance(n,ast.Name): return env[n.id]
        if isinstance(n,ast.UnaryOp) and isinstance(n.op,(ast.USub,ast.UAdd)): return (-1 if isinstance(n.op,ast.USub) else 1)*calc(n.operand,env)
        if isinstance(n,ast.BinOp):
            a,b=calc(n.left,env),calc(n.right,env)
            if isinstance(n.op,ast.Add): return a+b
            if isinstance(n.op,ast.Sub): return a-b
            if isinstance(n.op,ast.Mult): return a*b
            if isinstance(n.op,ast.Div): return a/b
            if isinstance(n.op,ast.Pow):
                if abs(b)>100: raise ValueError('Exponent too large')
                return a**b
        if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id in funcs and len(n.args)==1 and not n.keywords: return funcs[n.func.id](calc(n.args[0],env))
        raise ValueError('Unsupported expression')
    return lambda x: float(calc(tree.body,{'pi':math.pi,**{f'x{i+1}':float(v) for i,v in enumerate(x)}}))

def simulate(c, trace=True):
    d,n,it=int(c['dimensions']),int(c['population']),int(c['iterations']); lo,hi=float(c['lower']),float(c['upper']); algo=c['algorithm']; sign=1 if c.get('mode','min')=='min' else -1
    if not (2<=d<=8 and 2<=n<=30 and 1<=it<=200 and math.isfinite(lo) and math.isfinite(hi) and lo<hi): raise ValueError('Use dimensions 2–8, size 2–30, iterations 1–200 and finite ordered bounds')
    if algo not in ('firefly','harmony'): raise ValueError('Unknown algorithm')
    alpha,beta,gamma,hmcr,par,bw=[float(c.get(k,v)) for k,v in [('alpha',.25),('beta',1),('gamma',1),('hmcr',.9),('par',.3),('bw',.1)]]
    if not all(math.isfinite(v) and v>=0 for v in (alpha,beta,gamma,hmcr,par,bw)) or hmcr>1 or par>1: raise ValueError('Parameters must be nonnegative; HMCR and PAR must be <= 1')
    rng=np.random.default_rng(int(c.get('seed',42))); f=objective(c['function'],c.get('expression','x1*x1+x2*x2'),d); count=0; frames=[]; curve=[]; start=time.perf_counter(); budget=int(c.get('budget',10000000))
    reference=reference_optimum(c['function'], c.get('mode','min'), lo, hi, c.get('reference'))
    def evaluate(x):
        nonlocal count
        count+=1; y=f(x)
        if not math.isfinite(y): raise ValueError('Objective returned non-finite value')
        return y
    p=np.array(c['initial'],dtype=float) if c.get('initial') else rng.uniform(lo,hi,(n,d))
    if p.shape!=(n,d) or not np.isfinite(p).all() or np.any(p<lo) or np.any(p>hi): raise ValueError('Initial matrix must have size rows × dimensions and be inside bounds')
    s=np.array([evaluate(x) for x in p]); best=float(s[np.argmin(sign*s)]); solution=p[np.argmin(sign*s)].copy()
    def emit(k,stage,detail,**extra):
        nonlocal best,solution
        b=int(np.argmin(sign*s)); w=int(np.argmax(sign*s))
        if sign*s[b]<sign*best: best=float(s[b]); solution=p[b].copy()
        metrics=accuracy_metrics(best,reference)
        if stage in ('Initialized','Iteration complete'): curve.append({'iteration':k,'evaluations':count,'best':best,**metrics})
        if trace:
            if len(frames)>=18000: raise ValueError('Too many animation steps; reduce size or iterations')
            frames.append(dict(iteration=k,stage=stage,detail=detail,positions=p.tolist(),fitness=s.tolist(),bestIndex=b,worstIndex=w,best=float(s[b]),worst=float(s[w]),average=float(s.mean()),std=float(s.std()),bestEver=best,solution=solution.tolist(),evaluations=count,**metrics,**extra))
    emit(0,'Initialized',f'Initial objective evaluations: {s.tolist()}')
    for k in range(1,it+1):
        if count>=budget: break
        if algo=='firefly':
            for i in range(n):
                for j in range(n):
                    if count>=budget: break
                    if sign*s[j]>=sign*s[i]: continue
                    old=p[i].copy(); target=p[j].copy(); r=float(np.linalg.norm(old-target)); b=beta*math.exp(-gamma*r*r); noise=alpha*(rng.random(d)-.5); raw=old+b*(target-old)+noise; new=np.clip(raw,lo,hi); p[i]=new; s[i]=evaluate(new)
                    emit(k,'Firefly movement',f'F{i+1} toward F{j+1}: r = ||{old.tolist()} - {target.tolist()}|| = {r:.8g}; beta = {beta} exp(-{gamma} × {r:.8g}²) = {b:.8g}; x new = {old.tolist()} + {b:.8g} × ({target.tolist()} - {old.tolist()}) + {noise.tolist()} = {raw.tolist()}; clipped = {new.tolist()}; f(new) = {s[i]:.8g}',active=i,target=j,old=old.tolist(),new=new.tolist(),targetPosition=target.tolist(),distance=r,attractiveness=b,randomVector=noise.tolist())
        else:
            candidate=[]
            for j in range(d):
                u=float(rng.random()); source=-1
                if u<hmcr:
                    source=int(rng.integers(n)); base=float(p[source,j]); v=float(rng.random())
                    delta=float(bw*rng.uniform(-1,1)) if v<par else 0.
                    value=float(np.clip(base+delta,lo,hi))
                    emit(k,'Memory consideration',f'{u:.6f} < HMCR {hmcr}: copy H{source+1}, x{j+1} = {base:.8g}; PAR draw {v:.6f}, threshold {par}',candidate=candidate+[base],source=source,variable=j,sourceValue=base,memoryDraw=u,pitchDraw=v,adjustment=0.,pitchApplied=False)
                    if v<par:
                        emit(k,'Pitch adjustment',f'{v:.6f} < PAR {par}: clip({base:.8g} + {delta:.8g}, {lo}, {hi}) = {value:.8g}',candidate=candidate+[value],source=source,variable=j,sourceValue=base,memoryDraw=u,pitchDraw=v,adjustment=delta,pitchApplied=True)
                else:
                    value=float(rng.uniform(lo,hi)); detail=f'{u:.6f} >= HMCR {hmcr}: uniform({lo}, {hi}) = {value:.8g}'
                    emit(k,'Random selection',detail,candidate=candidate+[value],source=-1,variable=j,sourceValue=value,memoryDraw=u,pitchApplied=False)
                candidate.append(value)
            y=evaluate(np.array(candidate)); w=int(np.argmax(sign*s)); old_worst=float(s[w]); accepted=bool(sign*y<sign*old_worst); emit(k,'Evaluate candidate',f'f({candidate}) = {y:.8g}; worst = {old_worst:.8g}; '+('replace' if accepted else 'reject'),candidate=candidate,candidateFitness=y,active=w,accepted=accepted,oldWorst=old_worst)
            if accepted: p[w]=candidate; s[w]=y
            emit(k,'Memory updated' if accepted else 'Candidate rejected',f'Candidate fitness {y:.8g}; '+(f'replaced H{w+1} (old fitness {old_worst:.8g})' if accepted else f'kept H{w+1} (fitness {old_worst:.8g})'),candidate=candidate,active=w,candidateFitness=y,accepted=accepted,oldWorst=old_worst)
        emit(k,'Iteration complete',f'Completed iteration {k}')
    return dict(frames=frames,curve=curve,best=best,reference_optimum=reference,tolerance=TOLERANCE,**accuracy_metrics(best,reference),solution=solution.tolist(),evaluations=count,time_ms=(time.perf_counter()-start)*1000)

@router.post('/api/lab')
def lab(c:dict):
    try: return simulate(c)
    except (ValueError,TypeError,KeyError,ArithmeticError,SyntaxError) as e: raise HTTPException(400,str(e))
