<?php
// Tester direct links: logs in the tester account named in the link, no password screen.
//   POST { "tester": "04", "role": "student" }  ->  logs in StuT04   (working_scholar -> SchT04, admin -> AdT04)
// Only works for those tester accounts, and only while  'tester_links' => true  is set in backend/config.php.
// Turn it OFF (remove the line or set false) as soon as testing is over.
require_once __DIR__ . '/../auth.php';
require_method('POST');

$cfgFile = __DIR__ . '/../config.php';
$cfg = is_file($cfgFile) ? include $cfgFile : [];
if (!is_array($cfg) || empty($cfg['tester_links'])) {
    respond(['error' => 'Tester links are disabled'], 403);
}

$prefixes = ['student' => 'StuT', 'working_scholar' => 'SchT', 'admin' => 'AdT'];

$body   = json_body();
$tester = trim((string)($body['tester'] ?? ''));
$role   = (string)($body['role'] ?? '');

if (!preg_match('/^\d{1,2}$/', $tester) || !isset($prefixes[$role])) {
    respond(['error' => 'Invalid tester link'], 400);
}

$idNumber = $prefixes[$role] . str_pad($tester, 2, '0', STR_PAD_LEFT);

$stmt = db()->prepare('SELECT id, id_number, full_name, role, is_active FROM users WHERE id_number = ? AND role = ?');
$stmt->execute([$idNumber, $role]);
$user = $stmt->fetch();

if (!$user) {
    respond(['error' => "Tester account $idNumber does not exist"], 404);
}
if (isset($user['is_active']) && !$user['is_active']) {
    respond(['error' => 'Account is disabled'], 403);
}

session_regenerate_id(true);
$_SESSION['user_id'] = (int)$user['id'];

respond(['success' => true, 'id_number' => $user['id_number'], 'role' => $user['role']]);