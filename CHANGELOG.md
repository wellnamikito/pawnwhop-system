# Changelog

## 2026-11-15 — Client corrections and technical partitioning boundary

- Moved client correction out of **Reports** into **Clients → Корректировка
  данных**. The new business API is `/api/clients/corrections`; the PostgreSQL
  editable view remains an internal persistence mechanism and is no longer
  named in the interface.
- Made the editable view use invoker security and granted it only to the
  cashier and manager roles, so its select/update operations obey the same
  client RLS scope as the registry.
- Removed the partition diagnostics page and its REST endpoints. Physical
  partition names and internal row counts are not meaningful operational data.
- Added a documented, database-owner-only
  `refresh_partition_lab_data()` procedure. It rebuilds only the independent
  RANGE/LIST/baseline laboratory copies from `loan`, never the working loan
  registry. Added a compatibility cleanup migration for installations that ran
  the old partition screen migration.
- Added a city-analyst **«Архитектура данных»** page for the course
  demonstration. It reads a narrowly granted aggregate status function and
  cannot access, refresh or inspect the laboratory tables themselves.
- Replaced technical report-tab wording with **«Сводные отчёты»** and role-aware
  **«Рабочие/аналитические выборки»**. Added calm in-product notifications for
  saved records, scope changes, completed report selections and generated XLSX
  files, plus opt-in native browser notifications after explicit user approval.
- Extended **«Рабочие области»** to the Owner role. A registrar can now assign
  one or several explicit pawnshops to the owner portfolio; PostgreSQL RLS
  applies the same list to the owner's organizations and analytical reports.
- Added `database/owner_pawnshop_scope_migration.sql` for existing databases;
  legacy owner-portfolio assignments remain readable during transition.

## 2026-11-08 — Configurable workplaces and visible partitioning

- Replaced the accidental one-pawnshop UI lock with a server-filtered picker:
  when an operational account has several assignments, the cashier or manager
  can select any of those assignments in forms and parameterised reports.
- Fixed report initialisation so the first allowed `pawnshopId` is written into
  request state, not merely displayed as a workplace label. This removes the
  false message «Заполните поле „Ломбард“».
- Added the registrar-only **«Рабочие области»** screen and protected
  `/api/access-scopes/pawnshops`. The registrar can assign or remove only the
  cashier's and manager's pawnshops; an employee cannot change their own scope.
- Added `database/access_scope_ui_migration.sql` for an existing database.
- Moved partition diagnostics out of the loan registry into a dedicated
  manager-only **«Партиционирование»** page. It shows actual RANGE/LIST
  sections, their row counts and sample rows with physical partition names.
- Added workplace RLS for optional `loan_range` and `loan_list` laboratory
  tables, so the manager's technical screen cannot reveal another pawnshop's
  records.

## 2026-11-08 — Stabilised role reports and registry UX

- Fixed the employee registry for the pawnshop manager: it now requests the
  narrow RLS-filtered `/api/pawnshops/options` context rather than the full
  registry page that the role must not read.
- Made each pawnshop parameter field initialise from the account's permitted
  organization list.
- Audited all report endpoints against the five application accounts. The
  manager employee/position endpoints, all operational reports, owner
  portfolio reports, city analyst reports and registrar registries return
  successfully under their appropriate roles.
- Fixed the district pledge-value report for a threshold of `0`: it now means
  "without a minimum threshold" instead of violating PostgreSQL
  `amount_domain` and surfacing as a false access-denied error.
- Added a REST exception handler so database/validation errors return useful
  client-facing `400` responses instead of being routed through secured
  `/error` as `403`.
- Corrected the HTTP contract for an authenticated but forbidden action to
  `403 Forbidden`.
- Added one date formatter for rendered record values. Registry, detail,
  dashboard and report dates are shown as `DD-MM-YYYY`; HTML date controls
  retain their browser-required ISO storage format.
- Refined report visualisations: a chart is now an optional, role-appropriate
  comparison tool, limited to readable top results rather than an automatic
  chart below every table.
- Reworked Excel export into a titled report with generation time, readable
  values, calculated column widths and an auto-filtered header row.

## 2026-11-08 — Role workspaces and scoped access

- Rebuilt sidebar navigation around each domain role instead of displaying a
  generic entity catalogue.
- Added purpose-specific dashboards for cashier, manager, owner, city analyst
  and registrar; all metrics use existing registry/report endpoints only.
- Removed the pawnshop picker for the cashier. The assigned organization is a
  server-side context; the manager can choose only from assigned organizations.
- Fixed independent loading of report parameters: a failed pawnshop lookup no
  longer removes available pledge types or districts.
- Added `database/role_scope_migration.sql` and `role_scope_seed.sql` for
  account-to-pawnshop/owner mappings and PostgreSQL RLS enforcement.
