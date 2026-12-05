# Pawnhop implementation report

## Completed work

All existing client routes were retained and received the shared visual system:
login, dashboard, loans and pledged items, clients, pawnshops, owners,
dictionaries and reporting. Tables retain search, sorting, pagination and CRUD
controls that were already implemented. Reporting keeps its server queries,
charts and Excel export.

The dashboard is no longer a static permissions page. It fetches only registry
counts available to the signed-in role. Financial values use real permitted
reports; the city analyst alone receives the city-wide share distribution.

The new admin module covers the supplied `employee` and `position` data model.
It supports employee page loading/search, creation, editing and deletion; it
also offers position directory CRUD. New backend endpoints use the same DTO
style as other dictionaries and are explicitly guarded by Spring Security.

Entity navigation now has permanent URLs for clients, pawnshops and loans.
The registry opens `/records/client/:id`, `/records/pawnshop/:id` and
`/records/loan/:id`; these pages load the requested record again after a
browser refresh. Loan cards also request the existing loan-items endpoint.
Missing records receive an explicit HTTP 404 from new backward-compatible
single-record endpoints and are displayed as a not-found state rather than an
empty modal.

## Security and integration corrections

- JWT/Bearer handling remains in the existing Axios interceptor.
- Replaced technical `ADMIN`/`OPERATOR`/`ANALYST` placeholders with five
  domain roles: assessor-cashier, pawnshop manager, owner, city analyst and
  registry registrar. Each has a PostgreSQL account, group role and Spring
  routing datasource.
- UI permissions mirror Spring Security and PostgreSQL GRANT/RLS. Every
  report endpoint also has endpoint-level `@PreAuthorize`, and the report page
  renders only reports assigned to the current role.
- Added a real account-to-pawnshop mapping (`app_user_pawnshop_scope`) and
  RLS policies for organizations, clients, loans, pledged items and employees.
  The registrar now maintains cashier, manager and owner portfolios in a
  dedicated UI; every role receives only its server-filtered pawnshops.
- Moved client correction from the report catalogue to a dedicated Clients
  workspace and exposed the business endpoint `/api/clients/corrections`.
  The PostgreSQL implementation remains internal and respects the caller's
  RLS policy through an invoker-security view.
- Kept RANGE/LIST partitioning as a laboratory implementation rather than a
  misleading business feature. `refresh_partition_lab_data()` refreshes only
  its derived copies from `loan`; no application role receives those tables.
- Added the city analyst's read-only **«Архитектура данных»** page. Its
  dedicated API obtains only aggregate counts and the refresh timestamp through
  a narrowly granted PostgreSQL function; it cannot return loan rows or invoke
  the refresh procedure.
- Reworked report wording into product language: **«Сводные отчёты»** and
  role-aware **«Рабочие/аналитические выборки»**. Added in-product completion
  notifications for operational saves, scope changes, generated selections and
  XLSX export, together with an opt-in native browser-notification setting.
- Employee and position records are available to the pawnshop manager rather
  than a fictitious super-administrator.
- Integrated corrected laboratory queries in SQL functions/views and REST:
  unreturned pledged-item selection, period parameters, item-type mask,
  client history with unreturned totals, inactive pawnshops, `UNION` + `CASE`,
  and total/including aggregates with amounts.
- Embedded credentials were removed from `application.properties` and
  `roles.sql`; the README documents environment-based startup.
- The existing pawnshop delete route and incomplete employee POST/DELETE routes
  were corrected.

## Verification

- `frontend: npm run build` — passed TypeScript checking and Vite production
  build after the entity-card/navigation update.
- `backend: ./mvnw -DskipTests compile` — passed after adding the three
  single-record routes and their 404 responses.
- `backend: ./mvnw -q -DskipTests package` — passed after the final route and
  security cleanup.
- `frontend: npm run build` — passed TypeScript checking and Vite production
  build. Vite reports only its non-blocking bundle-size recommendation.
- Local PostgreSQL migration check — `client_corrections_migration.sql`, the
  partition cleanup migration and `refresh_partition_lab_data()` completed
  successfully.
- Live role smoke check on a separate Backend port — all five PostgreSQL
  accounts authenticated; cashier and manager received `200` from
  `/api/clients/corrections`, the city analyst received `403`, and the removed
  partition API did not expose data (`403`).
- Laboratory isolation check — `loan_range` was refreshed to the same count
  as `loan` (574001); `loan_list` and `loan_plain` contained the 2023 subset
  (71457 each); the manager has no `SELECT` grant on `loan_range`.
- Architecture API smoke check — city analyst received `200` and the actual
  aggregate values; pawnshop manager received `403` for the same endpoint.
- Production bundle check — no mock fixture marker was found.
- Visual check — login screen rendered locally and was reviewed at desktop size.
- `backend: ./mvnw test` — Java compilation and test compilation passed. The
  Spring contexts could not start because no local PostgreSQL instance was
  listening on port 5433 and configuration intentionally contains no password.
  The Docker API was also unavailable to the execution environment, so
  database-backed integration tests and live CRUD verification could not be
  completed here.

## Remaining limits

- Full end-to-end CRUD verification still depends on the specific test rows
  available in PostgreSQL. A report with no matching loans is an empty result,
  not a role or query failure; the registrar can assign an operational account
  to a pawnshop containing the desired test records.
- The backend has no audit-event API, so a “latest events” feed is intentionally
  absent rather than populated with fictitious records.
- The backend has no `/api/users` resource; PostgreSQL roles are administered
  through SQL, not a fabricated web screen.
- Owner portfolios are assigned by the registrar through **«Рабочие области»**;
  the registrar cannot manage PostgreSQL logins, passwords or role membership.
- A time-series endpoint is not available, so the dashboard intentionally does
  not invent a line chart, period-over-period change or date filter. Existing
  report endpoints provide the meaningful distribution/status charts instead.
- Core registries keep server-side search and pagination. Their current page
  size is a conservative fixed server request size (50; 25 for employees), so
  adding a user-controlled page-size selector remains a focused follow-up
  rather than being simulated client-side.
