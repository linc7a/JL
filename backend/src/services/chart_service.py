import matplotlib.pyplot as plt
import plotly.graph_objects as go
import plotly.io as pio
import base64
from io import BytesIO
import numpy as np

def generate_trend_chart(data, chart_type='line'):
    """Generate a trend chart from emission data"""
    # Extract dates and values
    dates = [item['date'] for item in data]
    values = [item['emission_value'] for item in data]
    
    # Create Plotly figure
    if chart_type == 'line':
        fig = go.Figure(data=go.Scatter(x=dates, y=values, mode='lines+markers'))
    elif chart_type == 'bar':
        fig = go.Figure(data=go.Bar(x=dates, y=values))
    else:
        raise ValueError("Unsupported chart type")
    
    # Update layout
    fig.update_layout(
        title='Carbon Emission Trend',
        xaxis_title='Date',
        yaxis_title='Emission (tons CO2e)',
        template='plotly_white'
    )
    
    # Convert to HTML
    html = pio.to_html(fig, include_plotlyjs='cdn')
    return html

def calculate_compliance_score(data):
    """Calculate policy compliance score based on emission trends"""
    # Simple compliance score calculation
    # In a real implementation, this would be more complex and based on actual policies
    if not data:
        return 0
    
    # Calculate trend
    values = [item['emission_value'] for item in data]
    if len(values) < 2:
        return 75  # Neutral score for insufficient data
    
    # Simple trend analysis
    first_half = np.mean(values[:len(values)//2])
    second_half = np.mean(values[len(values)//2:])
    
    if second_half < first_half:
        # Decreasing trend - good
        trend_score = 90
    elif second_half > first_half:
        # Increasing trend - bad
        trend_score = 40
    else:
        # Stable trend - neutral
        trend_score = 75
    
    return trend_score

def generate_recommendations(compliance_score):
    """Generate recommendations based on compliance score"""
    if compliance_score >= 90:
        return [
            "Excellent progress! Continue current emission reduction efforts.",
            "Consider setting more ambitious targets for next year.",
            "Explore carbon offset opportunities to achieve net-zero."
        ]
    elif compliance_score >= 70:
        return [
            "Good progress on emission reduction.",
            "Consider implementing additional energy efficiency measures.",
            "Review supply chain for further reduction opportunities."
        ]
    elif compliance_score >= 50:
        return [
            "Moderate progress - there's room for improvement.",
            "Implement a comprehensive energy management system.",
            "Engage employees in sustainability initiatives."
        ]
    else:
        return [
            "Significant improvements needed in emission reduction efforts.",
            "Conduct an energy audit to identify major reduction opportunities.",
            "Set clear emission reduction targets and timelines."
        ]