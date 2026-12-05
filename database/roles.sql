-- Pawnhop domain roles, privileges and Row Level Security.
-- Run from psql after schema.sql, views.sql and functions.sql:
-- psql ... -v pawnwhop_assessor_cashier_password='...' \
--          -v pawnwhop_pawnshop_manager_password='...' \
--          -v pawnwhop_owner_password='...' \
--          -v pawnwhop_city_analyst_password='...' \
--          -v pawnwhop_registrar_password='...' -f roles.sql
--
-- The script is idempotent and intentionally does not remove legacy roles;
-- that keeps an existing database recoverable while the app switches to the
-- five new service accounts.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'assessor_cashier_role') THEN CREATE ROLE assessor_cashier_role NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawnshop_manager_role') THEN CREATE ROLE pawnshop_manager_role NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'owner_role') THEN CREATE ROLE owner_role NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'city_analyst_role') THEN CREATE ROLE city_analyst_role NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'registrar_role') THEN CREATE ROLE registrar_role NOLOGIN; END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawnwhop_assessor_cashier') THEN CREATE ROLE pawnwhop_assessor_cashier LOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawnwhop_pawnshop_manager') THEN CREATE ROLE pawnwhop_pawnshop_manager LOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawnwhop_owner') THEN CREATE ROLE pawnwhop_owner LOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawnwhop_city_analyst') THEN CREATE ROLE pawnwhop_city_analyst LOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawnwhop_registrar') THEN CREATE ROLE pawnwhop_registrar LOGIN; END IF;
END $$;

ALTER ROLE pawnwhop_assessor_cashier PASSWORD :'pawnwhop_assessor_cashier_password';
ALTER ROLE pawnwhop_pawnshop_manager PASSWORD :'pawnwhop_pawnshop_manager_password';
ALTER ROLE pawnwhop_owner PASSWORD :'pawnwhop_owner_password';
ALTER ROLE pawnwhop_city_analyst PASSWORD :'pawnwhop_city_analyst_password';
ALTER ROLE pawnwhop_registrar PASSWORD :'pawnwhop_registrar_password';

GRANT assessor_cashier_role TO pawnwhop_assessor_cashier;
GRANT pawnshop_manager_role TO pawnwhop_pawnshop_manager;
GRANT owner_role TO pawnwhop_owner;
GRANT city_analyst_role TO pawnwhop_city_analyst;
GRANT registrar_role TO pawnwhop_registrar;

GRANT USAGE ON SCHEMA public TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role;

-- Shared read-only dictionaries.
GRANT SELECT ON district, owner_type, ownership_type, social_status, pledge_item_type
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role;

-- Оценщик-кассир: clients, loans and pledges; no deletion or registry changes.
GRANT SELECT ON pawnshop, client, loan, loan_item TO assessor_cashier_role;
GRANT INSERT, UPDATE ON client, loan, loan_item TO assessor_cashier_role;
GRANT USAGE, SELECT ON SEQUENCE client_client_id_seq, loan_loan_id_seq TO assessor_cashier_role;

-- Управляющий: same operational work plus employee and position management.
GRANT SELECT ON pawnshop, client, loan, loan_item, employee, position TO pawnshop_manager_role;
GRANT INSERT, UPDATE ON client, loan, loan_item, employee, position TO pawnshop_manager_role;
GRANT DELETE ON employee, position TO pawnshop_manager_role;
GRANT USAGE, SELECT ON SEQUENCE client_client_id_seq, loan_loan_id_seq, employee_employee_id_seq, position_position_id_seq
TO pawnshop_manager_role;

-- Owner and city analyst work only with aggregate reports; no client PII.
GRANT SELECT ON pawnshop, owners, loan, loan_item TO owner_role, city_analyst_role;
-- The city analyst receives client data only through the approved report
-- "Clients without loans"; the REST client registry remains unavailable.
GRANT SELECT ON client TO city_analyst_role;

-- Registrar maintains only organizations and their owners.
GRANT SELECT, INSERT, UPDATE ON pawnshop, owners TO registrar_role;
GRANT USAGE, SELECT ON SEQUENCE pawnshop_pawnshop_id_seq, owners_owner_id_seq TO registrar_role;

