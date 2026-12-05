-- Enables the registrar's "Рабочие области" screen on an existing database.
-- Run once after role_scope_migration.sql; it is safe to re-run.
GRANT SELECT, INSERT, DELETE ON app_user_pawnshop_scope TO registrar_role;
