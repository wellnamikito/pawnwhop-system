# Pawnhop API and interface map

| Interface module | Backend endpoints | Access |
| --- | --- | --- |
| Authentication | `POST /api/auth/login`, `GET /api/auth/me` | public login, JWT thereafter |
| Dashboard | `GET /api/pawnshops/page`, `/api/clients/page`, `/api/loans/page`; report endpoints only where permitted | each role sees only its accessible metrics |
| Pawnshops | `/api/pawnshops`, `/api/pawnshops/page` | read: all roles; create/edit: Registrar |
| Owners | `/api/owners`, `/api/owners/page` | read/create/edit: Registrar; read-only: Owner and City analyst |
| Clients | `/api/clients`, `/api/clients/page` | Assessor-cashier and Pawnshop manager |
| Client data corrections | `GET /api/clients/corrections`, `PUT /api/clients/corrections/{clientId}` | Assessor-cashier and Pawnshop manager; RLS-filtered workspace only |
| Loans and pledged items | `/api/loans`, `/api/loans/page`, `/api/loans/{loanId}/items` | Assessor-cashier and Pawnshop manager |
| Dictionaries | `/api/districts`, `/api/owner-types`, `/api/ownership-types`, `/api/social-statuses`, `/api/pledge-item-types` | all roles, read-only |
| Employees and positions | `/api/employees`, `/api/employees/page`, `/api/positions` | Pawnshop manager |
| Reports and XLSX export | `/api/report/**` | endpoint-specific roles; see `ROLE_ACCESS.md` |
| Operational workplace assignments | `GET/POST/DELETE /api/access-scopes/pawnshops` | Registrar only |
| Data architecture | `GET /api/data-architecture/partitioning` | City analyst; aggregate technical status only |

The frontend sends Bearer tokens through the shared Axios client. A 401 clears
the stored token and returns the user to login. Each CRUD screen has loading,
empty and error states; the large registries retain server-side pagination and
pass the `search`, `page` and `size` query parameters to the supplied API.

Physical partition tables are intentionally absent from the REST map: they are
laboratory copies refreshed only by the database owner. The architecture
endpoint carries only their aggregate health/status; see `docs/PARTITIONING.md`.

## Deliberate non-features

The supplied backend has no audit/event stream and no application-level users
endpoint. The redesign does not fabricate a “recent activity” log or a user
management screen. PostgreSQL accounts remain managed by the database role
scripts. This avoids presenting controls that the backend cannot authorize.