-- Stored reports. These grants match controller-level @PreAuthorize checks.
GRANT EXECUTE ON FUNCTION get_loans_by_pawnshop(INT), get_items_by_type(INT),
    get_loans_by_period(DATE, DATE), get_overdue_loans(DATE),
    get_client_statistics_by_id(INT), get_open_loans_due_in_period(INT, DATE, DATE),
    get_clients_by_item_type(INT, DATE, DATE), get_large_or_overdue_loans(amount_domain)
TO assessor_cashier_role;

GRANT EXECUTE ON FUNCTION get_loans_by_pawnshop(INT), get_items_by_type(INT),
    get_loans_by_period(DATE, DATE), get_overdue_loans(DATE),
    get_pawnshop_statistics(INT), get_client_statistics_by_id(INT),
    get_open_loans_due_in_period(INT, DATE, DATE),
    get_clients_multiple_loans_by_period(DATE, DATE), get_clients_by_item_type(INT, DATE, DATE),
    get_large_or_overdue_loans(amount_domain)
TO pawnshop_manager_role;

GRANT EXECUTE ON FUNCTION get_pawnshop_statistics(INT), get_pawnshops_by_pledge_type_mask(VARCHAR),
    get_district_pledge_value(INT, amount_domain), get_inactive_pawnshops(DATE, DATE)
TO owner_role;

GRANT EXECUTE ON FUNCTION get_pawnshops_by_pledge_type_mask(VARCHAR),
    get_district_pledge_value(INT, amount_domain), get_inactive_pawnshops(DATE, DATE)
TO city_analyst_role;

GRANT SELECT ON vw_pawnshop_info TO owner_role, city_analyst_role, registrar_role;
GRANT SELECT ON vw_loan_info, vw_loan_items_info, vw_clients_with_loans, vw_loan_status
TO assessor_cashier_role, pawnshop_manager_role;
GRANT SELECT ON vw_clients_without_loans TO city_analyst_role;
REVOKE SELECT ON vw_clients_without_loans FROM assessor_cashier_role, pawnshop_manager_role;
GRANT SELECT, UPDATE ON vw_client_edit TO assessor_cashier_role, pawnshop_manager_role;
GRANT SELECT ON vw_pawnshops_with_loans, vw_pawnshop_loan_count, vw_pawnshop_loan_statistics
TO owner_role;
GRANT SELECT ON vw_pawnshops_with_loans, vw_pawnshop_loan_count,
    vw_pawnshop_above_average_loan_count, vw_pawnshop_total_share, vw_pawnshop_loan_statistics
TO city_analyst_role;
GRANT SELECT ON vw_pawnshop_loan_statistics TO pawnshop_manager_role;

-- RLS is deliberately functional (not merely menu hiding). Current schema
-- lacks a user-to-pawnshop / user-to-owner link, so a per-organization row
-- predicate cannot be expressed safely yet; see docs/ROLE_ACCESS.md.
ALTER TABLE position ENABLE ROW LEVEL SECURITY;
ALTER TABLE pledge_item_type ENABLE ROW LEVEL SECURITY;
ALTER TABLE ownership_type ENABLE ROW LEVEL SECURITY;
ALTER TABLE district ENABLE ROW LEVEL SECURITY;
ALTER TABLE owner_type ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE pawnshop ENABLE ROW LEVEL SECURITY;
ALTER TABLE client ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee ENABLE ROW LEVEL SECURITY;

ALTER TABLE position FORCE ROW LEVEL SECURITY;
ALTER TABLE pledge_item_type FORCE ROW LEVEL SECURITY;
ALTER TABLE ownership_type FORCE ROW LEVEL SECURITY;
ALTER TABLE district FORCE ROW LEVEL SECURITY;
ALTER TABLE owner_type FORCE ROW LEVEL SECURITY;
ALTER TABLE social_status FORCE ROW LEVEL SECURITY;
ALTER TABLE owners FORCE ROW LEVEL SECURITY;
ALTER TABLE pawnshop FORCE ROW LEVEL SECURITY;
ALTER TABLE client FORCE ROW LEVEL SECURITY;
ALTER TABLE loan FORCE ROW LEVEL SECURITY;
ALTER TABLE loan_item FORCE ROW LEVEL SECURITY;
ALTER TABLE employee FORCE ROW LEVEL SECURITY;

