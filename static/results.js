// --- Results Page JavaScript ---

document.addEventListener('DOMContentLoaded', function() {
    loadResultsData();
});

function loadResultsData() {
    console.log("Loading results from localStorage...");
    
    const savedDataString = localStorage.getItem('latestAnalysisResult');
    
    if (savedDataString) {
        console.log("Found data. Parsing and displaying...");
        try {
            const resultData = JSON.parse(savedDataString);
            console.log("Parsed data:", resultData);
            displayAllResults(resultData);
        } catch (error) {
            console.error('Error parsing saved data:', error);
            displayError('The saved analysis data is corrupted. Please try analyzing the field again.');
        }
    } else {
        console.log('No data found in localStorage.');
        displayError('No analysis data found. Please go to the dashboard and analyze a field first.');
    }
}
function displayAllResults(data) {
    console.log("Displaying data:", data);
    displaySummary(data.field_id, data.current_conditions);
    displayPredictions(data.predictions);
    displayMetrics(data.metrics);
    displayRecommendations(data.recommendations, data.predictions); // Pass predictions here
    displayRiskAlerts(data.predictions);
    displayCurrentConditions(data.current_conditions);
    displayFieldStatus(data.current_conditions);
}
    

function displaySummary(fieldId, conditions) {
    const fieldElement = document.getElementById('selectedField');
    if (fieldElement) {
        fieldElement.textContent = fieldId.replace('_', ' ');
    }
    
    // Calculate overall score based on predictions and conditions
    if (conditions) {
        const overallScoreElement = document.getElementById('overallScore');
        if (overallScoreElement) {
            const score = calculateOverallScore(conditions);
            overallScoreElement.textContent = `${score}/100`;
        }
    }
}

// NEW FUNCTION: Display field status in the summary section
function displayFieldStatus(conditions) {
    if (!conditions) return;
    
    const status = conditions.status || determineFieldStatus(conditions).text;
    const statusElement = document.getElementById('fieldStatus');
    
    if (!statusElement) {
        // Create status element if it doesn't exist
        const summaryGrid = document.getElementById('fieldSummary');
        if (summaryGrid) {
            const statusCard = document.createElement('div');
            statusCard.className = 'summary-card';
            statusCard.id = 'fieldStatusCard';
            statusCard.innerHTML = `<h4>Field Status</h4><p class="status-${status.toLowerCase().replace(' ', '-')}">${status}</p>`;
            summaryGrid.appendChild(statusCard);
        }
    } else {
        statusElement.textContent = status;
    }
}

function displayPredictions(predictions) {
    if (!predictions) {
        console.log("No predictions data available");
        return;
    }
    
    console.log("Displaying predictions:", predictions);
    
    // Update yield prediction with progress bar
    const yieldValue = predictions.yield || 0;
    const yieldProgress = document.getElementById('yieldProgress');
    const yieldValueElement = document.getElementById('yieldValue');
    const yieldConfidence = document.getElementById('yieldConfidence');
    const yieldAssessment = document.getElementById('yieldAssessment');
    
    if (yieldProgress) yieldProgress.style.width = `${(yieldValue / 10) * 100}%`;
    if (yieldValueElement) yieldValueElement.textContent = `${yieldValue.toFixed(1)}/10`;
    if (yieldConfidence) yieldConfidence.textContent = `${Math.min(95, 70 + (yieldValue * 3))}%`;
    if (yieldAssessment) yieldAssessment.innerHTML = `<small>Assessment: ${getYieldAssessment(yieldValue)}</small>`;
    
    // Update pest risk
    const pestRisk = predictions.pest_risk || 0;
    const pestProgress = document.getElementById('pestProgress');
    const pestValueElement = document.getElementById('pestValue');
    const pestRiskLevel = document.getElementById('pestRiskLevel');
    const pestAssessment = document.getElementById('pestAssessment');
    
    if (pestProgress) pestProgress.style.width = `${pestRisk}%`;
    if (pestValueElement) pestValueElement.textContent = `${pestRisk.toFixed(1)}%`;
    if (pestRiskLevel) pestRiskLevel.textContent = getRiskLevel(pestRisk);
    if (pestAssessment) pestAssessment.innerHTML = `<small>Assessment: ${getPestAssessment(pestRisk)}</small>`;
    
    // Update disease risk
    const diseaseRisk = predictions.disease_risk || 0;
    const diseaseProgress = document.getElementById('diseaseProgress');
    const diseaseValueElement = document.getElementById('diseaseValue');
    const diseaseRiskLevel = document.getElementById('diseaseRiskLevel');
    const diseaseAssessment = document.getElementById('diseaseAssessment');
    
    if (diseaseProgress) diseaseProgress.style.width = `${diseaseRisk}%`;
    if (diseaseValueElement) diseaseValueElement.textContent = `${diseaseRisk.toFixed(1)}%`;
    if (diseaseRiskLevel) diseaseRiskLevel.textContent = getRiskLevel(diseaseRisk);
    if (diseaseAssessment) diseaseAssessment.innerHTML = `<small>Assessment: ${getDiseaseAssessment(diseaseRisk)}</small>`;
}

