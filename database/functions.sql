-- Parameterized reports. Every function is based on an approved laboratory
-- query; permissions are granted in roles.sql, not by SECURITY DEFINER.

CREATE OR REPLACE FUNCTION get_loans_by_pawnshop(p_pawnshop_id INT)
RETURNS TABLE (loan_id INT, last_name fio_domain, amount amount_domain, issue_date DATE)
LANGUAGE SQL AS $$
    SELECT l.loan_id, c.last_name, l.amount, l.issue_date
    FROM loan l JOIN client c ON c.client_id = l.client_id
    WHERE l.pawnshop_id = p_pawnshop_id;
$$;

-- 1.2: unreturned loans with pledged items of the selected type.
CREATE OR REPLACE FUNCTION get_items_by_type(p_item_type_id INT)
RETURNS TABLE (loan_id INT, item_description TEXT, item_value amount_domain, type_name VARCHAR(100))
LANGUAGE SQL AS $$
    SELECT li.loan_id, li.item_description, li.item_value, t.type_name
    FROM loan_item li
    INNER JOIN pledge_item_type t ON t.item_type_id = li.item_type_id
    INNER JOIN loan l ON l.loan_id = li.loan_id
    WHERE t.item_type_id = p_item_type_id AND l.is_returned = FALSE;
$$;

CREATE OR REPLACE FUNCTION get_loans_by_period(p_date_from DATE, p_date_to DATE)
RETURNS TABLE (loan_id INT, last_name fio_domain, amount amount_domain, issue_date DATE)
LANGUAGE SQL AS $$
    SELECT l.loan_id, c.last_name, l.amount, l.issue_date
    FROM loan l JOIN client c ON c.client_id = l.client_id
    WHERE l.issue_date BETWEEN p_date_from AND p_date_to;
$$;

CREATE OR REPLACE FUNCTION get_overdue_loans(p_check_date DATE)
RETURNS TABLE (loan_id INT, last_name fio_domain, phone phone_domain, return_date DATE)
LANGUAGE SQL AS $$
    SELECT l.loan_id, c.last_name, c.phone, l.return_date
    FROM loan l JOIN client c ON c.client_id = l.client_id
    WHERE l.return_date < p_check_date AND l.is_returned = FALSE;
$$;

-- 2.1: number and value of open loans for the selected pawnshop.
CREATE OR REPLACE FUNCTION get_pawnshop_statistics(p_pawnshop_id INT)
RETURNS TABLE (pawnshop_name VARCHAR(100), loan_count BIGINT, total_amount NUMERIC)
LANGUAGE SQL AS $$
    SELECT p.name, COUNT(l.loan_id), COALESCE(SUM(l.amount), 0)
    FROM pawnshop p JOIN loan l ON l.pawnshop_id = p.pawnshop_id
    WHERE p.pawnshop_id = p_pawnshop_id AND l.is_returned = FALSE
    GROUP BY p.name;
$$;

-- 2.2: number and average loan amount for item types matching a mask.
CREATE OR REPLACE FUNCTION get_pawnshops_by_pledge_type_mask(p_item_type_mask VARCHAR(100))
RETURNS TABLE (name VARCHAR(100), loan_count BIGINT, avg_amount NUMERIC)
LANGUAGE SQL AS $$
    SELECT p.name, COUNT(l.loan_id), AVG(l.amount)
    FROM pawnshop p JOIN loan l ON l.pawnshop_id = p.pawnshop_id
    WHERE l.loan_id IN (
        SELECT li.loan_id
        FROM loan_item li JOIN pledge_item_type t ON t.item_type_id = li.item_type_id
        WHERE t.type_name ILIKE p_item_type_mask
    )
    GROUP BY p.name;
$$;

-- 2.3: complete and unreturned history of a client. The index is in schema.sql.
CREATE OR REPLACE FUNCTION get_client_statistics_by_id(p_client_id INT)
RETURNS TABLE (client_id INT, last_name fio_domain, loan_count BIGINT, total_amount NUMERIC,
               unreturned_loan_count BIGINT, unreturned_loan_amount NUMERIC)
LANGUAGE SQL AS $$
    SELECT c.client_id, c.last_name, COUNT(l.loan_id), COALESCE(SUM(l.amount), 0),
           COUNT(l.loan_id) FILTER (WHERE l.is_returned = FALSE),
           COALESCE(SUM(l.amount) FILTER (WHERE l.is_returned = FALSE), 0)
    FROM client c JOIN loan l ON l.client_id = c.client_id
    WHERE c.client_id = p_client_id
    GROUP BY c.client_id, c.last_name;
$$;

