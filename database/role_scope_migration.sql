-- Pawnhop account scopes
--
-- This migration fills the missing business link between a PostgreSQL login
-- account and the organization(s) or owner portfolio it represents. It is
-- required for truthful row-level access: an assessor must not choose any
-- pawnshop in the city, and an owner must not see organizations outside the
-- portfolio assigned by the registrar.
--
-- Run this AFTER roles.sql. It deliberately creates no arbitrary assignments:
-- choose the real test organizations in role_scope_seed.sql afterwards.

CREATE TABLE IF NOT EXISTS app_user_pawnshop_scope (
    database_username VARCHAR(63) NOT NULL,
    pawnshop_id INT NOT NULL REFERENCES pawnshop(pawnshop_id) ON DELETE CASCADE,
    PRIMARY KEY (database_username, pawnshop_id)
);

CREATE TABLE IF NOT EXISTS app_user_owner_scope (
    database_username VARCHAR(63) NOT NULL,
    owner_id INT NOT NULL REFERENCES owners(owner_id) ON DELETE CASCADE,
    PRIMARY KEY (database_username, owner_id)
);

-- A client becomes visible to an operational account only after that account's
-- organization has registered the client or issued a loan to that client.
CREATE TABLE IF NOT EXISTS client_pawnshop_scope (
    client_id INT NOT NULL REFERENCES client(client_id) ON DELETE CASCADE,
    pawnshop_id INT NOT NULL REFERENCES pawnshop(pawnshop_id) ON DELETE CASCADE,
    PRIMARY KEY (client_id, pawnshop_id)
);

CREATE INDEX IF NOT EXISTS idx_client_pawnshop_scope_pawnshop
    ON client_pawnshop_scope(pawnshop_id);

-- Existing historic loans establish existing client access, without inventing
-- any new relationship.
INSERT INTO client_pawnshop_scope (client_id, pawnshop_id)
SELECT DISTINCT client_id, pawnshop_id
FROM loan
WHERE client_id IS NOT NULL AND pawnshop_id IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION app_current_pawnshop_ids()
RETURNS INT[]
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT COALESCE(array_agg(scope.pawnshop_id), ARRAY[]::INT[])
    FROM app_user_pawnshop_scope scope
    WHERE scope.database_username = session_user;
$$;

CREATE OR REPLACE FUNCTION app_current_owner_ids()
RETURNS INT[]
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT COALESCE(array_agg(scope.owner_id), ARRAY[]::INT[])
    FROM app_user_owner_scope scope
    WHERE scope.database_username = session_user;
$$;

CREATE OR REPLACE FUNCTION app_has_client_pawnshop_access(p_client_id INT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM client_pawnshop_scope scope
        WHERE scope.client_id = p_client_id
          AND scope.pawnshop_id = ANY(app_current_pawnshop_ids())
    );
$$;

-- New clients inherit the current operator's organization assignment. A client
-- created by an unassigned operational account is rejected by the RLS policy.
CREATE OR REPLACE FUNCTION app_assign_new_client_scope()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO client_pawnshop_scope (client_id, pawnshop_id)
    SELECT NEW.client_id, scope.pawnshop_id
    FROM app_user_pawnshop_scope scope
    WHERE scope.database_username = session_user
    ON CONFLICT DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION app_assign_loan_client_scope()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NEW.client_id IS NOT NULL AND NEW.pawnshop_id IS NOT NULL THEN
        INSERT INTO client_pawnshop_scope (client_id, pawnshop_id)
        VALUES (NEW.client_id, NEW.pawnshop_id)
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_new_client_scope ON client;
CREATE TRIGGER trg_assign_new_client_scope
AFTER INSERT ON client
FOR EACH ROW EXECUTE FUNCTION app_assign_new_client_scope();

DROP TRIGGER IF EXISTS trg_assign_loan_client_scope ON loan;
CREATE TRIGGER trg_assign_loan_client_scope
AFTER INSERT OR UPDATE OF client_id, pawnshop_id ON loan
FOR EACH ROW EXECUTE FUNCTION app_assign_loan_client_scope();

REVOKE ALL ON app_user_pawnshop_scope, app_user_owner_scope, client_pawnshop_scope
FROM PUBLIC, assessor_cashier_role, pawnshop_manager_role, owner_role,
     city_analyst_role, registrar_role;

-- The registrar maintains organization records, therefore this role also
-- manages the assignment of the two operational accounts to a workplace.
-- It cannot change passwords or PostgreSQL group membership through the app.
GRANT SELECT, INSERT, DELETE ON app_user_pawnshop_scope TO registrar_role;

GRANT EXECUTE ON FUNCTION app_current_pawnshop_ids(), app_current_owner_ids(),
    app_has_client_pawnshop_access(INT)
TO assessor_cashier_role, pawnshop_manager_role, owner_role;

-- The city analyst has a dedicated comparative report "Pawnshops and their
-- loans". The controller authorizes it, therefore the view grant must match.
GRANT SELECT ON vw_pawnshops_with_loans TO city_analyst_role;
GRANT SELECT ON client, vw_clients_without_loans TO city_analyst_role;
REVOKE SELECT ON vw_clients_without_loans FROM assessor_cashier_role, pawnshop_manager_role;

