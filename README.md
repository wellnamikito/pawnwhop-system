# Pawnhop

Pawnhop is a client-server registry for pawnshops, clients, loans and pledged
items. The project uses PostgreSQL, Spring Boot and a React TypeScript client.
The frontend uses the existing REST API with Bearer JWT authentication; it does
not contain a runtime mock-data mode.

## Requirements

- JDK 21 (the project was also compiled with a compatible newer JDK)
- Node.js 20 LTS or newer and npm 10+
- PostgreSQL 16+; Docker Desktop and Docker Compose are optional
- Maven Wrapper is included, so a separate Maven installation is not required

Local addresses:

- frontend: `http://localhost:5173`
- backend: `http://localhost:8080`
- PostgreSQL in the supplied Compose configuration: `localhost:5433`

## PostgreSQL

Start an empty PostgreSQL 16 instance. With Docker:

```bash
export PAWNHOP_POSTGRES_SUPERUSER_PASSWORD='choose-a-strong-password'
cd database
docker compose up -d
cd ..
```

The Compose database owner is `pawnwhop_user`. Apply the SQL to a new database
in this order. `partitioning.sql` creates independent laboratory copies after
the base tables exist; it never replaces the operational `loan` table.

```bash
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/schema.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/employee_positions_migration.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/jsonb_schema.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/views.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/modified_view.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/functions.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/triggers.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/indexes.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/partitioning.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/partition_lab_refresh_migration.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/data_architecture_migration.sql
```

Create the five application roles without writing passwords to a source file.
Define the variables first, then pass them to `psql`:

```bash
export PAWNHOP_DB_ASSESSOR_CASHIER_PASSWORD='choose-a-strong-password'
export PAWNHOP_DB_PAWNSHOP_MANAGER_PASSWORD='choose-a-strong-password'
export PAWNHOP_DB_OWNER_PASSWORD='choose-a-strong-password'
export PAWNHOP_DB_CITY_ANALYST_PASSWORD='choose-a-strong-password'
export PAWNHOP_DB_REGISTRAR_PASSWORD='choose-a-strong-password'

psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop \
  -v pawnwhop_assessor_cashier_password="$PAWNHOP_DB_ASSESSOR_CASHIER_PASSWORD" \
  -v pawnwhop_pawnshop_manager_password="$PAWNHOP_DB_PAWNSHOP_MANAGER_PASSWORD" \
  -v pawnwhop_owner_password="$PAWNHOP_DB_OWNER_PASSWORD" \
  -v pawnwhop_city_analyst_password="$PAWNHOP_DB_CITY_ANALYST_PASSWORD" \
  -v pawnwhop_registrar_password="$PAWNHOP_DB_REGISTRAR_PASSWORD" \
  -f database/roles.sql

# Required for per-organization access of cashier, manager and owner.
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/role_scope_migration.sql
# Enables the registrar screen that assigns role portfolios.
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/access_scope_ui_migration.sql
# Enables direct assignment of one or several pawnshops to the owner role.
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/owner_pawnshop_scope_migration.sql
# Makes the editable client view obey the caller's RLS scope.
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/client_corrections_migration.sql
```

`role_scope_migration.sql` intentionally does not assign a random organization
to a role. Select real test records, then let the registrar assign one or more
real pawnshops to each role:

```sql
-- Run in psql as pawnwhop_user after inspecting the result.
SELECT pawnshop_id, name FROM pawnshop ORDER BY pawnshop_id;

INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
VALUES ('pawnwhop_owner', 1) -- replace 1 with a selected pawnshop
ON CONFLICT DO NOTHING;
```

After the first start, log in as **Регистратор городского реестра** and open
**«Рабочие области»**. There, assign one or several real pawnshops to the
assessor-cashier, pawnshop-manager and/or owner. The registrar can manage role
portfolios, but never passwords or PostgreSQL role membership.
The exact SQL fallback and verification queries are in
`database/role_scope_seed.sql`. The city analyst and registrar are citywide by
subject definition, so they require no assignment.

### Changing a role's working area

Assignments are managed by the **registrar**, not by an operational account in
the web UI: an employee cannot grant themselves access to another organization.
The manager and cashier can choose only from the pawnshops assigned to their
respective accounts; a single assignment is displayed as the current workplace.
The following SQL is only an administrator fallback for recovery or initial
diagnostics:

```sql
-- Add one more organization to the manager's allowed list.
INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
VALUES ('pawnwhop_pawnshop_manager', 2)
ON CONFLICT DO NOTHING;

-- Move the cashier to another workplace. Do not use this for the manager when
-- the manager should retain access to more than one organization.
DELETE FROM app_user_pawnshop_scope
WHERE database_username = 'pawnwhop_assessor_cashier';

INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
VALUES ('pawnwhop_assessor_cashier', 2);

-- Assign an additional owner portfolio when it is really required.
INSERT INTO app_user_owner_scope (database_username, owner_id)
VALUES ('pawnwhop_owner', 2)
ON CONFLICT DO NOTHING;
```

