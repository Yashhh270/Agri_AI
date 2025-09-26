import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

class SimpleAgricultureModel:
    """
    A simplified model using only RandomForestRegressor for predictions.
    This approach is more robust, easier to debug, and avoids complex,
    conflicting logic.
    """
    def __init__(self):
        # Initialize a single, powerful RandomForestRegressor model
        self.model = RandomForestRegressor(
            n_estimators=100, 
            random_state=42,
            max_depth=10,
            min_samples_leaf=3
        )
        # Define the feature and target columns
        self.feature_columns = ['temperature', 'humidity', 'soil_moisture', 'soil_nutrients', 'rainfall']
        self.target_columns = ['yield_potential', 'pest_risk', 'disease_risk']
        self.is_trained = False

    def train(self, data: pd.DataFrame):
        """
        Train the RandomForestRegressor model.
        """
        try:
            print("Preparing data for training...")
            X = data[self.feature_columns]
            y = data[self.target_columns]
            
            print("Training Random Forest model...")
            self.model.fit(X, y)
            
            self.is_trained = True
            print("Model training completed successfully!")
            return True
            
        except Exception as e:
            print(f"An error occurred during training: {e}")
            self.is_trained = False
            return False

    def predict(self, recent_data: pd.DataFrame):
        """
        Make predictions using the trained Random Forest model.
        It predicts based on the most recent sensor readings.
        """
        if not self.is_trained:
            print("Model is not trained yet. Returning default values.")
            return [5.0, 40.0, 35.0] # Default prediction if not trained
        
        try:
            # Get the latest row of data for prediction
            latest_features = recent_data[self.feature_columns].tail(1)
            
            if latest_features.empty:
                print("No data provided for prediction. Returning default values.")
                return [5.0, 40.0, 35.0]

            # Predict directly using the model
            prediction = self.model.predict(latest_features)[0]
            
            # Ensure predictions are within a realistic range
            adjusted_yield = max(1.5, min(9.5, prediction[0]))
            adjusted_pest_risk = max(10.0, min(90.0, prediction[1]))
            adjusted_disease_risk = max(10.0, min(90.0, prediction[2]))
            
            final_prediction = [adjusted_yield, adjusted_pest_risk, adjusted_disease_risk]
            
            print(f"Model predicted -> Yield: {final_prediction[0]:.2f}, Pest Risk: {final_prediction[1]:.2f}%, Disease Risk: {final_prediction[2]:.2f}%")
            
            return final_prediction
            
        except Exception as e:
            print(f"An error occurred during prediction: {e}")
            # Return a safe default if any error occurs
            return [5.0, 40.0, 35.0]

class SimpleOptimizer:
    """
    This class can remain the same as you had it.
    It provides recommendations based on the model's predictions.
    """
    def optimize(self, predictions, current_resources):
        yield_pred, pest_risk, disease_risk = predictions
        
        # Simplified logic for recommendations
        if pest_risk > 60 or disease_risk > 60:
            # High risk: focus on mitigation
            recommendation = {
                'water_ml': 30, 'fertilizer_kg': 15,
                'action': 'High-risk detected. Apply targeted pesticide and fungicide. Monitor closely.'
            }
        elif yield_pred < 5.5:
            # Low yield: focus on boosting growth
            recommendation = {
                'water_ml': 40, 'fertilizer_kg': 25,
                'action': 'Low yield potential. Apply nutrient-rich fertilizer and ensure consistent watering.'
            }
        else:
            # Good conditions: maintain health
            recommendation = {
                'water_ml': 35, 'fertilizer_kg': 10,
                'action': 'Field is in good condition. Continue standard maintenance and monitoring.'
            }
            
        # Returning a list of recommendations for consistency with the frontend
        return [recommendation]