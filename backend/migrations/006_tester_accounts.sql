-- 006_tester_accounts.sql
-- Creates tester accounts 04-10 (StuT04-10, SchT04-10, AdT04-10), same style as the first three sets.
-- Password for all of them: password   (copied from StuT01's hash, so StuT01 must already exist)
-- Safe to re-run: accounts that already exist are skipped. Need fewer? Change the 10 in the last number list below.
-- Run in phpMyAdmin: click your database first, then the SQL tab.

INSERT IGNORE INTO users (id_number, full_name, role, mobile_number, campus, academic_level, program_year, password_hash, is_active)
SELECT CONCAT('StuT', LPAD(n.k, 2, '0')), CONCAT('Student Tester ', n.k), 'student',
       CONCAT('09001000', LPAD(n.k, 3, '0')), 'UC-Main', 'College', 'BSIT 3', h.password_hash, 1
FROM (SELECT 4 AS k UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7
      UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10) n
JOIN (SELECT password_hash FROM users WHERE id_number = 'StuT01') h;

INSERT IGNORE INTO users (id_number, full_name, role, mobile_number, campus, academic_level, program_year, password_hash, is_active)
SELECT CONCAT('SchT', LPAD(n.k, 2, '0')), CONCAT('Working Scholar Tester ', n.k), 'working_scholar',
       CONCAT('09002000', LPAD(n.k, 3, '0')), 'UC-Main', NULL, 'BSIT 3', h.password_hash, 1
FROM (SELECT 4 AS k UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7
      UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10) n
JOIN (SELECT password_hash FROM users WHERE id_number = 'StuT01') h;

INSERT IGNORE INTO users (id_number, full_name, role, mobile_number, campus, academic_level, program_year, password_hash, is_active)
SELECT CONCAT('AdT', LPAD(n.k, 2, '0')), CONCAT('Admin Tester ', n.k), 'admin',
       CONCAT('09003000', LPAD(n.k, 3, '0')), 'UC-Main', NULL, NULL, h.password_hash, 1
FROM (SELECT 4 AS k UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7
      UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10) n
JOIN (SELECT password_hash FROM users WHERE id_number = 'StuT01') h;

-- check: should list 10 student, 10 working scholar and 10 admin testers (30 rows)
SELECT id_number, full_name, role, is_active FROM users
WHERE id_number REGEXP '^(StuT|SchT|AdT)[0-9]{2}$'
ORDER BY role, id_number;