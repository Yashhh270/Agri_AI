
document.addEventListener('DOMContentLoaded', function() {
    updateCurrentConditions();
    initializeFieldSelector();
    // Ensure the comparison chart renders (falls back to sample data if backend route missing)
    updateComparisonChart();
});

let fieldData = {};
let editModalEl = null;

async function initializeFieldSelector() {
    try {
        const response = await fetch('/get_field_data');
        fieldData = await response.json();
        updateCurrentConditions();
    } catch (error) {
        console.error('Error loading field data:', error);
        // Provide fallback data with status field
        fieldData = {
            "Field_1": {"temperature": 25.5, "humidity": 65.2, "soil_moisture": 45.8, "soil_nutrients": 62.3, "status": "Optimal"},
            "Field_2": {"temperature": 23.1, "humidity": 70.8, "soil_moisture": 52.1, "soil_nutrients": 58.7, "status": "Good"},
            "Field_3": {"temperature": 27.3, "humidity": 58.4, "soil_moisture": 38.9, "soil_nutrients": 55.2, "status": "Needs Attention"},
            "Field_4": {"temperature": 22.7, "humidity": 75.3, "soil_moisture": 61.5, "soil_nutrients": 67.8, "status": "Optimal"},
            "Field_5": {"temperature": 26.8, "humidity": 62.1, "soil_moisture": 42.3, "soil_nutrients": 53.6, "status": "Good"}
        };
        updateCurrentConditions();
    }
}

function updateCurrentConditions() {
    if (Object.keys(fieldData).length === 0) {
        document.getElementById('currentConditions').innerHTML = '<p>Loading field data...</p>';
        return;
    }
    
    let html = '';
    for (const [fieldId, data] of Object.entries(fieldData)) {
        // Ensure status is available, fallback to calculating it
        let status = data.status;
        if (!status) {
            // Calculate status if not provided
            status = calculateFieldStatus(data);
        }
        
        html += `
            <div class="condition-card">
                <h4>${fieldId}</h4>
                <p> Temp: ${Number(data.temperature).toFixed(2)}°C</p>
                <p> Humidity: ${Number(data.humidity).toFixed(2)}%</p>
                <p> Soil Moisture: ${Number(data.soil_moisture).toFixed(2)}%</p>
                <p> Nutrients: ${Number(data.soil_nutrients).toFixed(2)}%</p>
                <p> Status: <strong>${status}</strong></p>
                <button class="btn btn-small" onclick="openEditModal('${fieldId}')">Edit</button>
            </div>
        `;
    }
    document.getElementById('currentConditions').innerHTML = html;
}
function calculateFieldStatus(conditions) {
    if (!conditions) return 'Unknown';
    
    const temp = conditions.temperature || 25;
    const humidity = conditions.humidity || 65;
    const moisture = conditions.soil_moisture || 50;
    
    const isOptimal = (temp >= 22 && temp <= 28) && (humidity >= 60 && humidity <= 75) && (moisture >= 50 && moisture <= 65);
    const needsAttention = (temp > 32 || temp < 15) || (humidity > 85) || (moisture < 30 || moisture > 75);

    if (needsAttention) return 'Needs Attention';
    if (isOptimal) return 'Optimal';
    return 'Good';
}

