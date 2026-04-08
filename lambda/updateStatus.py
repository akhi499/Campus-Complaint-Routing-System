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

VALID_STATUSES = {"Pending", "In Progress", "Resolved", "Rejected"}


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
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return _json_response(400, {"message": "Invalid JSON payload."})

    complaint_id = (body.get("complaint_id") or "").strip()
    status = (body.get("status") or "").strip()

    if not complaint_id or not status:
        return _json_response(400, {"message": "Fields 'complaint_id' and 'status' are required."})

    if status not in VALID_STATUSES:
        return _json_response(
            400,
            {"message": f"Invalid status. Allowed values: {', '.join(sorted(VALID_STATUSES))}"},
        )

    try:
        response = table.update_item(
            Key={"complaint_id": complaint_id},
            UpdateExpression="SET #s = :s",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues={":s": status},
            ConditionExpression="attribute_exists(complaint_id)",
            ReturnValues="ALL_NEW",
        )
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException":
            return _json_response(404, {"message": "Complaint not found."})
        logger.exception("DynamoDB update failed: %s", exc)
        return _json_response(500, {"message": "Failed to update complaint status."})
    except BotoCoreError as exc:
        logger.exception("DynamoDB update failed: %s", exc)
        return _json_response(500, {"message": "Failed to update complaint status."})

    return _json_response(
        200,
        {"message": "Complaint status updated successfully.", "complaint": response.get("Attributes", {})},
    )
