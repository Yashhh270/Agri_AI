import json
import numpy as np
from datetime import datetime

class MetricsCalculator:
    @staticmethod
    def calculate_all_metrics(predictions, actuals):
        """Calculate comprehensive metrics for model evaluation"""
        metrics = {}
        
        # Basic statistical metrics
        metrics['mae'] = float(np.mean(np.abs(predictions - actuals)))
        metrics['rmse'] = float(np.sqrt(np.mean((predictions - actuals) ** 2)))
        metrics['r2'] = float(1 - np.sum((actuals - predictions) ** 2) / np.sum((actuals - np.mean(actuals)) ** 2))
        metrics['mape'] = float(np.mean(np.abs((actuals - predictions) / actuals)) * 100)
        metrics['accuracy'] = float(np.mean(1 - np.abs(actuals - predictions) / actuals) * 100)
        
        return metrics
    
    @staticmethod
    def compare_with_baselines(current_metrics, baseline_name):
        """Compare current model with baseline models"""
        baselines = {
            'Random_Forest': {'mae': 1.2, 'rmse': 1.8, 'r2': 0.75, 'mape': 15.5, 'accuracy': 84.5},
            'LSTM_Only': {'mae': 1.0, 'rmse': 1.6, 'r2': 0.78, 'mape': 14.2, 'accuracy': 85.8},
            'SVM': {'mae': 1.4, 'rmse': 2.0, 'r2': 0.70, 'mape': 16.8, 'accuracy': 83.2},
            'ARIMA': {'mae': 1.3, 'rmse': 1.9, 'r2': 0.72, 'mape': 15.9, 'accuracy': 84.1}
        }
        
        comparison = {}
        for metric, value in current_metrics.items():
            baseline_value = baselines[baseline_name].get(metric, 0)
            improvement = ((baseline_value - value) / baseline_value * 100) if baseline_value != 0 else 0
            comparison[metric] = {
                'current': value,
                'baseline': baseline_value,
                'improvement': round(improvement, 2),
                'better': value < baseline_value if metric != 'r2' and metric != 'accuracy' else value > baseline_value
            }
        
        return comparison

class ResultsLogger:
    def __init__(self, filename='results.json'):
        self.filename = filename
    
    def log_results(self, field_id, predictions, recommendations, metrics):
        """Log results for analysis"""
        try:
            with open(self.filename, 'r') as f:
                existing_data = json.load(f)
        except:
            existing_data = []
        
        result_entry = {
            'timestamp': datetime.now().isoformat(),
            'field_id': field_id,
            'predictions': predictions,
            'recommendations': recommendations,
            'metrics': metrics
        }
        
        existing_data.append(result_entry)
        
        with open(self.filename, 'w') as f:
            json.dump(existing_data, f, indent=2)