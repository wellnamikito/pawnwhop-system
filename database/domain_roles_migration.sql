-- Migration for an existing Pawnhop database previously using
-- ADMIN / OPERATOR / ANALYST. Run this once immediately before the new
-- views.sql, functions.sql and roles.sql files.

DROP VIEW IF EXISTS vw_pawnshop_total_share;
DROP VIEW IF EXISTS vw_pawnshop_loan_statistics;
DROP VIEW IF EXISTS vw_pawnshop_above_average_loan_count;
DROP VIEW IF EXISTS vw_pawnshop_loan_count;

-- PostgreSQL does not allow CREATE OR REPLACE FUNCTION to change the
-- returned table signature, so the updated client-statistics function needs
-- an explicit replacement.
DROP FUNCTION IF EXISTS get_client_statistics_by_id(INT);

CREATE INDEX IF NOT EXISTS idx_loan_client_id ON loan(client_id);
