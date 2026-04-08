# Smart Campus Complaint & Auto-Routing System (Serverless AWS)

A full-stack serverless complaint management system for campuses.

Students can submit complaints, backend auto-classifies and routes them, and staff can track and update status.

## Architecture

Frontend (HTML/CSS/Vanilla JS) calls API Gateway endpoints backed by AWS Lambda functions.

Flow:
1. Submit complaint text to `POST /complaint`
2. Lambda analyzes text with Amazon Comprehend (`DetectSentiment`, `DetectKeyPhrases`)
3. Complaint is routed to a department (IT, Food, Maintenance, Admin, General)
4. Complaint is stored in DynamoDB table `Complaints`
5. Dashboard fetches data via `GET /complaints`
6. Staff updates status via `PUT /complaint/status`

AWS services used:
- AWS Lambda
- Amazon API Gateway
- Amazon DynamoDB
- Amazon Comprehend

## Infrastructure as Code

All infrastructure is defined in [template.yaml](./template.yaml) using AWS SAM.

Resources created:
- DynamoDB table `Complaints` (PK: `complaint_id`)
- Lambda functions:
  - `submitComplaint`
  - `getComplaints`
  - `updateStatus`
- API Gateway routes:
  - `POST /complaint`
  - `GET /complaints`
  - `PUT /complaint/status`
- IAM permissions (DynamoDB + Comprehend detect actions)
- Stack outputs including `ApiEndpoint`

## Project Structure

```text
.
|-- .gitignore
|-- template.yaml
|-- samconfig.toml
|-- lambda/
|   |-- submitComplaint.py
|   |-- getComplaints.py
|   `-- updateStatus.py
`-- frontend/
    |-- index.html
    |-- script.js
    `-- styles.css
```

## Frontend Dashboards

The app has role-based dashboards with hardcoded login credentials.

Default (not logged in):
- Guest dashboard (read-only)
- Can view analytics and complaint board
- Cannot submit complaints
- Cannot update status

Student login:
- Username: `student`
- Password: `student123`
- Can submit complaints
- Can view complaints and analytics
- Cannot update status

Staff login:
- Username: `staff`
- Password: `staff123`
- Can view complaints and analytics
- Can update complaint status
- Submit panel hidden

UI features:
- KPI cards (Total, Pending, In Progress, Resolved, Rejected)
- Department distribution chart
- Status donut chart
- Last 7 days trend chart
- Complaint board grouped by status
- Light/dark theme toggle

## Deploy (AWS SAM)

Prerequisites:
- AWS CLI installed
- AWS SAM CLI installed
- AWS credentials configured (`aws configure`)

From project root:

```bash
sam build
sam deploy --guided
```

Recommended guided values:
- Stack name: `smart-campus-complaints`
- Region: `ap-south-1` (or your preferred region)
- Confirm changeset: `Y`
- Allow IAM role creation: `Y`
- Disable rollback: `N`
- Save arguments to config file: `Y`

If you previously failed deployment and stack is `ROLLBACK_COMPLETE`:

```bash
aws cloudformation delete-stack --stack-name smart-campus-complaints
aws cloudformation wait stack-delete-complete --stack-name smart-campus-complaints
sam deploy
```

## Get API Endpoint

```bash
aws cloudformation describe-stacks \
  --stack-name smart-campus-complaints \
  --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue" \
  --output text
```

## Local Frontend Run

```bash
cd frontend
python -m http.server 5500
```

Open:
- `http://localhost:5500/index.html`

Note: The current frontend script has the API endpoint hardcoded. Update `API_BASE_URL` in [frontend/script.js](./frontend/script.js) if your endpoint changes.

## API Testing

Replace `<API_ENDPOINT>` with your deployed endpoint.

POST complaint:

```bash
curl -X POST "<API_ENDPOINT>/complaint" \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"WiFi in hostel is not working\"}"
```

GET complaints:

```bash
curl -X GET "<API_ENDPOINT>/complaints"
```

PUT status (staff action):

```bash
curl -X PUT "<API_ENDPOINT>/complaint/status" \
  -H "Content-Type: application/json" \
  -d "{\"complaint_id\":\"<COMPLAINT_ID>\",\"status\":\"In Progress\"}"
```

## Department Routing Rules

Keyword mapping example:
- IT: `wifi`, `internet`, `network`, `computer`, `projector`, `printer`
- Food: `food`, `canteen`, `mess`, `meal`, `hygiene`
- Maintenance: `clean`, `washroom`, `toilet`, `water`, `leak`, `electricity`, `fan`, `ac`
- Admin: `fee`, `admission`, `certificate`, `scholarship`, `hostel`, `office`
- Fallback:
  - Negative/mixed sentiment -> `Admin`
  - Otherwise -> `General`

## Free Tier Notes

- DynamoDB uses `PAY_PER_REQUEST`
- Lambdas use low memory/timeouts
- Comprehend is called only during submit flow
- Keep request volume modest to stay within free-tier-friendly usage
