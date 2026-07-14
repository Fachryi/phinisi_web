<?php
// ============================================================
// API: JADWAL - Kelola Jadwal Kapal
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

    case 'GET':
        require_login();

        if ($id) {
            $stmt = $pdo->prepare(
                "SELECT j.*, p.tujuan_kegiatan, p.id_user, u.nama as pemohon_nama, u.instansi
                 FROM tabel_jadwal j
                 JOIN tabel_permohonan p ON j.id_permohonan = p.id
                 JOIN tabel_users u ON p.id_user = u.id
                 WHERE j.id = ? LIMIT 1"
            );
            $stmt->execute([$id]);
            $jadwal = $stmt->fetch();
            if (!$jadwal) json_error('Jadwal tidak ditemukan', 404);
            json_success($jadwal);
        }

        // List all jadwal with permohonan info
        $stmt = $pdo->query(
            "SELECT j.*, p.tujuan_kegiatan, p.id_user, u.nama as pemohon_nama, u.instansi
             FROM tabel_jadwal j
             JOIN tabel_permohonan p ON j.id_permohonan = p.id
             JOIN tabel_users u ON p.id_user = u.id
             ORDER BY j.tanggal_mulai ASC"
        );
        json_success($stmt->fetchAll());
        break;

    case 'POST':
        require_role(['kabid', 'admin']);
        $body = get_request_body();

        $idPmh        = (int)($body['id_permohonan'] ?? 0);
        $tanggalMulai = $body['tanggal_mulai'] ?? '';
        $tanggalAkhir = $body['tanggal_selesai'] ?? '';
        $status       = $body['status'] ?? 'terjadwal';

        if (!$idPmh || !$tanggalMulai || !$tanggalAkhir) {
            json_error('id_permohonan, tanggal_mulai, dan tanggal_selesai wajib diisi');
        }

        // Check permohonan exists
        $stmt = $pdo->prepare("SELECT id FROM tabel_permohonan WHERE id = ? LIMIT 1");
        $stmt->execute([$idPmh]);
        if (!$stmt->fetch()) json_error('Permohonan tidak ditemukan', 404);

        $stmt = $pdo->prepare(
            "INSERT INTO tabel_jadwal (id_permohonan, tanggal_mulai, tanggal_selesai, status)
             VALUES (?, ?, ?, ?)"
        );
        $stmt->execute([$idPmh, $tanggalMulai, $tanggalAkhir, $status]);
        $newId = $pdo->lastInsertId();

        json_success(['id' => $newId], 'Jadwal berhasil ditambahkan', 201);
        break;

    case 'PUT':
        require_role(['pengelola', 'admin', 'kabid']);
        if (!$id) json_error('ID jadwal wajib disertakan');

        $body   = get_request_body();
        $status = $body['status'] ?? '';
        if (!$status) json_error('Status wajib diisi');

        $allowed = ['terjadwal', 'berlangsung', 'selesai', 'dibatalkan'];
        if (!in_array($status, $allowed)) {
            json_error('Status tidak valid. Pilih: ' . implode(', ', $allowed));
        }

        $stmt = $pdo->prepare(
            "UPDATE tabel_jadwal SET status = ?, updated_at = NOW() WHERE id = ?"
        );
        $stmt->execute([$status, $id]);

        if ($stmt->rowCount() === 0) json_error('Jadwal tidak ditemukan', 404);
        json_success(['id' => $id, 'status' => $status], 'Status jadwal berhasil diupdate');
        break;

    default:
        json_error('Method not allowed', 405);
}
