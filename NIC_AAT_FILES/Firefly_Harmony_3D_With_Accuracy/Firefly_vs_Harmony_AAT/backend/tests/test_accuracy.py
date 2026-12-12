import unittest
from app.accuracy import accuracy_metrics, reference_optimum
from app.lab import simulate
from app.main import app
from app import database
from fastapi.testclient import TestClient
from tempfile import TemporaryDirectory
from pathlib import Path

class AccuracyTest(unittest.TestCase):
    def test_formula(self):
        self.assertEqual(accuracy_metrics(0, 0)['accuracy_pct'], 100)
        self.assertEqual(accuracy_metrics(1, 0)['accuracy_pct'], 50)
        self.assertAlmostEqual(accuracy_metrics(0.01, 0)['accuracy_pct'], 100/1.01)
        self.assertTrue(accuracy_metrics(0.001, 0)['target_reached'])
        self.assertFalse(accuracy_metrics(0.002, 0)['target_reached'])
        self.assertIsNone(accuracy_metrics(1, None)['accuracy_pct'])
    def test_reference(self):
        self.assertEqual(reference_optimum('rosenbrock','min',-2,2),0)
        self.assertIsNone(reference_optimum('rosenbrock','min',-2,0))
        self.assertIsNone(reference_optimum('sphere','max',-2,2))
        self.assertEqual(reference_optimum('custom','max',-2,2,8),8)
    def test_live(self):
        for algo in ('firefly','harmony'):
            c=dict(algorithm=algo,function='sphere',dimensions=2,population=3,iterations=5,lower=-5,upper=5,seed=42,initial=[[1,1],[2,2],[3,3]])
            result=simulate(c)
            for f in result['frames']:
                self.assertAlmostEqual(f['accuracy_pct'],100/(1+abs(f['bestEver'])))
            self.assertEqual(result['accuracy_pct'],result['frames'][-1]['accuracy_pct'])
    def test_comparison_and_csv(self):
        old=database.DB_PATH
        try:
            with TemporaryDirectory() as tmp:
                database.DB_PATH=Path(tmp)/'test.db'
                with TestClient(app) as client:
                    r=client.post('/api/compare',json=dict(function='sphere',dimensions=2,population=5,iterations=10,repeats=3,seed=42))
                    self.assertEqual(r.status_code,200,r.text)
                    data=r.json()
                    for v in data['results'].values():
                        self.assertAlmostEqual(v['mean_accuracy_pct'],sum(100/(1+abs(x['best_fitness'])) for x in v['runs'])/3)
                    csv=client.get(f"/api/experiments/{data['experiment_id']}/csv")
                    self.assertEqual(csv.status_code,200)
                    self.assertIn('mean_accuracy_pct',csv.text)
                    self.assertIn('success_rate_pct',csv.text)
        finally:
            database.DB_PATH=old
