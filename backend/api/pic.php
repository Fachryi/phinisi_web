<?php
// ============================================================
// API: PIC - CRUD PIC by Admin
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;
$pdo    = getDB();

switch ($method) {
    case 'GET':
        // Anyone logged in can get PIC list (Admin manages it, Kabid views it)
        require_login();
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM tabel_pic WHERE id = ?");
            $stmt->execute([$id]);
            $pic = $stmt->fetch();
            if (!$pic) json_error('PIC tidak ditemukan', 404);
            json_success($pic);
        } else {
            $stmt = $pdo->query("SELECT * FROM tabel_pic ORDER BY nama_pic ASC");
            json_success($stmt->fetchAll());
        }
        break;

    case 'POST':
        require_role(['admin']);
        $body = get_request_body();
        $nama = trim($body['nama_pic'] ?? '');

        if (!$nama) json_error('Nama PIC wajib diisi');

        if ($id) {
            // Edit
            $stmt = $pdo->prepare("UPDATE tabel_pic SET nama_pic = ? WHERE id = ?");
            $stmt->execute([$nama, $id]);
            json_success(['id' => $id, 'nama_pic' => $nama], 'PIC berhasil diperbarui');
        } else {
            // Create
            $stmt = $pdo->prepare("INSERT INTO tabel_pic (nama_pic) VALUES (?)");
            $stmt->execute([$nama]);
            json_success(['id' => $pdo->lastInsertId(), 'nama_pic' => $nama], 'PIC berhasil ditambahkan', 201);
        }
        break;

    case 'DELETE':
        require_role(['admin']);
        if (!$id) json_error('ID wajib diisi');
        $stmt = $pdo->prepare("DELETE FROM tabel_pic WHERE id = ?");
        $stmt->execute([$id]);
        json_success(['id' => $id], 'PIC berhasil dihapus');
        break;

    default:
        json_error('Method not allowed', 405);
}
