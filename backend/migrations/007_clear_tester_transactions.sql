-- 007_clear_tester_transactions.sql
-- Gives the tester accounts (StuT/SchT/AdT 01-10) a clean slate: removes every transaction they own or handled,
-- plus the related cancellation requests, accountability cases, notifications and history rows.
-- Units held by those transactions go back on the shelf and stock is recalculated; any "flagged" status on the testers is cleared.
-- The accounts themselves are NOT touched. Harmless if there is nothing to remove, and you can run it again to reset between test rounds.
-- Run in phpMyAdmin: click your database first, then the SQL tab.

DROP TABLE IF EXISTS tmp_clear_users;
DROP TABLE IF EXISTS tmp_clear_tx;

CREATE TABLE tmp_clear_users AS
SELECT id FROM users WHERE id_number REGEXP '^(StuT|SchT|AdT)[0-9]{2}$';

CREATE TABLE tmp_clear_tx AS
SELECT id FROM transactions
WHERE user_id IN (SELECT id FROM tmp_clear_users)
   OR processed_by IN (SELECT id FROM tmp_clear_users)
   OR received_by  IN (SELECT id FROM tmp_clear_users);

-- dependants first (foreign keys)
DELETE a FROM audit_logs a
JOIN transactions t ON a.entity = 'Transaction' AND a.entity_id = CONCAT('TXN-', LPAD(t.id, 5, '0'))
WHERE t.id IN (SELECT id FROM tmp_clear_tx);

DELETE FROM notifications
WHERE user_id IN (SELECT id FROM tmp_clear_users)
   OR transaction_id IN (SELECT id FROM tmp_clear_tx);

DELETE FROM cancellation_requests
WHERE user_id IN (SELECT id FROM tmp_clear_users)
   OR transaction_id IN (SELECT id FROM tmp_clear_tx);

DELETE FROM accountability_cases
WHERE user_id IN (SELECT id FROM tmp_clear_users)
   OR transaction_id IN (SELECT id FROM tmp_clear_tx);

-- put the units back on the shelf, then delete the transactions
UPDATE item_units u
JOIN transactions t ON t.unit_id = u.id AND t.status IN ('pending','active')
SET u.status = 'available'
WHERE t.id IN (SELECT id FROM tmp_clear_tx);

DELETE FROM transactions WHERE id IN (SELECT id FROM tmp_clear_tx);

UPDATE users SET is_flagged = 0 WHERE id IN (SELECT id FROM tmp_clear_users);

-- stock = units on the shelf
UPDATE inventories i
SET i.stock = (SELECT COUNT(*) FROM item_units u WHERE u.inventory_id = i.id AND u.status = 'available'),
    i.is_available = (i.availability_status = 'Available'
                      AND (SELECT COUNT(*) FROM item_units u WHERE u.inventory_id = i.id AND u.status = 'available') > 0);

DROP TABLE tmp_clear_users;
DROP TABLE tmp_clear_tx;

-- check: both counts should be 0
SELECT (SELECT COUNT(*) FROM transactions t JOIN users u ON u.id = t.user_id
        WHERE u.id_number REGEXP '^(StuT|SchT|AdT)[0-9]{2}$') AS tester_transactions_left,
       (SELECT COUNT(*) FROM item_units WHERE status = 'borrowed') AS units_still_borrowed;