<?php
// ============================================================
// API: AUTH - Login, Register, Logout, Me
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

switch ($action) {

    // ---- Login ----
    case 'login':
        if ($method !== 'POST') json_error('Method not allowed', 405);

        $body = get_request_body();
        $username = trim($body['username'] ?? '');
        $password = $body['password'] ?? '';

        if (!$username || !$password) {
            json_error('Username dan password wajib diisi');
        }

        $pdo  = getDB();
        $stmt = $pdo->prepare("SELECT * FROM tabel_users WHERE username = ? LIMIT 1");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password'])) {
            json_error('Username atau password salah', 401);
        }

        // Store session
        $sessionData = [
            'id'       => $user['id'],
            'nama'     => $user['nama'],
            'username' => $user['username'],
            'role'     => $user['role'],
            'instansi' => $user['instansi'],
            'no_hp'    => $user['no_hp'],
        ];
        $_SESSION['user'] = $sessionData;

        json_success($sessionData, 'Login berhasil');
        break;

    // ---- Register (peminjam only) ----
    case 'register':
        if ($method !== 'POST') json_error('Method not allowed', 405);

        $body     = get_request_body();
        $nama     = trim($body['nama'] ?? '');
        $username = trim($body['username'] ?? '');
        $password = $body['password'] ?? '';
        $instansi = trim($body['instansi'] ?? '');
        $no_hp    = trim($body['no_hp'] ?? '');

        if (!$nama || !$username || !$password || !$instansi || !$no_hp) {
            json_error('Semua field wajib diisi');
        }
        if (strlen($username) < 3) {
            json_error('Username minimal 3 karakter');
        }
        if (!preg_match('/^[a-zA-Z0-9_]+$/', $username)) {
            json_error('Username hanya boleh berisi huruf, angka, dan underscore');
        }
        if (strlen($password) < 6) {
            json_error('Password minimal 6 karakter');
        }
        if (!preg_match('/^[0-9]+$/', $no_hp)) {
            json_error('Nomor HP hanya boleh berisi angka');
        }
        if (strlen($no_hp) < 10 || strlen($no_hp) > 13) {
            json_error('Nomor HP harus berukuran antara 10 hingga 13 digit');
        }

        $pdo  = getDB();

        // Check duplicate username
        $stmt = $pdo->prepare("SELECT id FROM tabel_users WHERE username = ? LIMIT 1");
        $stmt->execute([$username]);
        if ($stmt->fetch()) {
            json_error('Username sudah digunakan', 409);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare(
            "INSERT INTO tabel_users (nama, username, password, role, instansi, no_hp)
             VALUES (?, ?, ?, 'peminjam', ?, ?)"
        );
        $stmt->execute([$nama, $username, $hash, $instansi, $no_hp]);
        $newId = $pdo->lastInsertId();

        json_success(['id' => $newId, 'nama' => $nama, 'username' => $username, 'role' => 'peminjam'], 'Registrasi berhasil', 201);
        break;

    // ---- Logout ----
    case 'logout':
        session_destroy();
        json_success(null, 'Logout berhasil');
        break;

    // ---- Get current session ----
    case 'me':
        $user = get_session_user();
        if (!$user) {
            json_error('Tidak ada sesi aktif', 401);
        }
        json_success($user, 'OK');
        break;

    default:
        json_error('Action tidak dikenali: ' . $action, 404);
}
