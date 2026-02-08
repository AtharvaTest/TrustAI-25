from datetime import datetime
from serializer import serialize_doc
from flask import Flask, request, jsonify
from flask_cors import CORS
from risk_engine import analyze_risk
from db import alerts_collection, decisions_collection, challenges_collection, outcomes_collection
from models import create_alert_record, create_decision_record

app = Flask(__name__)
CORS(app)

# HEALTH CHECK
@app.route("/")
def home():
    return {"status": "Trust-AI Backend Running"}

# 1️⃣ Generate AI Alert
@app.route("/analyze_alert", methods=["POST"])
def analyze_alert():

    data = request.json

    required_fields = ["location_type","face_visible","object","duration_minutes","lighting"]

    for f in required_fields:
        if f not in data:
            return jsonify({"error": f"{f} missing"}), 400

    ai_result = analyze_risk(data)
    record = create_alert_record(data, ai_result)

    result = alerts_collection.insert_one(record)
    record["_id"] = str(result.inserted_id)

    return jsonify(record)

@app.route("/challenge_ai", methods=["POST"])
def challenge_ai():
    data = request.json

    record = {
        "alert_id": data["alert_id"],
        "officer_reason": data["reason"],
        "ai_score": data["ai_score"],
        "timestamp": data.get("timestamp", datetime.utcnow().isoformat())

    }

    challenges_collection.insert_one(record)

    return {"message": "Challenge recorded — AI accountability logged"}

@app.route("/request_action_permission", methods=["POST"])
def request_action_permission():

    data = request.json

    if data.get("checks_completed") != True:
        return {
            "allowed": False,
            "reason": "Human verification checklist incomplete"
        }

    if data.get("confidence",1) < 0.5:
        return {
            "allowed": False,
            "reason": "AI confidence too low — supervisor review required"
        }

    return {"allowed": True}

@app.route("/submit_outcome", methods=["POST"])
def submit_outcome():
    data = request.json

    outcome = {
        "alert_id": data["alert_id"],
        "actual_outcome": data["outcome"],  # threat / harmless
        "notes": data.get("notes","")
    }

    outcomes_collection.insert_one(outcome)

    return {"message":"Outcome stored for accountability & model improvement"}

# 2️⃣ Human Decision Endpoint
@app.route("/submit_decision", methods=["POST"])
def submit_decision():

    data = request.json

    if "alert_id" not in data or "decision" not in data:
        return jsonify({"error": "alert_id and decision required"}), 400

    decision_record = create_decision_record(
        data["alert_id"],
        data["decision"],
        data.get("officer_note","")
    )

    decisions_collection.insert_one(decision_record)

    return jsonify({"message":"Decision recorded successfully"})

# 3️⃣ Audit Trail (Accountability Feature)
@app.route("/audit/<alert_id>", methods=["GET"])
def audit(alert_id):

    alert = serialize_doc(alerts_collection.find_one({"alert_id": alert_id}))
    decision = serialize_doc(decisions_collection.find_one({"alert_id": alert_id}))


    if not alert:
        return jsonify({"error":"Alert not found"}),404

    return jsonify({
        "ai_alert": alert,
        "human_decision": decision
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)