-- Re-running the script replaces its policies predictably.
DROP POLICY IF EXISTS dictionary_read_policy ON position;
DROP POLICY IF EXISTS dictionary_read_policy ON pledge_item_type;
DROP POLICY IF EXISTS dictionary_read_policy ON ownership_type;
DROP POLICY IF EXISTS dictionary_read_policy ON district;
DROP POLICY IF EXISTS dictionary_read_policy ON owner_type;
DROP POLICY IF EXISTS dictionary_read_policy ON social_status;
DROP POLICY IF EXISTS pawnshop_read_policy ON pawnshop;
DROP POLICY IF EXISTS pawnshop_registrar_policy ON pawnshop;
DROP POLICY IF EXISTS owners_read_policy ON owners;
DROP POLICY IF EXISTS owners_registrar_policy ON owners;
DROP POLICY IF EXISTS cashier_client_policy ON client;
DROP POLICY IF EXISTS manager_client_policy ON client;
DROP POLICY IF EXISTS cashier_loan_policy ON loan;
DROP POLICY IF EXISTS manager_loan_policy ON loan;
DROP POLICY IF EXISTS portfolio_loan_read_policy ON loan;
DROP POLICY IF EXISTS cashier_loan_item_policy ON loan_item;
DROP POLICY IF EXISTS manager_loan_item_policy ON loan_item;
DROP POLICY IF EXISTS portfolio_loan_item_read_policy ON loan_item;
DROP POLICY IF EXISTS manager_employee_policy ON employee;
DROP POLICY IF EXISTS manager_position_policy ON position;

CREATE POLICY dictionary_read_policy ON pledge_item_type FOR SELECT
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY dictionary_read_policy ON ownership_type FOR SELECT
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY dictionary_read_policy ON district FOR SELECT
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY dictionary_read_policy ON owner_type FOR SELECT
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY dictionary_read_policy ON social_status FOR SELECT
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY dictionary_read_policy ON position FOR SELECT
TO pawnshop_manager_role USING (true);

CREATE POLICY pawnshop_read_policy ON pawnshop FOR SELECT
TO assessor_cashier_role, pawnshop_manager_role, owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY pawnshop_registrar_policy ON pawnshop FOR ALL
TO registrar_role USING (true) WITH CHECK (true);

CREATE POLICY owners_read_policy ON owners FOR SELECT
TO owner_role, city_analyst_role, registrar_role USING (true);
CREATE POLICY owners_registrar_policy ON owners FOR ALL
TO registrar_role USING (true) WITH CHECK (true);

CREATE POLICY cashier_client_policy ON client FOR ALL
TO assessor_cashier_role USING (true) WITH CHECK (true);
CREATE POLICY manager_client_policy ON client FOR ALL
TO pawnshop_manager_role USING (true) WITH CHECK (true);
CREATE POLICY cashier_loan_policy ON loan FOR ALL
TO assessor_cashier_role USING (true) WITH CHECK (true);
CREATE POLICY manager_loan_policy ON loan FOR ALL
TO pawnshop_manager_role USING (true) WITH CHECK (true);
CREATE POLICY portfolio_loan_read_policy ON loan FOR SELECT
TO owner_role, city_analyst_role USING (true);
CREATE POLICY cashier_loan_item_policy ON loan_item FOR ALL
TO assessor_cashier_role USING (true) WITH CHECK (true);
CREATE POLICY manager_loan_item_policy ON loan_item FOR ALL
TO pawnshop_manager_role USING (true) WITH CHECK (true);
CREATE POLICY portfolio_loan_item_read_policy ON loan_item FOR SELECT
TO owner_role, city_analyst_role USING (true);
CREATE POLICY manager_employee_policy ON employee FOR ALL
TO pawnshop_manager_role USING (true) WITH CHECK (true);
CREATE POLICY manager_position_policy ON position FOR ALL
TO pawnshop_manager_role USING (true) WITH CHECK (true);

-- Smoke checks after deployment:
SELECT member.rolname AS user_name, role.rolname AS granted_role
FROM pg_auth_members am
JOIN pg_roles member ON member.oid = am.member
JOIN pg_roles role ON role.oid = am.roleid
WHERE member.rolname LIKE 'pawnwhop_%'
ORDER BY member.rolname, role.rolname;
