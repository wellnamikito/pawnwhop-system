-- Direct pawnshop portfolios for the Owner role
--
-- Run once after role_scope_migration.sql on an existing Pawnhop database.
-- The registrar may now assign one, several or no pawnshops to pawnwhop_owner
-- through the same "Рабочие области" screen used for cashier and manager.
-- Legacy app_user_owner_scope rows remain valid for backwards compatibility.

GRANT SELECT, INSERT, DELETE ON app_user_pawnshop_scope TO registrar_role;

DROP POLICY IF EXISTS pawnshop_owner_scope ON pawnshop;
CREATE POLICY pawnshop_owner_scope ON pawnshop
FOR SELECT TO owner_role
USING (
    pawnshop_id = ANY(app_current_pawnshop_ids())
    OR owner_id = ANY(app_current_owner_ids())
);

DROP POLICY IF EXISTS owners_owner_scope ON owners;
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

DROP POLICY IF EXISTS loan_owner_scope ON loan;
CREATE POLICY loan_owner_scope ON loan
FOR SELECT TO owner_role
USING (
    pawnshop_id = ANY(app_current_pawnshop_ids())
    OR EXISTS (
        SELECT 1 FROM pawnshop p
        WHERE p.pawnshop_id = loan.pawnshop_id
          AND p.owner_id = ANY(app_current_owner_ids())
    )
);

DROP POLICY IF EXISTS loan_item_owner_scope ON loan_item;
CREATE POLICY loan_item_owner_scope ON loan_item
FOR SELECT TO owner_role
USING (
    EXISTS (
        SELECT 1 FROM loan l
        WHERE l.loan_id = loan_item.loan_id
          AND l.pawnshop_id = ANY(app_current_pawnshop_ids())
    )
    OR EXISTS (
        SELECT 1 FROM loan l
        JOIN pawnshop p ON p.pawnshop_id = l.pawnshop_id
        WHERE l.loan_id = loan_item.loan_id
          AND p.owner_id = ANY(app_current_owner_ids())
    )
);
