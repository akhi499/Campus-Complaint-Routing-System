import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger()
logger.setLevel(logging.INFO)

TABLE_NAME = os.environ["COMPLAINTS_TABLE"]

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(TABLE_NAME)
comprehend = boto3.client("comprehend")

DEPARTMENT_KEYWORDS = {
    "IT": {"wifi", "wi-fi", "internet", "network", "laptop", "computer", "projector", "printer"},
    "Food": {"food", "canteen", "mess", "meal", "hygiene", "snack"},
    "Maintenance": {"clean", "cleanliness", "washroom", "toilet", "water", "leak", "electricity", "fan", "ac"},
    "Admin": {"fee", "admission", "certificate", "scholarship", "document", "office", "hostel"},
}


def _json_response(status_code: int, body: dict) -> dict:
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type,Authorization",
            "Access-Control-Allow-Methods": "OPTIONS,POST,GET,PUT",
        },
        "body": json.dumps(body, default=_decimal_encoder),
    }


def _decimal_encoder(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError


def _normalize_tokens(text: str) -> set[str]:
    tokens = re.findall(r"[a-zA-Z0-9-]+", text.lower())
    return set(tokens)


def _route_department(tokens: set[str], key_phrases: list[str], sentiment: str) -> str:
    phrase_tokens = set()
    for phrase in key_phrases:
        phrase_tokens.update(_normalize_tokens(phrase))
    combined = tokens.union(phrase_tokens)

    for department, keywords in DEPARTMENT_KEYWORDS.items():
        if combined.intersection(keywords):
            return department

    if sentiment in {"NEGATIVE", "MIXED"}:
        return "Admin"
    return "General"


def lambda_handler(event, context):
    try:
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return _json_response(400, {"message": "Invalid JSON payload."})

    text = (body.get("text") or "").strip()
    if not text:
        return _json_response(400, {"message": "Field 'text' is required."})

    if len(text) > 2048:
        return _json_response(400, {"message": "Complaint text is too long (max 2048 characters)."})

    complaint_id = str(uuid.uuid4())
    timestamp = datetime.now(timezone.utc).isoformat()

    try:
        sentiment_resp = comprehend.detect_sentiment(Text=text, LanguageCode="en")
        key_phrases_resp = comprehend.detect_key_phrases(Text=text, LanguageCode="en")
    except (ClientError, BotoCoreError) as exc:
        logger.exception("Comprehend analysis failed: %s", exc)
        return _json_response(500, {"message": "Failed to analyze complaint text."})

    sentiment = sentiment_resp.get("Sentiment", "NEUTRAL")
    key_phrases = [item.get("Text", "") for item in key_phrases_resp.get("KeyPhrases", [])]

    tokens = _normalize_tokens(text)
    department = _route_department(tokens, key_phrases, sentiment)
    category = department

    item = {
        "complaint_id": complaint_id,
        "text": text,
        "category": category,
        "department": department,
        "status": "Pending",
        "timestamp": timestamp,
        "sentiment": sentiment,
        "key_phrases": key_phrases[:10],
    }

    try:
        table.put_item(Item=item)
    except (ClientError, BotoCoreError) as exc:
        logger.exception("DynamoDB write failed: %s", exc)
        return _json_response(500, {"message": "Failed to save complaint."})

    return _json_response(
        201,
        {
            "message": "Complaint submitted successfully.",
            "complaint": item,
        },
    )
