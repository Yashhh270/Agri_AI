from flask import Flask, render_template, request, jsonify
from data_simulator import AgricultureDataSimulator
from models import SimpleAgricultureModel, SimpleOptimizer
from utils import MetricsCalculator
import pandas as pd
from datetime import datetime

app = Flask(__name__)

# Initialize components
data_simulator = AgricultureDataSimulator()
model = SimpleAgricultureModel()
optimizer = SimpleOptimizer()
metrics_calculator = MetricsCalculator()

# Generate and train on sample data
print("Generating training data...")
training_data = data_simulator.generate_sensor_data()
print(f"Training data shape: {training_data.shape}")
print("Training model...")
model.train(training_data)
print("Model training completed!")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/analyze/<field_id>', methods=['POST'])
@app.route('/analyze/<field_id>', methods=['POST'])
def analyze_field(field_id):
    
    try:
        # Get historical data for the selected field
        all_data = data_simulator.generate_sensor_data()
        recent_data = all_data[all_data['field_id'] == field_id].tail(7)
        
        if recent_data.empty:
            return jsonify({'error': 'Not enough data to analyze'}), 400

        # Get current conditions for display
        current_conditions = data_simulator.get_current_conditions().get(field_id, {})
        
        # Add status to current_conditions
        if current_conditions:
            # Determine status based on conditions
            temp = current_conditions.get('temperature', 25)
            humidity = current_conditions.get('humidity', 65)
            moisture = current_conditions.get('soil_moisture', 50)
            
            is_optimal = (22 <= temp <= 28) and (60 <= humidity <= 75) and (50 <= moisture <= 65)
            needs_attention = (temp > 32 or temp < 15) or (humidity > 85) or (moisture < 30 or moisture > 75)
            
            if needs_attention:
                current_conditions['status'] = 'Needs Attention'
            elif is_optimal:
                current_conditions['status'] = 'Optimal'
            else:
                current_conditions['status'] = 'Good'
        
        # Get model predictions as a list [yield, pest_risk, disease_risk]
        predictions_list = model.predict(recent_data)
        
        predictions_dict = {
            'yield': predictions_list[0],
            'pest_risk': predictions_list[1],
            'disease_risk': predictions_list[2]
        }
        
        # Get actual values from the most recent data point for comparison
        actuals = recent_data[model.target_columns].iloc[-1].values
        
        # Calculate performance metrics
        metrics = metrics_calculator.calculate_all_metrics(predictions_list, actuals)
        comparison = metrics_calculator.compare_with_baselines(metrics, 'Random_Forest')
        
        # Get optimization recommendations
        recommendations = optimizer.optimize(predictions_list, current_conditions)
        
        # Construct the complete result object
        result_data = {
            'field_id': field_id,
            'predictions': predictions_dict,
            'recommendations': recommendations,
            'metrics': metrics,
            'comparison': comparison,
            'current_conditions': current_conditions
        }
        
        return jsonify(result_data)

    except Exception as e:
        print(f"Error during analysis for {field_id}: {e}")
        return jsonify({'error': 'An internal error occurred during analysis.'}), 500

@app.route('/results')
def results():
    """Renders the results page. Data will be loaded by results.js from localStorage."""
    return render_template('results.html', 
                         current_date=datetime.now().strftime('%Y-%m-%d %H:%M:%S'))

@app.route('/get_field_data')
def get_field_data():
    """Provides current conditions for all fields for the dashboard."""
    return jsonify(data_simulator.get_current_conditions())

if __name__ == '__main__':
    app.run(debug=True)