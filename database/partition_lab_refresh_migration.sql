-- Учебные копии для лабораторной работы по партиционированию.
--
-- Основная таблица public.loan остаётся единственным источником данных
-- приложения. Эта процедура пересоздаёт только производные таблицы
-- loan_range, loan_list и loan_plain, поэтому её не вызывает Frontend и
-- она не участвует в бизнес-операциях пользователей.
--
-- Выполнять от имени владельца БД после database/partitioning.sql:
--   SELECT public.refresh_partition_lab_data();

CREATE TABLE IF NOT EXISTS public.app_partition_refresh_state (
    state_id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (state_id = 1),
    refreshed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    source_rows BIGINT NOT NULL,
    range_rows BIGINT NOT NULL,
    list_rows BIGINT NOT NULL,
    baseline_rows BIGINT NOT NULL
);

CREATE OR REPLACE FUNCTION public.refresh_partition_lab_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF to_regclass('public.loan_range') IS NULL
       OR to_regclass('public.loan_list') IS NULL
       OR to_regclass('public.loan_plain') IS NULL THEN
        RAISE EXCEPTION
            'Сначала выполните database/partitioning.sql: учебные таблицы партиционирования не созданы.';
    END IF;

    -- Rebuild only the independent laboratory copies; public.loan is never
    -- truncated, updated or otherwise changed here.
    TRUNCATE TABLE public.loan_range, public.loan_list, public.loan_plain
        RESTART IDENTITY;

    INSERT INTO public.loan_range (
        loan_id, pawnshop_id, client_id, amount, issue_date, return_date,
        penalty_percent, is_returned
    )
    SELECT
        loan_id, pawnshop_id, client_id, amount, issue_date, return_date,
        penalty_percent, is_returned
    FROM public.loan;

    INSERT INTO public.loan_list (
        loan_id, pawnshop_id, client_id, amount, issue_date, return_date,
        penalty_percent, is_returned, pawnshop_group
    )
    SELECT
        loan_id, pawnshop_id, client_id, amount, issue_date, return_date,
        penalty_percent, is_returned,
        CASE
            WHEN pawnshop_id BETWEEN 1 AND 600 THEN 1
            WHEN pawnshop_id BETWEEN 601 AND 1200 THEN 2
            WHEN pawnshop_id BETWEEN 1201 AND 1800 THEN 3
            WHEN pawnshop_id BETWEEN 1801 AND 1990 THEN 4
            ELSE 99
        END
    FROM public.loan_range_y2023;

    INSERT INTO public.loan_plain (
        loan_id, pawnshop_id, client_id, amount, issue_date, return_date,
        penalty_percent, is_returned
    )
    SELECT
        loan_id, pawnshop_id, client_id, amount, issue_date, return_date,
        penalty_percent, is_returned
    FROM public.loan_range_y2023;

    PERFORM setval(
        pg_get_serial_sequence('public.loan_range', 'loan_id'),
        COALESCE((SELECT MAX(loan_id) FROM public.loan_range), 1),
        EXISTS (SELECT 1 FROM public.loan_range)
    );
    PERFORM setval(
        pg_get_serial_sequence('public.loan_plain', 'loan_id'),
        COALESCE((SELECT MAX(loan_id) FROM public.loan_plain), 1),
        EXISTS (SELECT 1 FROM public.loan_plain)
    );

    ANALYZE public.loan_range;
    ANALYZE public.loan_list;
    ANALYZE public.loan_plain;

    INSERT INTO public.app_partition_refresh_state (
        state_id, refreshed_at, source_rows, range_rows, list_rows, baseline_rows
    )
    VALUES (
        1,
        now(),
        (SELECT COUNT(*) FROM public.loan),
        (SELECT COUNT(*) FROM public.loan_range),
        (SELECT COUNT(*) FROM public.loan_list),
        (SELECT COUNT(*) FROM public.loan_plain)
    )
    ON CONFLICT (state_id) DO UPDATE SET
        refreshed_at = EXCLUDED.refreshed_at,
        source_rows = EXCLUDED.source_rows,
        range_rows = EXCLUDED.range_rows,
        list_rows = EXCLUDED.list_rows,
        baseline_rows = EXCLUDED.baseline_rows;
END;
$$;

-- The helper belongs to the database owner/laboratory workflow, not to any
-- application role. SECURITY DEFINER remains safe because no application
-- role receives EXECUTE permission.
REVOKE ALL ON FUNCTION public.refresh_partition_lab_data() FROM PUBLIC;
REVOKE ALL ON TABLE public.app_partition_refresh_state FROM PUBLIC;

SELECT public.refresh_partition_lab_data();
