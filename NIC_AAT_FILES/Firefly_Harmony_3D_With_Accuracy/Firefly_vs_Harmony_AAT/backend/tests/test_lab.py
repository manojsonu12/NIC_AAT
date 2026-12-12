import unittest
from app.lab import simulate, objective
import numpy as np
class LabTest(unittest.TestCase):
 def test_objective(self):
  self.assertEqual(objective('sphere','',2)(np.array([3,4])),25)
  self.assertEqual(objective('custom','x1^2+x2^2',2)(np.array([3,4])),25)
 def test_runs(self):
  for a in ['firefly','harmony']:
   c=dict(algorithm=a,function='sphere',dimensions=2,population=4,iterations=5,lower=-5,upper=5,seed=42)
   r=simulate(c); self.assertEqual(r['frames'],simulate(c)['frames'])
   for f in r['frames']:
    self.assertTrue(np.allclose(f['fitness'],np.sum(np.array(f['positions'])**2,axis=1)))
    self.assertAlmostEqual(f['average'],np.mean(f['fitness']))
   self.assertLessEqual(r['best'],r['frames'][0]['best'])
 def test_firefly_movement_trace(self):
  c=dict(algorithm='firefly',function='sphere',dimensions=2,population=3,iterations=2,lower=-5,upper=5,seed=8,initial=[[3,4],[1,1],[0,0]],alpha=.25,beta=1,gamma=.1)
  r=simulate(c); moves=[f for f in r['frames'] if f['stage']=='Firefly movement']; self.assertTrue(moves)
  for f in moves:
   old,target=np.array(f['old']),np.array(f['targetPosition']); self.assertAlmostEqual(f['distance'],np.linalg.norm(old-target)); self.assertAlmostEqual(f['attractiveness'],np.exp(-.1*f['distance']**2)); expected=np.clip(old+f['attractiveness']*(target-old)+f['randomVector'],-5,5); self.assertTrue(np.allclose(expected,f['new'])); self.assertTrue(np.allclose(expected,f['positions'][f['active']]))
 def test_harmony_transfer_and_pitch(self):
  c=dict(algorithm='harmony',function='sphere',dimensions=2,population=3,iterations=4,lower=-5,upper=5,seed=10,initial=[[3,4],[1,1],[2,2]],hmcr=1,par=1,bw=.2)
  r=simulate(c); frames=r['frames']; pitch=0
  for i,f in enumerate(frames):
   if f['stage']=='Memory consideration': self.assertEqual(f['candidate'][f['variable']],f['positions'][f['source']][f['variable']])
   if f['stage']=='Pitch adjustment':
    pitch+=1; self.assertAlmostEqual(f['candidate'][f['variable']],np.clip(f['sourceValue']+f['adjustment'],-5,5))
   if f['stage']=='Memory updated': self.assertTrue(np.allclose(f['positions'][f['active']],f['candidate'])); self.assertLess(f['candidateFitness'],f['oldWorst'])
   if f['stage']=='Candidate rejected': self.assertEqual(f['positions'],frames[i-1]['positions'])
  self.assertEqual(pitch,8)
 def test_random_selection_maximization(self):
  c=dict(algorithm='harmony',function='sphere',mode='max',dimensions=2,population=3,iterations=5,lower=-5,upper=5,seed=11,hmcr=0)
  r=simulate(c); self.assertTrue(any(f['stage']=='Random selection' for f in r['frames']))
  for f in r['frames']:
   self.assertEqual(f['best'],max(f['fitness'])); self.assertEqual(f['worst'],min(f['fitness']))
   if f['stage']=='Memory updated': self.assertGreater(f['candidateFitness'],f['oldWorst'])
