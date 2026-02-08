import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

client = MongoClient(os.getenv("MONGO_URI"))
db = client[os.getenv("DB_NAME")]

alerts_collection = db["alerts"]
decisions_collection = db["decisions"]

challenges_collection = db["challenges"]
outcomes_collection = db["outcomes"]