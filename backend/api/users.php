<?php
// ============================================================
// API: USERS - List, Get, Delete
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;
$pdo    = getDB();

switch ($method) {

    // ---- GET: List semua user (admin) atau get by ID ----
    case 'GET':
        require_login();
        $currentUser = get_session_user();

        if ($id) {
            // Get single user
            $stmt = $pdo->prepare(
                "SELECT id, nama, username, role, instansi, no_hp, created_at
                 FROM tabel_users WHERE id = ? LIMIT 1"
            );
            $stmt->execute([$id]);
            $user = $stmt->fetch();
            if (!$user) json_error('User tidak ditemukan', 404);
            json_success($user);
        } else {
            // List all - admin only
            require_role(['admin']);
            $stmt = $pdo->query(
                "SELECT id, nama, username, role, instansi, no_hp, created_at
                 FROM tabel_users ORDER BY created_at DESC"
            );
            json_success($stmt->fetchAll());
        }
        break;

    // ---- DELETE: Hapus user (admin only) ----
    case 'DELETE':
        require_role(['admin']);
        if (!$id) json_error('ID user wajib disertakan');

        $stmt = $pdo->prepare("DELETE FROM tabel_users WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) json_error('User tidak ditemukan', 404);
        json_success(null, 'User berhasil dihapus');
        break;

    default:
        json_error('Method not allowed', 405);
}