- Added the missing `PawnshopOptionResponseDto` import required to compile the
  `/api/pawnshops/options` endpoint.
- Moved the report "Clients without loans" from the manager to the city
  analyst, where it belongs in the approved query allocation; added its
  narrowly scoped database permission and RLS policy.

## 2026-11-07

### Subject roles, reports and database access

- Replaced the technical `ADMIN`, `OPERATOR` and `ANALYST` model with five
  subject roles: **Оценщик-кассир**, **Управляющий ломбардом**, **Владелец**,
  **Аналитик городского реестра** and **Регистратор городского реестра**.
- Added five dedicated PostgreSQL service accounts, group roles, datasource
  routing entries, Spring Security rules and RLS policies. The registrar
  maintains pawnshops/owners; the manager maintains employees/positions;
  financial and operational endpoints are no longer broadly shared.
- Protected each report endpoint with its own `@PreAuthorize` rule and made
  the React report catalogue role-aware, so each login sees only reports
  assigned to the role. Direct API calls remain protected server-side.
- Integrated corrected laboratory SQL in `functions.sql` and `views.sql`:
  unreturned pledges, period filters, pledge-type masks, a client history
  aggregate with open-loan totals, inactive pawnshops, `UNION` + `CASE`,
  total/including values and the client-loan index.
- Added `database/domain_roles_migration.sql`, `docs/ROLE_ACCESS.md` and
  updated startup/environment instructions for the five accounts.
- Documented the remaining schema limitation truthfully: an account-to-
  pawnshop/owner table is needed before per-organization row filtering can be
  enforced.

## 2026-11-01

### Frontend

- Performed a full visual refinement of the working UI using the **unslop**
  design-audit method: removed violet/pink gradients, blur blobs, coloured
  glows and excessive pill controls; established a quiet ink-neutral surface
  ramp with one accessible blue accent; made type, tables, dialogs, focus
  states and responsive cards more deliberate and consistent.
- Reframed the dashboard as an accounting view rather than a generic welcome
  panel. Its only rich data moment is the real server-backed loan-distribution
  chart; the KPI grid now has an intentional first-card emphasis instead of
  four visually identical tiles.
- Reworked the app shell into a denser registry navigation and introduced the
  thin blue record edge on active navigation, summary and record headers as a
  Pawnhop-specific visual signature.
- Reworked the application shell, authentication page, cards, tables, forms,
  dialogs, filters, pagination and responsive breakpoints into a coherent
  Pawnhop FinTech visual system inspired by the supplied Stripe principles.
- Rebuilt the dashboard around live REST data: registry counts, loan sample,
  report-backed loan volume and active obligations. No dashboard figures are
  hard-coded.
- Disabled the former runtime mock mode and removed it from the API execution
  path; the production build contains no fixture markers.
- Added an administrator-only Employees and positions screen with server-side
  employee search/pagination and CRUD for employees and positions.
- Added controlled server-side search support to the reusable `DataTable`.
- Aligned UI permissions with backend policy: an operator can create/edit core
  records but cannot delete them.
- Fixed pre-existing TypeScript issues in the reports/export flow and restored
  the adapter type entry point.
- Added permanent, protected entity-card routes for clients, pawnshops and
  loans (`/records/:kind/:id`). Cards load a current record directly from the
  API; loan cards also show their real pledged items. The old registry flows
  remain intact.
- Added a clear 404 route plus record-level loading, not-found and error
  states. Registry names/loan numbers now lead to their cards and remain
  keyboard accessible.
- Redesigned employee and position dialogs: fixed the missing modal-card class
  binding, added a compact position form, and grouped the employee form into
  workplace, personal-data and contact sections with responsive behavior.
- Applied the same modal shell to clients, pawnshops, owners, loans, pledge
  items and all dictionaries: consistent headings, guidance text, scrollable
  form content, footer actions and mobile layout.

### Backend and database

- Completed employee CRUD mappings (`POST` and `DELETE`) and fixed the
  `/api/employees` route.
- Added CRUD endpoint and service for `/api/positions`.
- Added employee hiring date to JPA request/response/entity mappings and fixed
  constructor injection plus employee deletion validation.
- Restricted `/api/employees/**` and `/api/positions/**` to `ADMIN` in Spring
  Security and in PostgreSQL grants/RLS.
- Fixed the pawnshop delete mapping to use `/api/pawnshops/{id}`.
- Added `employee_positions_migration.sql` and strengthened the fresh schema
  constraints for `position` and `employee`.
- Removed embedded database credentials and JWT material from application and
  role scripts; configuration is now environment-based.
- Corrected the database Compose build context.
- Added backward-compatible `GET /api/clients/{id}`,
  `GET /api/pawnshops/{id}` and `GET /api/loans/{id}` endpoints. Missing
  records return HTTP 404, which enables correct frontend not-found states.
