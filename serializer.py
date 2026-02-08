from bson import ObjectId

def serialize_doc(doc):
    """Convert MongoDB document to JSON serializable dict"""
    if not doc:
        return None

    doc["_id"] = str(doc["_id"])
    return doc