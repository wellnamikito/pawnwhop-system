-- Enables the client-correction workspace on an existing database.
-- Run after modified_view.sql and role_scope_migration.sql. Safe to re-run.

ALTER VIEW public.vw_client_edit SET (security_invoker = true);

GRANT SELECT, UPDATE ON public.vw_client_edit
TO assessor_cashier_role, pawnshop_manager_role;
