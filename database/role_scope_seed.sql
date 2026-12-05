-- Pawnhop role scope assignment
--
-- Run AFTER role_scope_migration.sql. Replace the placeholder IDs with actual
-- rows from your test data. This is intentionally a separate step: assigning
-- an arbitrary pawnshop to an employee would silently distort the subject area.
--
-- Discover the organizations to assign:
-- SELECT pawnshop_id, name FROM pawnshop ORDER BY pawnshop_id;

-- One or more workplaces can be assigned to the cashier and manager.
-- INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
-- VALUES ('pawnwhop_assessor_cashier', <pawnshop_id>)
-- ON CONFLICT DO NOTHING;
--
-- INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
-- VALUES ('pawnwhop_pawnshop_manager', <pawnshop_id>)
-- ON CONFLICT DO NOTHING;

-- The owner portfolio is an explicit set of organizations. Repeat this block
-- for every pawnshop the owner must be able to analyse.
-- INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
-- VALUES ('pawnwhop_owner', <pawnshop_id>)
-- ON CONFLICT DO NOTHING;

-- Verification. It returns the configured scope without exposing passwords.
SELECT database_username, pawnshop_id
FROM app_user_pawnshop_scope
ORDER BY database_username, pawnshop_id;

-- Legacy owner_id portfolios, if they were configured in an older version:
-- SELECT database_username, owner_id
-- FROM app_user_owner_scope
-- ORDER BY database_username, owner_id;
