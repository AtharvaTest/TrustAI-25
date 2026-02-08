from datetime import datetime

def analyze_risk(data):

    score = 0
    explanation = []
    uncertainty = 0

    # LOCATION
    if data["location_type"] == "restricted":
        score += 0.32
        explanation.append("Entered restricted area (+32%)")

    # FACE VISIBILITY
    if not data["face_visible"]:
        score += 0.21
        explanation.append("Face concealed (+21%)")

    # DURATION
    if data["duration_minutes"] > 7:
        score += 0.18
        explanation.append("Stayed unusually long (+18%)")

    # OBJECT
    if data["object"] == "metal":
        score += 0.12
        explanation.append("Carrying suspicious metallic object (+12%)")

    # LIGHTING → affects confidence not just score
    if data["lighting"] == "low":
        uncertainty += 0.24
        explanation.append("Low lighting reduces visual reliability (-confidence 24%)")

    risk_score = min(round(score, 2), 1.0)
    confidence = max(round(1 - uncertainty, 2), 0.1)

    # COUNTERFACTUAL
    counterfactual = ""
    if data["duration_minutes"] > 7:
        counterfactual = "If the person stayed less than 2 minutes, risk would drop to LOW."

    recommended_checks = [
        "Confirm identity verbally",
        "Request ID verification",
        "Visually confirm object threat",
        "Check nearby CCTV context"
    ]

    return {
        "risk_score": risk_score,
        "confidence": confidence,
        "explanation": explanation,
        "counterfactual": counterfactual,
        "recommended_checks": recommended_checks,
        "timestamp": datetime.utcnow().isoformat()
    }