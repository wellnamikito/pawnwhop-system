-- 1. Индекс на само поле, в котором хранится JSON-документ (GIN по всему документу)
CREATE INDEX idx_loan_doc_gin ON loan_document USING GIN (doc jsonb_path_ops);

-- 2. Индекс по выражению для конкретного ключа: сумма ссуды
CREATE INDEX idx_loan_doc_amount ON loan_document (((doc ->> 'amount')::numeric));

-- 3. Индекс по выражению для конкретного ключа: статус возврата
CREATE INDEX idx_loan_doc_is_returned ON loan_document (((doc ->> 'is_returned')::boolean));

-- 4. Индекс по вложенному ключу: район расположения ломбарда
CREATE INDEX idx_loan_doc_district ON loan_document ((doc -> 'pawnshop' -> 'district' ->> 'name'));

-- 5. Индекс по вложенному ключу: социальный статус клиента
CREATE INDEX idx_loan_doc_social_status ON loan_document ((doc -> 'client' ->> 'social_status'));

-- 6. Индекс по выражению: дата возврата ссуды
CREATE INDEX idx_loan_doc_return_date ON loan_document (((doc ->> 'return_date')::date));

-- 7. Индекс по выражению: размер пени (нужен для jsonpath-запроса №2 из разд. 4.2)
CREATE INDEX idx_loan_doc_penalty ON loan_document (((doc ->> 'penalty_percent')::numeric));

-- 8. Индекс по вложенному ключу: тип владельца ломбарда
CREATE INDEX idx_loan_doc_owner_type ON loan_document ((doc -> 'pawnshop' -> 'owner' ->> 'owner_type'));

DROP INDEX idx_loan_doc_gin;
DROP INDEX idx_loan_doc_amount;
DROP INDEX idx_loan_doc_is_returned;
DROP INDEX idx_loan_doc_district;
DROP INDEX idx_loan_doc_social_status;
DROP INDEX idx_loan_doc_return_date;
DROP INDEX idx_loan_doc_owner_type;