# Employee Intake System — Backend

FastAPI backend for the Employee Intake System.

## Architecture & Technology Stack
- **Framework:** FastAPI
- **Language:** Python 3.12+
- **ORM:** SQLAlchemy 2.0
- **Database Driver:** PyMySQL
- **Validation:** Pydantic v2
- **Testing:** pytest, HTTPX

## Database Configuration
The application connects to the `employee_intake_test` database hosted on the existing MySQL test server.
All database connection parameters are loaded from environment variables (`.env`).
No credentials are hardcoded or committed to version control.

### Tables
1. `application_links`: Shareable application links with cryptographically secure tokens.
2. `candidate_applications`: Master candidate application session and status tracking.
3. `candidate_personal`: Personal demographics (Name as per Aadhaar/Govt ID, DOB, Gender, Selfie status).
4. `candidate_address`: Present and permanent address details without GPS tracking.
5. `candidate_document_readiness`: Binary readiness flags for PAN Card and Active Bank Account.
6. `candidate_job_preferences`: Multi-selection of candidate preferred job roles.

## Getting Started

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your connection details:
```bash
cp .env.example .env
```

### 3. Initialize & Seed Database
Run the automated seed script to create all schema tables and populate realistic production-grade data (recruitment campaigns, candidate profiles, KYC documents, avatar images):
```bash
python seed_database.py
```

### 4. Run Development Server
```bash
python run.py
```

### 5. Run Tests
```bash
pytest
```
