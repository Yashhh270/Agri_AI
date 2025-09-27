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

# Cache current conditions so we can persist user edits during the session
current_conditions_cache = data_simulator.get_current_conditions()


def compute_status(temperature: float, humidity: float, moisture: float) -> str:
    """Compute status string based on thresholds used in the dashboard."""
    is_optimal = (22 <= temperature <= 28) and (60 <= humidity <= 75) and (50 <= moisture <= 65)
    needs_attention = (temperature > 32 or temperature < 15) or (humidity > 85) or (moisture < 30 or moisture > 75)
    if needs_attention:
        return 'Needs Attention'
    if is_optimal:
        return 'Optimal'
    return 'Good'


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

        # Use cached conditions (which may include user edits)
        current_conditions = current_conditions_cache.get(field_id, {})

        # Ensure status exists on current conditions
        if current_conditions:
            temp = float(current_conditions.get('temperature', 25))
            humidity = float(current_conditions.get('humidity', 65))
            moisture = float(current_conditions.get('soil_moisture', 50))
            current_conditions['status'] = compute_status(temp, humidity, moisture)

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


@app.route('/update_field', methods=['POST'])
def update_field():
    """Accept user-edited conditions for a field, persist them in-session, and return predictions."""
    try:
        payload = request.get_json(force=True) or {}
        field_id = payload.get('field_id')
        if not field_id:
            return jsonify({'error': 'field_id is required'}), 400

        # Extract features (coerce to float)
        required = ['temperature', 'humidity', 'soil_moisture', 'soil_nutrients', 'rainfall']
        missing = [k for k in required if k not in payload]
        if missing:
            return jsonify({'error': f"missing fields: {missing}"}), 400

        features = {
            'temperature': float(payload['temperature']),
            'humidity': float(payload['humidity']),
            'soil_moisture': float(payload['soil_moisture']),
            'soil_nutrients': float(payload['soil_nutrients']),
            'rainfall': float(payload['rainfall']),
        }

        # Update cache and status
        status = compute_status(features['temperature'], features['humidity'], features['soil_moisture'])
        updated_conditions = {**features, 'status': status}
        current_conditions_cache[field_id] = updated_conditions

        # Predict from a single-row DataFrame
        df = pd.DataFrame([{
            'temperature': features['temperature'],
            'humidity': features['humidity'],
            'soil_moisture': features['soil_moisture'],
            'soil_nutrients': features['soil_nutrients'],
            'rainfall': features['rainfall'],
        }])
        preds = model.predict(df)
        predictions = {
            'yield': preds[0],
            'pest_risk': preds[1],
            'disease_risk': preds[2]
        }

        recommendations = optimizer.optimize(preds, current_resources=updated_conditions)

        return jsonify({
            'field_id': field_id,
            'updated_conditions': updated_conditions,
            'predictions': predictions,
            'recommendations': recommendations
        })
    except Exception as e:
        print(f"Error in update_field: {e}")
        return jsonify({'error': 'Failed to update field and predict'}), 500


@app.route('/results')
def results():
    """Renders the results page. Data will be loaded by results.js from localStorage."""
    return render_template('results.html',
                           current_date=datetime.now().strftime('%Y-%m-%d %H:%M:%S'))


@app.route('/get_field_data')
def get_field_data():
    """Provides current conditions for all fields for the dashboard (from cache)."""
    return jsonify(current_conditions_cache)


if __name__ == '__main__':
    app.run(debug=True)
