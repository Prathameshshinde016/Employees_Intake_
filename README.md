# Employee Intake System

Standalone candidate intake application foundation (Phase 1).

## Workspace Structure
```
employee_intake/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── dependencies/
│   │   ├── middleware/
│   │   ├── core/
│   │   └── main.py
│   ├── tests/
│   ├── requirements.txt
│   ├── .env.example
│   └── README.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── types/
│   │   ├── lib/
│   │   └── App.tsx
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── README.md
├── .gitignore
└── README.md
```

## Database Details
- **Database Names:** `employee_intake` (production) / `employee_intake_test` (test)
- **Character Set:** UTF-8 (`utf8mb4`)
- **Collation:** `utf8mb4_unicode_ci`
- **Host / Server:** Local / Remote MySQL 8.0 (`localhost:3306`)
- **Initialized Tables (6):**
  1. `application_links`
  2. `candidate_applications`
  3. `candidate_personal`
  4. `candidate_address`
  5. `candidate_document_readiness`
  6. `candidate_job_preferences`
- **Seeding Tool:** `python backend/seed_database.py` (populates recruitment drives, candidates, addresses, document readiness, job roles, and avatar images)

## Verification
- Run database seeding: `cd backend && python seed_database.py`
- Backend tests: `cd backend && pytest`
- Frontend build & typecheck: `cd frontend && npm run typecheck && npm run build`