-- 2.4: open loans due in the requested interval.
CREATE OR REPLACE FUNCTION get_open_loans_due_in_period(p_pawnshop_id INT, p_date_from DATE, p_date_to DATE)
RETURNS TABLE (pawnshop_name VARCHAR(100), loan_count BIGINT, total_amount NUMERIC)
LANGUAGE SQL AS $$
    SELECT p.name, COUNT(l.loan_id), COALESCE(SUM(l.amount), 0)
    FROM pawnshop p JOIN loan l ON l.pawnshop_id = p.pawnshop_id
    WHERE l.pawnshop_id = p_pawnshop_id AND l.is_returned = FALSE
      AND l.return_date BETWEEN p_date_from AND p_date_to
    GROUP BY p.name;
$$;

CREATE OR REPLACE FUNCTION get_district_pledge_value(p_district_id INT, p_min_total_value amount_domain)
RETURNS TABLE (pawnshop_name VARCHAR(100), district_name VARCHAR(100), total_pledge_value NUMERIC)
LANGUAGE SQL AS $$
    SELECT p.name, d.district_name, SUM(li.item_value)
    FROM pawnshop p
    JOIN district d ON d.district_id = p.district_id
    JOIN loan l ON l.pawnshop_id = p.pawnshop_id
    JOIN loan_item li ON li.loan_id = l.loan_id
    WHERE d.district_id = p_district_id
    GROUP BY p.name, d.district_name
    HAVING SUM(li.item_value) > p_min_total_value;
$$;

-- 3: clients with more than one loan in a selected period.
CREATE OR REPLACE FUNCTION get_clients_multiple_loans_by_period(p_date_from DATE, p_date_to DATE)
RETURNS TABLE (client_id INT, last_name fio_domain, first_name fio_domain, loan_count BIGINT)
LANGUAGE SQL AS $$
    SELECT c.client_id, c.last_name, c.first_name, COUNT(l.loan_id)
    FROM client c JOIN loan l ON l.client_id = c.client_id
    WHERE l.issue_date BETWEEN p_date_from AND p_date_to
    GROUP BY c.client_id, c.last_name, c.first_name
    HAVING COUNT(l.loan_id) > 1;
$$;

-- 6.1: clients with a selected pledge type within a period.
CREATE OR REPLACE FUNCTION get_clients_by_item_type(p_item_type_id INT, p_date_from DATE, p_date_to DATE)
RETURNS TABLE (client_id INT, last_name fio_domain, first_name fio_domain, phone phone_domain)
LANGUAGE SQL AS $$
    SELECT c.client_id, c.last_name, c.first_name, c.phone
    FROM client c
    WHERE c.client_id IN (
        SELECT DISTINCT l.client_id
        FROM loan l JOIN loan_item li ON li.loan_id = l.loan_id
        WHERE li.item_type_id = p_item_type_id
          AND l.issue_date BETWEEN p_date_from AND p_date_to
    );
$$;

-- 6.2: pawnshops that did not issue a loan during a selected period.
CREATE OR REPLACE FUNCTION get_inactive_pawnshops(p_date_from DATE, p_date_to DATE)
RETURNS TABLE (pawnshop_id INT, name VARCHAR(100), address VARCHAR(100), phone VARCHAR(100))
LANGUAGE SQL AS $$
    SELECT p.pawnshop_id, p.name, p.address, p.phone
    FROM pawnshop p
    WHERE p.pawnshop_id NOT IN (
        SELECT l.pawnshop_id FROM loan l
        WHERE l.issue_date BETWEEN p_date_from AND p_date_to
    )
    ORDER BY p.name;
$$;

-- 8: a UNION selects loans requiring attention; CASE gives one clear reason.
CREATE OR REPLACE FUNCTION get_large_or_overdue_loans(p_large_amount_threshold amount_domain)
RETURNS TABLE (loan_id INT, last_name fio_domain, phone phone_domain, amount amount_domain, return_date DATE, reason TEXT)
LANGUAGE SQL AS $$
    SELECT l.loan_id, c.last_name, c.phone, l.amount, l.return_date,
           CASE WHEN l.is_returned = FALSE AND l.return_date < CURRENT_DATE THEN 'Просроченная ссуда'
                WHEN l.amount > p_large_amount_threshold THEN 'Крупная сумма ссуды' END
    FROM loan l JOIN client c ON c.client_id = l.client_id
    WHERE l.loan_id IN (
        SELECT loan_id FROM loan WHERE is_returned = FALSE AND return_date < CURRENT_DATE
        UNION
        SELECT loan_id FROM loan WHERE amount > p_large_amount_threshold
    )
    ORDER BY l.loan_id;
$$;
