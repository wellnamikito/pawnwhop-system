CREATE OR REPLACE VIEW vw_pawnshop_info WITH (security_invoker = true) AS
SELECT p.name, ot.type_name AS ownership, o.last_name || ' ' || o.first_name AS owner_fio,
       d.district_name, p.address, p.phone
FROM pawnshop p
JOIN ownership_type ot ON ot.ownership_type_id = p.ownership_type_id
JOIN owners o ON o.owner_id = p.owner_id
JOIN district d ON d.district_id = p.district_id;

CREATE OR REPLACE VIEW vw_loan_info WITH (security_invoker = true) AS
SELECT p.name AS pawnshop, c.last_name || ' ' || c.first_name AS client_fio,
       l.amount, l.issue_date, l.return_date, l.is_returned
FROM loan l JOIN pawnshop p ON p.pawnshop_id = l.pawnshop_id
JOIN client c ON c.client_id = l.client_id;

CREATE OR REPLACE VIEW vw_loan_items_info WITH (security_invoker = true) AS
SELECT l.loan_id, c.last_name, t.type_name, li.item_description, li.item_value
FROM loan_item li JOIN loan l ON l.loan_id = li.loan_id
JOIN client c ON c.client_id = l.client_id
JOIN pledge_item_type t ON t.item_type_id = li.item_type_id;

CREATE OR REPLACE VIEW vw_pawnshops_with_loans WITH (security_invoker = true) AS
SELECT p.name, l.loan_id, l.amount, l.issue_date
FROM pawnshop p LEFT JOIN loan l ON l.pawnshop_id = p.pawnshop_id;

CREATE OR REPLACE VIEW vw_clients_with_loans WITH (security_invoker = true) AS
SELECT c.last_name, c.first_name, l.loan_id, l.amount
FROM client c JOIN loan l ON l.client_id = c.client_id;

-- Retained as a backwards-compatible view for the existing REST endpoint.
CREATE OR REPLACE VIEW vw_clients_without_loans WITH (security_invoker = true) AS
SELECT c.client_id, c.last_name, c.first_name
FROM client c
LEFT JOIN loan l ON l.client_id = c.client_id
WHERE l.loan_id IS NULL;

-- A no-condition aggregate: the current month is calculated with CASE,
-- without excluding rows using WHERE.
CREATE OR REPLACE VIEW vw_pawnshop_loan_count WITH (security_invoker = true) AS
SELECT p.pawnshop_id, p.name,
       COUNT(l.loan_id) AS total_loan_count,
       COALESCE(SUM(l.amount), 0) AS total_loan_amount,
       COUNT(CASE WHEN l.issue_date >= CURRENT_DATE - INTERVAL '1 month' THEN l.loan_id END) AS last_month_loan_count,
       COALESCE(SUM(CASE WHEN l.issue_date >= CURRENT_DATE - INTERVAL '1 month' THEN l.amount ELSE 0 END), 0) AS last_month_loan_amount
FROM pawnshop p LEFT JOIN loan l ON l.pawnshop_id = p.pawnshop_id
GROUP BY p.pawnshop_id, p.name;

-- 5: average pledged-item value above the city average.
CREATE OR REPLACE VIEW vw_pawnshop_above_average_loan_count WITH (security_invoker = true) AS
SELECT sub.name, sub.avg_item_value
FROM (
    SELECT p.name, AVG(li.item_value) AS avg_item_value
    FROM pawnshop p JOIN loan l ON l.pawnshop_id = p.pawnshop_id
    JOIN loan_item li ON li.loan_id = l.loan_id
    GROUP BY p.name
) AS sub
WHERE sub.avg_item_value > (SELECT AVG(item_value) FROM loan_item)
ORDER BY sub.avg_item_value DESC;

-- 7: 'total' and 'including returned/not returned' with count and amount.
CREATE OR REPLACE VIEW vw_pawnshop_loan_statistics WITH (security_invoker = true) AS
SELECT p.pawnshop_id, p.name,
       COUNT(l.loan_id) AS total_loans,
       COALESCE(SUM(l.amount), 0) AS total_amount,
       COUNT(l.loan_id) FILTER (WHERE l.is_returned = TRUE) AS returned_count,
       COALESCE(SUM(l.amount) FILTER (WHERE l.is_returned = TRUE), 0) AS returned_amount,
       COUNT(l.loan_id) FILTER (WHERE l.is_returned = FALSE) AS not_returned_count,
       COALESCE(SUM(l.amount) FILTER (WHERE l.is_returned = FALSE), 0) AS not_returned_amount
FROM pawnshop p LEFT JOIN loan l ON l.pawnshop_id = p.pawnshop_id
GROUP BY p.pawnshop_id, p.name;

CREATE OR REPLACE VIEW vw_loan_status WITH (security_invoker = true) AS
SELECT l.loan_id, c.last_name, l.amount, l.return_date,
       CASE WHEN l.is_returned THEN 'возвращена'
            WHEN l.return_date < CURRENT_DATE THEN 'просрочена'
            ELSE 'в процессе' END AS loan_status
FROM loan l JOIN client c ON c.client_id = l.client_id;

CREATE OR REPLACE VIEW vw_pawnshop_total_share WITH (security_invoker = true) AS
SELECT p.pawnshop_id, p.name,
       COALESCE(SUM(l.amount), 0) AS pawnshop_total,
       COALESCE(ROUND(COALESCE(SUM(l.amount), 0) / NULLIF((SELECT SUM(amount) FROM loan), 0) * 100, 2), 0) AS percent_of_total
FROM pawnshop p LEFT JOIN loan l ON l.pawnshop_id = p.pawnshop_id
GROUP BY p.pawnshop_id, p.name;
