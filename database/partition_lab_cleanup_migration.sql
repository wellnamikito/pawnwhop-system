-- Cleanup for databases where the former manager-only partition diagnostics
-- migration had already been executed. It removes only access/policies for
-- independent laboratory copies and never touches public.loan.

DO $$
BEGIN
    IF to_regclass('public.loan_range') IS NOT NULL THEN
        DROP POLICY IF EXISTS manager_loan_range_scope ON public.loan_range;
        ALTER TABLE public.loan_range NO FORCE ROW LEVEL SECURITY;
        ALTER TABLE public.loan_range DISABLE ROW LEVEL SECURITY;
        EXECUTE 'REVOKE ALL ON TABLE public.loan_range FROM pawnshop_manager_role';
    END IF;

    IF to_regclass('public.loan_list') IS NOT NULL THEN
        DROP POLICY IF EXISTS manager_loan_list_scope ON public.loan_list;
        ALTER TABLE public.loan_list NO FORCE ROW LEVEL SECURITY;
        ALTER TABLE public.loan_list DISABLE ROW LEVEL SECURITY;
        EXECUTE 'REVOKE ALL ON TABLE public.loan_list FROM pawnshop_manager_role';
    END IF;

    IF to_regclass('public.loan_plain') IS NOT NULL THEN
        ALTER TABLE public.loan_plain NO FORCE ROW LEVEL SECURITY;
        ALTER TABLE public.loan_plain DISABLE ROW LEVEL SECURITY;
        EXECUTE 'REVOKE ALL ON TABLE public.loan_plain FROM pawnshop_manager_role';
    END IF;
END;
$$;