For an existing installation, run `database/employee_positions_migration.sql`
and then `database/domain_roles_migration.sql` before re-running the updated
`views.sql`, `functions.sql`, `roles.sql`, `role_scope_migration.sql`,
`access_scope_ui_migration.sql`, `owner_pawnshop_scope_migration.sql` and
`client_corrections_migration.sql`. The
second migration safely replaces changed report signatures and adds the
client-loan index.

If this installation previously used the old manager partition-diagnostics
screen, run `database/partition_lab_cleanup_migration.sql` once as well. It
only removes obsolete permissions from laboratory copies; it never changes
`loan`.

## Backend

Copy `.env.example` into an untracked local file or export the variables in
your shell. The Spring application reads the following variables directly:

```bash
export PAWNHOP_DB_URL='jdbc:postgresql://localhost:5433/pawnwhop'
export PAWNHOP_DB_ASSESSOR_CASHIER_USERNAME='pawnwhop_assessor_cashier'
export PAWNHOP_DB_PAWNSHOP_MANAGER_USERNAME='pawnwhop_pawnshop_manager'
export PAWNHOP_DB_OWNER_USERNAME='pawnwhop_owner'
export PAWNHOP_DB_CITY_ANALYST_USERNAME='pawnwhop_city_analyst'
export PAWNHOP_DB_REGISTRAR_USERNAME='pawnwhop_registrar'
# Set the five password variables from the database step.
export PAWNHOP_JWT_SECRET="$(openssl rand -base64 48)"

cd backend
./mvnw spring-boot:run
```

The server starts on port `8080`. It authenticates a PostgreSQL login and
returns a JWT. The client then sends that value as `Authorization: Bearer ...`.

## Frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

`VITE_API_BASE_URL=/api` is the recommended local setting: Vite proxies it to
`http://localhost:8080`. For a separately hosted backend, set the complete API
base URL, for example `http://localhost:8080/api`.

Production validation:

```bash
npm run build
```

## Roles and access

- `ASSESSOR_CASHIER` — **Оценщик-кассир**: creates and edits clients, loans
  and pledged items in the assigned pawnshop; has operational reports.
- `PAWNSHOP_MANAGER` — **Управляющий ломбардом**: the cashier's operational
  access plus employee and position management and manager reports.
- `OWNER` — **Владелец**: reads organizations and own-portfolio report types;
  cannot change data or access the client registry.
- `CITY_ANALYST` — **Аналитик городского реестра**: read-only city reporting,
  including comparative, aggregate, and the approved report about clients who
  have never taken a loan. The client registry itself remains unavailable.
- `REGISTRAR` — **Регистратор городского реестра**: creates and edits
  pawnshops and owners and has no loan/client reports.

The client registry contains a separate **«Корректировка данных»** work area
for the cashier and manager. It uses the current role's RLS-filtered client
scope; the technical PostgreSQL view and trigger behind it are not exposed in
the user interface.

## Browser notifications

Pawnhop shows concise in-product notifications after saves, generated report
selections and XLSX export. A signed-in user may also click **«Включить
уведомления»** in the sidebar profile to grant the browser permission. After
that, the same completed actions generate native browser notifications. This is
an opt-in client notification channel; it does not request permission
automatically and it remains usable when the browser notification setting is
unavailable or blocked.

The server enforces these constraints in `SecurityConfig` and PostgreSQL roles
and RLS policies. The frontend mirrors the policy only as a usability layer.

`database/role_scope_migration.sql` adds an explicit mapping from a PostgreSQL
account to its permitted `pawnshop_id` values. PostgreSQL RLS applies it to
organizations, operational loans, pledged items, clients and employees. The
registrar manages cashier, manager and owner portfolios in the UI; each role
sees only a server-filtered set of assigned organizations.
The exact matrix and report allocation are in `docs/ROLE_ACCESS.md`.

Partitioning is a technical laboratory implementation, not a business screen
or role permission. `database/partitioning.sql` creates independent `RANGE`,
`LIST` and baseline copies; `SELECT public.refresh_partition_lab_data()`
refreshes them from `loan` before a demonstration. Details and the `EXPLAIN`
scenarios are in `docs/PARTITIONING.md`.

For the course demonstration, the **Аналитик городского реестра** also has a
read-only **«Архитектура данных»** page. It shows only aggregate freshness and
row counts from the laboratory copies; it does not expose loan rows, physical
partition names or a refresh action. The update still runs only under the
database owner.

There is no `/api/users` endpoint in the supplied backend. PostgreSQL accounts
and group-role membership are therefore administered through `database/roles.sql`
or PostgreSQL administration tools; the frontend does not claim to manage data
that the server cannot manage.

## Project documentation

- `docs/INTEGRATION_MAP.md` — API and UI correspondence
- `docs/ROLE_ACCESS.md` — subject roles, API boundaries and report allocation
- `docs/IMPLEMENTATION_REPORT.md` — implemented scope, verification and limits
- `docs/PARTITIONING.md` — laboratory partitioning setup and refresh procedure
- `CHANGELOG.md` — change history
