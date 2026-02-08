import uuid

def create_alert_record(input_data, ai_result):
    return {
        "alert_id": str(uuid.uuid4()),
        "input": input_data,
        "ai_output": ai_result
    }

def create_decision_record(alert_id, decision, officer_note):
    return {
        "alert_id": alert_id,
        "decision": decision,
        "officer_note": officer_note
    }