async function analyzeField() {
    const fieldId = document.getElementById('fieldSelector').value;
    
    document.getElementById('predictions').innerHTML = '<p>Analyzing field data...</p>';
    document.getElementById('recommendations').innerHTML = '<p>Generating recommendations...</p>';
    document.getElementById('metrics').innerHTML = '<p>Calculating metrics...</p>';
    
    try {
        const response = await fetch(`/analyze/${fieldId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.error) {
            alert(result.error);
            return;
        }
        
        // Update the display functions to handle the new structure
        displayPredictions(result.predictions);
        displayRecommendations(result.recommendations);
        displayMetrics(result.metrics, result.comparison);
        
        // Store the complete result data for the results page
        localStorage.setItem('latestAnalysisResult', JSON.stringify({
        field_id: result.field_id,
        predictions: result.predictions,
        recommendations: result.recommendations,
        metrics: result.metrics,
        current_conditions: result.current_conditions
    }));
        
        // Show view results button
        showViewResultsButton();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error analyzing field: ' + error.message);
        displaySampleData(fieldId);
    }
}

function showViewResultsButton() {
    let resultsButton = document.getElementById('viewResultsButton');
    
    if (!resultsButton) {
        resultsButton = document.createElement('button');
        resultsButton.id = 'viewResultsButton';
        resultsButton.className = 'btn btn-success';
        resultsButton.innerHTML = '📊 View Detailed Results';
        resultsButton.style.marginTop = '20px';
        resultsButton.style.marginLeft = '10px';
        
        const controlPanel = document.querySelector('.control-panel');
        controlPanel.appendChild(resultsButton);
    }
    
    resultsButton.style.display = 'inline-block';
    resultsButton.onclick = () => {
        // Navigate to results page
        window.location.href = '/results';
    };
}

function displayPredictions(predictions) {
    if (!predictions) {
        document.getElementById('predictions').innerHTML = '<p>No prediction data available</p>';
        return;
    }
    
    const html = `
        <div class="prediction-card">
            <h4> Yield Potential</h4>
            <p class="value">${predictions.yield || 0}/10</p>
        </div>
        <div class="prediction-card">
            <h4> Pest Risk</h4>
            <p class="value">${predictions.pest_risk || 0}%</p>
        </div>
        <div class="prediction-card">
            <h4> Disease Risk</h4>
            <p class="value">${predictions.disease_risk || 0}%</p>
        </div>
    `;
    document.getElementById('predictions').innerHTML = html;
}

function displayRecommendations(recommendations) {
    if (!recommendations || !Array.isArray(recommendations)) {
        document.getElementById('recommendations').innerHTML = '<p>No recommendations available</p>';
        return;
    }
    
    let html = '<h4>Recommended Action:</h4>';
    recommendations.forEach((rec, index) => {
        html += `
            <div class="recommendation-card">
                <p><strong>Action:</strong> ${rec.action || 'No specific action'}</p>
                <p>💧 Water: ${rec.water_ml || 0} ml | 🌱 Fertilizer: ${rec.fertilizer_kg || 0} kg</p>
            </div>
        `;
    });
    document.getElementById('recommendations').innerHTML = html;
}

function displayMetrics(metrics, comparison) {
    if (!metrics) {
        document.getElementById('metrics').innerHTML = '<p>No metrics data available</p>';
        return;
    }
    
    let html = '<h4>Model Performance Metrics:</h4>';
    
    for (const [metric, value] of Object.entries(metrics)) {
        html += `
            <div class="metric-item">
                <span>${metric.toUpperCase()}:</span>
                <span>${(value || 0).toFixed(3)}</span>
            </div>
        `;
    }
    
    document.getElementById('metrics').innerHTML = html;
}
async function updateComparisonChart() {
    try {
        const response = await fetch('/compare_models');
        if (!response.ok) throw new Error('Failed to fetch comparison data');
        
        const modelsData = await response.json();
        const metrics = ['mae', 'rmse', 'r2', 'mape', 'accuracy'];
        const traces = [];
        
        metrics.forEach(metric => {
            const values = [];
            const models = [];
            
            for (const [modelName, data] of Object.entries(modelsData)) {
                models.push(modelName);
                values.push(data[metric] || 0);
            }
            
            traces.push({
                x: models,
                y: values,
                type: 'bar',
                name: metric.toUpperCase()
            });
        });
        
        const layout = {
            title: 'Model Performance Comparison',
            barmode: 'group',
            xaxis: { title: 'Models' },
            yaxis: { title: 'Metric Values' },
            height: 420,
            margin: { l: 60, r: 30, t: 60, b: 60 }
        };
        
        const container = document.getElementById('comparisonChart');
        if (container) container.innerHTML = '';
        Plotly.newPlot('comparisonChart', traces, layout, { responsive: true, displayModeBar: false });
    } catch (error) {
        console.error('Error loading comparison chart:', error);
        displaySampleComparisonChart();
    }
}

function displaySampleData(fieldId) {
    const samplePredictions = {
        yield: (3 + Math.random() * 4).toFixed(2),
        pest_risk: (40 + Math.random() * 30).toFixed(2),
        disease_risk: (35 + Math.random() * 25).toFixed(2)
    };
    
    const sampleRecommendations = [
        { water_ml: 35, fertilizer_kg: 18, expected_yield: 3.2, expected_risk: 45.1, score: 0.756, resource_use: 53 },
        { water_ml: 40, fertilizer_kg: 15, expected_yield: 2.9, expected_risk: 43.8, score: 0.732, resource_use: 55 },
        { water_ml: 30, fertilizer_kg: 20, expected_yield: 3.1, expected_risk: 46.3, score: 0.721, resource_use: 50 }
    ];
    
    const sampleMetrics = {
        mae: 0.85, rmse: 1.30, r2: 0.82, mape: 12.5, accuracy: 87.5
    };
    
    const sampleComparison = {
        mae: { current: 0.85, baseline: 1.20, improvement: 29.17, better: true },
        rmse: { current: 1.30, baseline: 1.80, improvement: 27.78, better: true }
    };
    
    displayPredictions(samplePredictions);
    displayRecommendations(sampleRecommendations);
    displayMetrics(sampleMetrics, sampleComparison);
    displaySampleComparisonChart();
    
    // Store sample data for results page
    localStorage.setItem('latestAnalysisResult', JSON.stringify({
        field_id: fieldId,
        predictions: samplePredictions,
        recommendations: sampleRecommendations,
        metrics: sampleMetrics,
        comparison: sampleComparison,
        current_conditions: fieldData[fieldId] || {}
    }));
    
    showViewResultsButton();
}

function displaySampleComparisonChart() {
    const sampleData = {
        'Proposed_RF_LSTM': { mae: 0.85, rmse: 1.30, r2: 0.82, mape: 12.5, accuracy: 87.5 },
        'Random_Forest': { mae: 1.20, rmse: 1.80, r2: 0.75, mape: 15.5, accuracy: 84.5 }
    };
    
    const metrics = ['mae', 'rmse', 'r2'];
    const traces = [];
    
    metrics.forEach(metric => {
        const values = [];
        const models = [];
        
        for (const [modelName, data] of Object.entries(sampleData)) {
            models.push(modelName);
            values.push(data[metric]);
        }
        
        traces.push({
            x: models,
            y: values,
            type: 'bar',
            name: metric.toUpperCase()
        });
    });
    
    const layout = {
        title: 'Model Performance Comparison',
        barmode: 'group',
        height: 420,
        margin: { l: 60, r: 30, t: 60, b: 60 }
    };
    const container = document.getElementById('comparisonChart');
    if (container) container.innerHTML = '';
    Plotly.newPlot('comparisonChart', traces, layout, { responsive: true, displayModeBar: false });
}

// ------- Edit modal & update flow -------
function openEditModal(fieldId) {
    // Prepare modal element
    if (!editModalEl) editModalEl = document.getElementById('editModal');
    const data = fieldData[fieldId] || {};

    document.getElementById('editFieldId').value = fieldId;
    document.getElementById('editTemperature').value = data.temperature ?? '';
    document.getElementById('editHumidity').value = data.humidity ?? '';
    document.getElementById('editMoisture').value = data.soil_moisture ?? '';
    document.getElementById('editNutrients').value = data.soil_nutrients ?? '';
    document.getElementById('editRainfall').value = data.rainfall ?? 0;

    editModalEl.style.display = 'flex';
}

function closeEditModal() {
    if (!editModalEl) editModalEl = document.getElementById('editModal');
    editModalEl.style.display = 'none';
}

async function submitFieldEdit(e) {
    e.preventDefault();
    const fieldId = document.getElementById('editFieldId').value;

    const payload = {
        field_id: fieldId,
        temperature: parseFloat(document.getElementById('editTemperature').value),
        humidity: parseFloat(document.getElementById('editHumidity').value),
        soil_moisture: parseFloat(document.getElementById('editMoisture').value),
        soil_nutrients: parseFloat(document.getElementById('editNutrients').value),
        rainfall: parseFloat(document.getElementById('editRainfall').value || '0')
    };

    try {
        const resp = await fetch('/update_field', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!resp.ok) throw new Error('Failed to update field');
        const data = await resp.json();

        // Update local cache and UI
        fieldData[fieldId] = data.updated_conditions;
        updateCurrentConditions();

        // Also update the predictions/recommendations sections immediately
        displayPredictions(data.predictions);
        displayRecommendations(data.recommendations);

        // After saving custom values, compute metrics via analyze (uses historical actuals)
        let metricsData = null;
        try {
            const metricsResp = await fetch(`/analyze/${fieldId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
            if (metricsResp.ok) {
                metricsData = await metricsResp.json();
                if (metricsData && metricsData.metrics) {
                    displayMetrics(metricsData.metrics, metricsData.comparison);
                }
            }
        } catch (e) {
            console.warn('Could not refresh metrics after edit:', e);
        }

        // Persist the latest analysis so Results page shows THIS field
        try {
            const latest = {
                field_id: fieldId,
                predictions: data.predictions,
                recommendations: data.recommendations,
                metrics: metricsData?.metrics || null,
                comparison: metricsData?.comparison || null,
                current_conditions: data.updated_conditions
            };
            localStorage.setItem('latestAnalysisResult', JSON.stringify(latest));
        } catch (e) {
            console.warn('Could not store latestAnalysisResult:', e);
        }

        // Update/refresh model comparison chart
        updateComparisonChart();

        // Ensure selector reflects the edited field so user can continue analysis
        const selector = document.getElementById('fieldSelector');
        if (selector) selector.value = fieldId;

        // Show "View Results" button to navigate directly
        showViewResultsButton();

        closeEditModal();
    } catch (err) {
        console.error(err);
        alert('Error saving changes: ' + err.message);
    }
}
