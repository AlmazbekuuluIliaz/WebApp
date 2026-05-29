# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Beatris — backend for a medical-center web app (clinic info, auth, appointments, products/cart/orders, doctor recommendations, admin). FastAPI + SQLAlchemy + Alembic against MySQL. Russian is the working language for user-facing strings and explanations.

`README.md` and `AGENTS.md` are the long-form references; consult them when something here is missing. Respond to the user in Russian unless they switch.

## Commands

Environment: Windows + PowerShell. The venv at `.\.venv` is the canonical interpreter — invoke executables through it (running bare `python`/`alembic` from PATH usually picks up the wrong environment).

```powershell
# Run the API (also: .\run_backend.ps1)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Alembic
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe heads
.\.venv\Scripts\alembic.exe upgrade head

# Seed dev data (idempotent — restores specialist_services links if cleared)
.\.venv\Scripts\python.exe -m app.seed

# Compile-check the whole codebase
.\.venv\Scripts\python.exe -m compileall app alembic

# Tests (pytest is configured; .pytest_cache exists)
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe -m pytest tests/test_security_jwt.py::test_access_token_round_trip_preserves_user_id_and_role
```

Swagger lives at `http://127.0.0.1:8000/docs`; the legacy HTML admin is served by `app/main.py` at `/admin.html` (plus `/admin.js`, `/admin.css`) directly from the repo root.

Dev admin credentials (created by seed): `+77000000000` / `admin12345`.

## Architecture

### Layering

Requests flow: `app/api/routers/<module>.py` → `app/api/deps.py` (auth/role guards, DB session) → `app/repositories.py` (all SQL/business reads & writes) → `app/models.py` (SQLAlchemy) → `app/serializers.py` (SQLAlchemy → camelCase dict for the response). `app/schemas.py` holds Pydantic request/response models. Routes should not query SQLAlchemy directly — repositories own DB access, serializers own shape conversion.

All HTTP routes are mounted under `/api/v1` by `app/api/routers/__init__.py`. Adding a new route module means: create `app/api/routers/foo.py` with a `router`, then register it in that `__init__.py`.

### Source-of-truth hierarchy

When the OpenAPI contract, SQL schema, and code disagree, resolve in this order:

1. `C:/Users/Ильяз/Downloads/openapi.yaml` (external — do not modify without an explicit user request)
2. `SQL_Beatrice_simple.sql` (the working schema)
3. Current SQLAlchemy models + routes
4. Older docs / SQL files (e.g. `SQL_Beatrice_aligned.sql`) — not authoritative

The OpenAPI sync state is `missing 0 / schema_issues 0`; the backend exposes ~25 extra admin endpoints beyond OpenAPI by design — do not delete them just because they aren't in the contract.

### Naming and types across the boundary

- DB columns: `snake_case`. JSON fields: `camelCase`. The conversion happens in `app/serializers.py` — never leak `snake_case` keys into responses, and don't store `camelCase` in the DB.
- IDs are UUID strings (`CHAR(36)`), not integers.
- Money is `DECIMAL(10,2)` in SQL; serializers cast to `float` for JSON.
- Nested API objects (e.g. `Service.category`, `Cart.items`, `Recommendation.productIds`) are *assembled by the backend through joins/junction tables*, not stored as JSON blobs. When adding a nested response field, check OpenAPI → Pydantic schema → SQLAlchemy model in that order.

### Auth model

JWT in `app/core/security.py` (hand-rolled HS256, not python-jose). `app/api/deps.py` exposes `get_current_user`, `require_admin`, `require_doctor` — use these dependencies rather than re-checking roles inside handlers. Access token rides `Authorization: Bearer ...`; refresh token is set as an HttpOnly cookie and persisted to `refresh_tokens` as a hash (raw refresh tokens are never stored). Admins log in via the normal `/api/v1/auth/login` — there is no separate admin login route.

Roles: `patient`, `doctor`, `admin`. Appointment statuses: `pending | confirmed | completed | cancelled`. Order statuses: `created | paid | processing | delivered | cancelled`. Payment statuses: `pending | paid | failed | refunded`. These literal values must match OpenAPI exactly.

### Appointment slots

Slot calculation is in `app/appointment_slots.py` and called from the appointments route. It combines `doctor_schedule`, existing non-cancelled `appointments`, and the chosen service's `duration_minutes`. Cancelled appointments do *not* block their slot. The frontend (or test client) flow is: pick service → pick specialist → `GET /appointments/available-slots` → `POST /appointments`.

### Soft delete

Destructive admin operations are soft deletes via a flag, not row removal:

- `services.is_active = false`
- `specialists.is_active = false`
- `products.is_active = false`
- `doctor_schedule.is_available = false`
- Orders are never deleted as a CRUD action.

When adding admin endpoints that "delete" anything, follow this pattern unless the user explicitly asks for a hard delete.

## Working rules (from AGENTS.md)

- Don't recreate or drop the MySQL database — it has real data. Schema changes go through a new Alembic revision.
- Don't modify anything under `C:/Users/Ильяз/Downloads/` (including `openapi.yaml`) without an explicit request.
- Payment is currently a stub in the orders route — don't replace it with a real provider integration unless asked.
- Frontend work (anything beyond the existing `admin.html`/`admin.js`/`admin.css`) is out of scope until the user opens that phase.
- When changing SQL, propagate to: SQLAlchemy model → Pydantic schema → serializer → Alembic migration → seed if relevant.