-- Replace broad interim policies from roles.sql with policies based on the
-- account scope. The city analyst and registrar retain their intended citywide
-- views; they do not receive operational client data.
DROP POLICY IF EXISTS pawnshop_read_policy ON pawnshop;
DROP POLICY IF EXISTS pawnshop_registrar_policy ON pawnshop;
DROP POLICY IF EXISTS owners_read_policy ON owners;
DROP POLICY IF EXISTS owners_registrar_policy ON owners;
DROP POLICY IF EXISTS cashier_client_policy ON client;
DROP POLICY IF EXISTS manager_client_policy ON client;
DROP POLICY IF EXISTS client_city_analytics_read_policy ON client;
DROP POLICY IF EXISTS cashier_loan_policy ON loan;
DROP POLICY IF EXISTS manager_loan_policy ON loan;
DROP POLICY IF EXISTS portfolio_loan_read_policy ON loan;
DROP POLICY IF EXISTS cashier_loan_item_policy ON loan_item;
DROP POLICY IF EXISTS manager_loan_item_policy ON loan_item;
DROP POLICY IF EXISTS portfolio_loan_item_read_policy ON loan_item;
DROP POLICY IF EXISTS manager_employee_policy ON employee;

CREATE POLICY pawnshop_operational_scope ON pawnshop
FOR SELECT TO assessor_cashier_role, pawnshop_manager_role
USING (pawnshop_id = ANY(app_current_pawnshop_ids()));

CREATE POLICY pawnshop_owner_scope ON pawnshop
FOR SELECT TO owner_role
USING (
    pawnshop_id = ANY(app_current_pawnshop_ids())
    -- Compatibility with existing installations that used owner portfolios.
    OR owner_id = ANY(app_current_owner_ids())
);

CREATE POLICY pawnshop_city_read_policy ON pawnshop
FOR SELECT TO city_analyst_role, registrar_role USING (true);

CREATE POLICY pawnshop_registrar_write_policy ON pawnshop
FOR ALL TO registrar_role USING (true) WITH CHECK (true);

CREATE POLICY owners_owner_scope ON owners
FOR SELECT TO owner_role
USING (
    owner_id = ANY(app_current_owner_ids())
    OR EXISTS (
        SELECT 1 FROM pawnshop
        WHERE pawnshop.owner_id = owners.owner_id
          AND pawnshop.pawnshop_id = ANY(app_current_pawnshop_ids())
    )
);

CREATE POLICY owners_city_read_policy ON owners
FOR SELECT TO city_analyst_role, registrar_role USING (true);

CREATE POLICY owners_registrar_write_policy ON owners
FOR ALL TO registrar_role USING (true) WITH CHECK (true);

CREATE POLICY client_operational_read_policy ON client
FOR SELECT TO assessor_cashier_role, pawnshop_manager_role
USING (app_has_client_pawnshop_access(client_id));

CREATE POLICY client_operational_update_policy ON client
FOR UPDATE TO assessor_cashier_role, pawnshop_manager_role
USING (app_has_client_pawnshop_access(client_id))
WITH CHECK (app_has_client_pawnshop_access(client_id));

CREATE POLICY client_operational_insert_policy ON client
FOR INSERT TO assessor_cashier_role, pawnshop_manager_role
WITH CHECK (cardinality(app_current_pawnshop_ids()) > 0);

-- This is intentionally limited to the read-only city analyst report. The
-- SecurityConfig does not expose /api/clients to this role.
CREATE POLICY client_city_analytics_read_policy ON client
FOR SELECT TO city_analyst_role USING (true);

CREATE POLICY loan_operational_scope ON loan
FOR ALL TO assessor_cashier_role, pawnshop_manager_role
USING (pawnshop_id = ANY(app_current_pawnshop_ids()))
WITH CHECK (pawnshop_id = ANY(app_current_pawnshop_ids()));

CREATE POLICY loan_owner_scope ON loan
FOR SELECT TO owner_role
USING (
    pawnshop_id = ANY(app_current_pawnshop_ids())
    -- Compatibility with existing installations that used owner portfolios.
    OR EXISTS (
        SELECT 1 FROM pawnshop p
        WHERE p.pawnshop_id = loan.pawnshop_id
          AND p.owner_id = ANY(app_current_owner_ids())
    )
);

CREATE POLICY loan_city_read_policy ON loan
FOR SELECT TO city_analyst_role USING (true);

CREATE POLICY loan_item_operational_scope ON loan_item
FOR ALL TO assessor_cashier_role, pawnshop_manager_role
USING (
    EXISTS (
        SELECT 1 FROM loan l
        WHERE l.loan_id = loan_item.loan_id
          AND l.pawnshop_id = ANY(app_current_pawnshop_ids())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM loan l
        WHERE l.loan_id = loan_item.loan_id
          AND l.pawnshop_id = ANY(app_current_pawnshop_ids())
    )
);

CREATE POLICY loan_item_owner_scope ON loan_item
FOR SELECT TO owner_role
USING (
    EXISTS (
        SELECT 1 FROM loan l
        WHERE l.loan_id = loan_item.loan_id
          AND l.pawnshop_id = ANY(app_current_pawnshop_ids())
    )
    -- Compatibility with existing installations that used owner portfolios.
    OR EXISTS (
        SELECT 1 FROM loan l
        JOIN pawnshop p ON p.pawnshop_id = l.pawnshop_id
        WHERE l.loan_id = loan_item.loan_id
          AND p.owner_id = ANY(app_current_owner_ids())
    )
);

CREATE POLICY loan_item_city_read_policy ON loan_item
FOR SELECT TO city_analyst_role USING (true);

CREATE POLICY manager_employee_scope ON employee
FOR ALL TO pawnshop_manager_role
USING (pawnshop_id = ANY(app_current_pawnshop_ids()))
WITH CHECK (pawnshop_id = ANY(app_current_pawnshop_ids()));

-- Security-definer helpers are deliberately not exposed to the browser. Their
-- only consumers are PostgreSQL RLS policies executed for authenticated roles.
