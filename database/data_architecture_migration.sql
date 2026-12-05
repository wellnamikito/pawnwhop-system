-- A safe, read-only status for the city analyst's project screen.
-- It reveals neither loan rows nor physical partition names, only the fact
-- that the laboratory copies were refreshed from the operational registry.
-- Run after partition_lab_refresh_migration.sql.

CREATE OR REPLACE FUNCTION public.get_partition_lab_status()
RETURNS TABLE (
    source_rows BIGINT,
    range_rows BIGINT,
    list_rows BIGINT,
    baseline_rows BIGINT,
    refreshed_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT
        state.source_rows,
        state.range_rows,
        state.list_rows,
        state.baseline_rows,
        state.refreshed_at
    FROM public.app_partition_refresh_state state
    WHERE state.state_id = 1;
$$;

REVOKE ALL ON FUNCTION public.get_partition_lab_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_partition_lab_status() TO city_analyst_role;