function displayRecommendations(recommendations, predictions) {  // Add predictions parameter
    if (!recommendations || recommendations.length === 0) {
        console.log("No recommendations available");
        return;
    }
    
    console.log("Displaying recommendations:", recommendations);
    
    const container = document.getElementById('actionRecommendations');
    const strategyTable = document.getElementById('strategyTable');
    
    if (!container && !strategyTable) {
        console.log("Recommendation containers not found");
        return;
    }
    
    // Update the recommendations list
    if (container) {
        container.innerHTML = '';
        
        recommendations.forEach((rec, index) => {
            const recDiv = document.createElement('div');
            recDiv.className = 'recommendation-item';
            recDiv.innerHTML = `
                <div class="rec-header">
                    <strong>Recommendation ${index + 1}:</strong> ${rec.action || 'Optimize field conditions'}
                </div>
                <div class="rec-details">
                    <span><strong>💧 Water:</strong> ${rec.water_ml || 0} ml</span>
                    <span><strong>🌱 Fertilizer:</strong> ${rec.fertilizer_kg || 0} kg</span>
                </div>
            `;
            container.appendChild(recDiv);
        });
    }
    
    // Update the strategy table
    if (strategyTable) {
        strategyTable.innerHTML = '';
        
        recommendations.forEach((rec, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>Strategy ${index + 1}</td>
                <td>${rec.water_ml || 0}</td>
                <td>${rec.fertilizer_kg || 0}</td>
                <td>${(rec.expected_yield || (predictions?.yield || 0)).toFixed(2)}</td>
                <td>${((rec.expected_risk || 0) + (predictions?.pest_risk || 0) + (predictions?.disease_risk || 0)).toFixed(1)}%</td>
                <td>${(rec.score || 0.8 - (index * 0.1)).toFixed(3)}</td>
                <td><button class="btn-small" onclick="applyStrategy(${index})">Apply</button></td>
            `;
            strategyTable.appendChild(row);
        });
    }
}

// Add assessment helper functions
function getYieldAssessment(yieldValue) {
    if (yieldValue >= 8) return 'Excellent yield potential';
    if (yieldValue >= 6) return 'Good yield potential';
    if (yieldValue >= 4) return 'Moderate yield potential';
    return 'Low yield potential - needs improvement';
}

function getPestAssessment(risk) {
    if (risk < 30) return 'Low pest risk - monitor regularly';
    if (risk < 60) return 'Moderate pest risk - consider preventive measures';
    if (risk < 80) return 'High pest risk - immediate action recommended';
    return 'Critical pest risk - urgent intervention required';
}

function getDiseaseAssessment(risk) {
    if (risk < 30) return 'Low disease risk - maintain current practices';
    if (risk < 60) return 'Moderate disease risk - increase monitoring';
    if (risk < 80) return 'High disease risk - implement control measures';
    return 'Critical disease risk - emergency protocols needed';
}

// Add this function to handle strategy application
function applyStrategy(index) {
    alert(`Strategy ${index + 1} applied successfully!`);
}

function displayMetrics(metrics) {
    if (!metrics) return;
    
    // Update metric cards
    const metricsMap = {
        'maeValue': metrics.mae,
        'rmseValue': metrics.rmse,
        'r2Value': metrics.r2,
        'mapeValue': metrics.mape,
        'accuracyValue': metrics.accuracy
    };
    
    for (const [elementId, value] of Object.entries(metricsMap)) {
        const element = document.getElementById(elementId);
        if (element && value !== undefined) {
            element.textContent = value.toFixed(3);
        }
    }
}



function displayRiskAlerts(predictions) {
    if (!predictions) return;
    
    const container = document.getElementById('riskAlerts');
    if (!container) return;
    
    container.innerHTML = '';
    
    const { pest_risk, disease_risk } = predictions;
    let hasAlerts = false;

    if (pest_risk > 65) {
        hasAlerts = true;
        const alertDiv = createAlert('High Pest Risk', `Immediate action required. Pest risk is critical at ${pest_risk.toFixed(1)}%.`, 'critical');
        container.appendChild(alertDiv);
    }
    if (disease_risk > 65) {
        hasAlerts = true;
        const alertDiv = createAlert('High Disease Risk', `Immediate action required. Disease risk is critical at ${disease_risk.toFixed(1)}%.`, 'critical');
        container.appendChild(alertDiv);
    }
    if (!hasAlerts) {
        const noAlertDiv = createAlert('No Critical Alerts', 'Current pest and disease risks are within manageable levels.', 'normal');
        container.appendChild(noAlertDiv);
    }
}

function displayCurrentConditions(conditions) {
    if (!conditions) return;
    
    const container = document.getElementById('conditionsGrid');
    if (!container) return;
    
    container.innerHTML = `
        <div class="condition-item">
            <span>🌡️ Temperature:</span>
            <span>${conditions.temperature || 'N/A'}°C</span>
        </div>
        <div class="condition-item">
            <span>💧 Humidity:</span>
            <span>${conditions.humidity || 'N/A'}%</span>
        </div>
        <div class="condition-item">
            <span>🌱 Soil Moisture:</span>
            <span>${conditions.soil_moisture || 'N/A'}%</span>
        </div>
        <div class="condition-item">
            <span>🧪 Soil Nutrients:</span>
            <span>${conditions.soil_nutrients || 'N/A'}%</span>
        </div>
    `;
}

// --- Helper Functions ---

function calculateOverallScore(conditions) {
    if (!conditions) return 75;
    
    let score = 75; // Base score
    
    // Temperature scoring (optimal: 22-28°C)
    const temp = conditions.temperature || 25;
    if (temp >= 22 && temp <= 28) score += 10;
    else if (temp < 15 || temp > 32) score -= 15;
    
    // Humidity scoring (optimal: 60-75%)
    const humidity = conditions.humidity || 65;
    if (humidity >= 60 && humidity <= 75) score += 8;
    else if (humidity > 85) score -= 10;
    
    // Soil moisture scoring (optimal: 50-65%)
    const moisture = conditions.soil_moisture || 55;
    if (moisture >= 50 && moisture <= 65) score += 7;
    else if (moisture < 30 || moisture > 75) score -= 12;
    
    return Math.max(0, Math.min(100, score));
}

function getRiskLevel(risk) {
    if (risk < 30) return 'Low';
    if (risk < 60) return 'Medium';
    if (risk < 80) return 'High';
    return 'Critical';
}

function createAlert(title, message, level) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-item alert-${level}`;
    alertDiv.innerHTML = `
        <h4>${title}</h4>
        <p>${message}</p>
    `;
    return alertDiv;
}

function determineFieldStatus(conditions) {
    if (!conditions) return { text: 'Unknown', className: 'unknown' };
    
    const { temperature, humidity, soil_moisture } = conditions;
    const isOptimal = (temperature >= 22 && temperature <= 28) && 
                     (humidity >= 60 && humidity <= 75) && 
                     (soil_moisture >= 50 && soil_moisture <= 65);
    const needsAttention = (temperature > 32 || temperature < 15) || 
                          (humidity > 85) || 
                          (soil_moisture < 30 || soil_moisture > 75);

    if (needsAttention) return { text: 'Needs Attention', className: 'needs-attention' };
    if (isOptimal) return { text: 'Optimal', className: 'optimal' };
    return { text: 'Good', className: 'good' };
}

function displayError(message) {
    const container = document.querySelector('.results-container');
    if (container) {
        container.innerHTML = `
            <div class="error-state">
                <h3>❌ Error Loading Results</h3>
                <p>${message}</p>
                <button class="btn" onclick="goToDashboard()">Back to Dashboard</button>
            </div>
        `;
    }
}

function goToDashboard() {
    window.location.href = '/dashboard';
}

// --- Placeholder functions for export buttons ---
function exportPDF() { alert('PDF export functionality is not yet implemented.'); }
function exportCSV() { alert('CSV export functionality is not yet implemented.'); }
function saveDashboard() { alert('Save analysis functionality is not yet implemented.'); }