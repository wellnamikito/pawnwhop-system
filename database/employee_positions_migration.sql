-- Employee and position module migration
-- Safe to run against a database created by an earlier Pawnhop version.
-- It only adds the column missing from the original JPA model and indexes
-- the foreign keys used by the administrative registry.

CREATE TABLE IF NOT EXISTS position (
    position_id SERIAL PRIMARY KEY,
    type_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS employee (
    employee_id SERIAL PRIMARY KEY,
    pawnshop_id INT NOT NULL REFERENCES pawnshop,
    last_name fio_domain NOT NULL,
    first_name fio_domain NOT NULL,
    middle_name fio_domain,
    address VARCHAR(100) NOT NULL,
    position_id INT NOT NULL REFERENCES position,
    phone phone_domain,
    hire_date DATE NOT NULL DEFAULT CURRENT_DATE
);

ALTER TABLE employee
    ADD COLUMN IF NOT EXISTS hire_date DATE;

CREATE INDEX IF NOT EXISTS idx_employee_pawnshop_id
    ON employee (pawnshop_id);

CREATE INDEX IF NOT EXISTS idx_employee_position_id
    ON employee (position_id);
