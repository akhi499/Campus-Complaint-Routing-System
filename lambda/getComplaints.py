import json
import logging
import os
from decimal import Decimal

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger()
logger.setLevel(logging.INFO)

TABLE_NAME = os.environ["COMPLAINTS_TABLE"]
dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(TABLE_NAME)


def _decimal_encoder(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError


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


def lambda_handler(event, context):
    try:
        response = table.scan()
        items = response.get("Items", [])
    except (ClientError, BotoCoreError) as exc:
        logger.exception("DynamoDB scan failed: %s", exc)
        return _json_response(500, {"message": "Failed to fetch complaints."})

    # Sort by timestamp descending for latest-first listing.
    items.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return _json_response(200, {"count": len(items), "complaints": items})
