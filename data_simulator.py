import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import random

class AgricultureDataSimulator:
    def __init__(self, n_fields=5, n_days=365):
        self.n_fields = n_fields
        self.n_days = n_days
        self.fields = [f'Field_{i+1}' for i in range(n_fields)]
        
    def generate_sensor_data(self):
        """Generate synthetic sensor data with realistic field conditions"""
        dates = [datetime.now() - timedelta(days=x) for x in range(self.n_days)]
        data = []
        
        for field in self.fields:
            # More realistic field characteristics with stronger correlation
            field_quality = random.uniform(0.3, 1.0)  # Overall field quality
            
            # Determine field status based on quality
            if field_quality < 0.5:
                field_status = "Needs Attention"
                base_yield_factor = 0.6  # Lower base yield for poor fields
                base_risk_factor = 1.4   # Higher base risk for poor fields
            elif field_quality < 0.8:
                field_status = "Good"
                base_yield_factor = 0.85
                base_risk_factor = 1.0
            else:
                field_status = "Optimal"
                base_yield_factor = 1.0
                base_risk_factor = 0.6
            
            field_factors = {
                'fertility': max(0.3, field_quality * random.uniform(0.8, 1.2)),
                'drainage': max(0.3, field_quality * random.uniform(0.8, 1.2)),
                'sun_exposure': max(0.5, field_quality * random.uniform(0.8, 1.2))
            }
            
            for date in dates:
                # Seasonal variations - FIXED: Use cosine for better seasonal representation
                day_of_year = date.timetuple().tm_yday
                # Use cosine to have peak in summer (day 172 = June 21) and trough in winter
                seasonal_factor = 0.7 + 0.3 * np.cos(2 * np.pi * (day_of_year - 172) / 365)
                
                # Base values influenced by field quality - FIXED TEMPERATURE RANGE
                # More realistic temperature range: 15°C to 30°C average
                base_temp = 22.5 + 7.5 * np.cos(2 * np.pi * (day_of_year - 172) / 365)
                temperature = base_temp + random.gauss(0, 2)
                
                # More realistic humidity range
                base_humidity = 67.5 + 7.5 * np.sin(2 * np.pi * day_of_year / 365)
                humidity = base_humidity + random.gauss(0, 5)
                
                # Soil parameters strongly tied to field quality - FIXED RANGES
                soil_moisture = max(30, min(80, 55 * field_factors['drainage'] + 
                                10 * np.sin(2 * np.pi * day_of_year / 365) + 
                                random.gauss(0, 3)))
                
                soil_nutrients = max(40, min(90, 65 * field_factors['fertility'] + 
                                10 * np.cos(2 * np.pi * day_of_year / 365) + 
                                random.gauss(0, 4)))
                
                rainfall = max(0, random.gauss(2, 2))
                
                # Yield calculation with field quality as primary factor
                base_yield = (
                    field_factors['fertility'] * 0.35 +
                    field_factors['sun_exposure'] * 0.25 +
                    field_factors['drainage'] * 0.20 +
                    0.10 * min(humidity/100, 0.8) +
                    0.10 * min(rainfall/20, 0.5)
                ) * 10  # Scale to 0-10 range
                
                # Apply field quality factor and seasonal variation
                yield_potential = base_yield * base_yield_factor * (0.8 + 0.4 * seasonal_factor)
                yield_potential += random.gauss(0, 0.5)
                
                # Realistic yield ranges based on field status
                if field_status == "Needs Attention":
                    yield_potential = max(3.0, min(6.5, yield_potential))
                elif field_status == "Good":
                    yield_potential = max(4.5, min(8.5, yield_potential))
                else:  # Optimal
                    yield_potential = max(6.0, min(9.5, yield_potential))
                
                # Risk factors with realistic correlation to field quality
                base_pest_risk = (
                    0.3 * max(0, temperature - 25) +
                    0.4 * max(0, humidity - 70) +
                    0.3 * (100 - soil_nutrients)
                ) * base_risk_factor
                
                base_disease_risk = (
                    0.4 * max(0, humidity - 75) +
                    0.4 * max(0, soil_moisture - 70) +
                    0.2 * (100 - field_factors['drainage'] * 100)
                ) * base_risk_factor
                
                pest_risk = max(10, min(90, base_pest_risk + random.gauss(0, 5)))
                disease_risk = max(10, min(90, base_disease_risk + random.gauss(0, 5)))
                
                data.append({
                    'date': date,
                    'field_id': field,
                    'temperature': round(temperature, 2),
                    'humidity': round(humidity, 2),
                    'soil_moisture': round(soil_moisture, 2),
                    'soil_nutrients': round(soil_nutrients, 2),
                    'rainfall': round(rainfall, 2),
                    'yield_potential': round(yield_potential, 2),
                    'pest_risk': round(pest_risk, 2),
                    'disease_risk': round(disease_risk, 2),
                    'field_status': field_status
                })
        
        return pd.DataFrame(data)

    def get_current_conditions(self):
        df = self.generate_sensor_data()
        
        # Sort by date to ensure the last entry is always the most recent
        df_sorted = df.sort_values(by='date', ascending=False)
        
        # Get the first (most recent) entry for each field
        latest_data = df_sorted.groupby('field_id').first()
        
        # Convert the DataFrame to dictionary
        conditions_dict = latest_data.to_dict(orient='index')
        
        # Override status based on actual current conditions rather than field quality
        for field_id, conditions in conditions_dict.items():
            temp = conditions.get('temperature', 25)
            humidity = conditions.get('humidity', 65)
            moisture = conditions.get('soil_moisture', 50)
            
            # Use more balanced criteria for status determination
            is_optimal = (20 <= temp <= 28) and (55 <= humidity <= 75) and (45 <= moisture <= 70)
            needs_attention = (temp > 35 or temp < 10) or (humidity > 85 or humidity < 40) or (moisture < 25 or moisture > 80)
            
            if needs_attention:
                conditions['status'] = 'Needs Attention'
            elif is_optimal:
                conditions['status'] = 'Optimal'
            else:
                conditions['status'] = 'Good'
        
        return conditions_dict

    def generate_field_stats(self):
        """Generate summary statistics for each field"""
        realtime_data = self.get_current_conditions()
        stats = {}
        
        for field, data in realtime_data.items():
            # Calculate field health score
            health_score = (
                (max(0, 100 - abs(data['temperature'] - 24) * 2) +  # Optimal temp: 24°C
                 max(0, 100 - abs(data['humidity'] - 65) * 1.5) +   # Optimal humidity: 65%
                 max(0, 100 - abs(data['soil_moisture'] - 55) * 1.5) + # Optimal moisture: 55%
                 data['soil_nutrients']) / 4                        # Nutrients contribute directly
            )
            
            stats[field] = {
                **data,
                'health_score': round(health_score, 1),
                'priority': 'High' if health_score < 50 else 'Medium' if health_score < 70 else 'Low'
            }
        
        return stats