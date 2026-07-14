<?php
// ============================================================
// API: NOTIFIKASI - In-App Notifications
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$pdo    = getDB();
$user   = require_login();
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;
$all    = isset($_GET['all']);
$count  = isset($_GET['count']);
$userId = $user['id'];

switch ($method) {

    case 'GET':
        if ($count) {
            // Get unread count only
            $stmt = $pdo->prepare(
                "SELECT COUNT(*) as cnt FROM tabel_notifikasi WHERE id_user = ? AND dibaca = 0"
            );
            $stmt->execute([$userId]);
            json_success(['count' => (int)$stmt->fetch()['cnt']]);
        }

        // Get all notifications for user
        $stmt = $pdo->prepare(
            "SELECT * FROM tabel_notifikasi WHERE id_user = ? ORDER BY tanggal DESC, id DESC LIMIT 50"
        );
        $stmt->execute([$userId]);
        json_success($stmt->fetchAll());
        break;

    case 'PUT':
        if ($all) {
            // Mark all as read
            $stmt = $pdo->prepare(
                "UPDATE tabel_notifikasi SET dibaca = 1 WHERE id_user = ?"
            );
            $stmt->execute([$userId]);
            json_success(null, 'Semua notifikasi ditandai sudah dibaca');
        }

        if (!$id) json_error('ID notifikasi wajib disertakan');

        $stmt = $pdo->prepare(
            "UPDATE tabel_notifikasi SET dibaca = 1 WHERE id = ? AND id_user = ?"
        );
        $stmt->execute([$id, $userId]);
        if ($stmt->rowCount() === 0) json_error('Notifikasi tidak ditemukan', 404);
        json_success(null, 'Notifikasi ditandai sudah dibaca');
        break;

    case 'POST':
        // Add notification (internal use, admin only)
        require_role(['admin']);
        $body      = get_request_body();
        $targetId  = (int)($body['id_user'] ?? 0);
        $pesan     = trim($body['pesan'] ?? '');
        $tipe      = $body['tipe'] ?? 'info';

        if (!$targetId || !$pesan) json_error('id_user dan pesan wajib diisi');

        $stmt = $pdo->prepare(
            "INSERT INTO tabel_notifikasi (id_user, pesan, tipe, dibaca, tanggal) VALUES (?, ?, ?, 0, CURDATE())"
        );
        $stmt->execute([$targetId, $pesan, $tipe]);
        json_success(['id' => $pdo->lastInsertId()], 'Notifikasi berhasil dikirim', 201);
        break;

    default:
        json_error('Method not allowed', 405);
}
