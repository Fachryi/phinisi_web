<?php
// ============================================================
// API: LAPORAN - Laporan Kegiatan Peminjaman
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$method       = $_SERVER['REQUEST_METHOD'];
$pdo          = getDB();
$idPermohonan = isset($_GET['id_permohonan']) ? (int)$_GET['id_permohonan'] : null;

switch ($method) {

    case 'GET':
        if ($idPermohonan) {
            $stmt = $pdo->prepare(
                "SELECT l.*, p.id_user, p.tujuan_kegiatan, u.nama as pemohon_nama
                 FROM tabel_laporan l
                 JOIN tabel_permohonan p ON l.id_permohonan = p.id
                 JOIN tabel_users u ON p.id_user = u.id
                 WHERE l.id_permohonan = ? LIMIT 1"
            );
            $stmt->execute([$idPermohonan]);
            $laporan = $stmt->fetch();
            json_success($laporan ?: null);
        }

        // List all - admin or pengelola
        $user = require_role(['admin', 'pengelola']);
        $stmt = $pdo->query(
            "SELECT l.*, p.tujuan_kegiatan, u.nama as pemohon_nama, u.instansi
             FROM tabel_laporan l
             JOIN tabel_permohonan p ON l.id_permohonan = p.id
             JOIN tabel_users u ON p.id_user = u.id
             ORDER BY l.tanggal_laporan DESC"
        );
        json_success($stmt->fetchAll());
        break;

    case 'POST':
        $user = require_role(['pengelola', 'admin']);
        $body = get_request_body();

        $idPmh          = (int)($body['id_permohonan'] ?? 0);
        $laporanKegiatan = trim($body['laporan_kegiatan'] ?? '');

        if (!$idPmh || !$laporanKegiatan) {
            json_error('id_permohonan dan laporan_kegiatan wajib diisi');
        }

        // Check permohonan exists and is in valid state
        $stmt = $pdo->prepare("SELECT * FROM tabel_permohonan WHERE id = ? LIMIT 1");
        $stmt->execute([$idPmh]);
        $pmh = $stmt->fetch();
        if (!$pmh) json_error('Permohonan tidak ditemukan', 404);

        // Check if laporan already exists
        $stmt = $pdo->prepare("SELECT id FROM tabel_laporan WHERE id_permohonan = ? LIMIT 1");
        $stmt->execute([$idPmh]);
        if ($stmt->fetch()) json_error('Laporan untuk permohonan ini sudah ada', 409);

        $stmt = $pdo->prepare(
            "INSERT INTO tabel_laporan (id_permohonan, laporan_kegiatan, tanggal_laporan)
             VALUES (?, ?, CURDATE())"
        );
        $stmt->execute([$idPmh, $laporanKegiatan]);
        $newId = $pdo->lastInsertId();

        // Update permohonan status to 'selesai'
        $pdo->prepare(
            "UPDATE tabel_permohonan SET status = 'selesai', updated_at = NOW() WHERE id = ?"
        )->execute([$idPmh]);

        // Notify pemohon
        $ins = $pdo->prepare(
            "INSERT INTO tabel_notifikasi (id_user, pesan, tipe, dibaca, tanggal) VALUES (?, ?, ?, 0, CURDATE())"
        );
        $ins->execute([
            $pmh['id_user'],
            'Kegiatan peminjaman kapal Anda telah selesai. Laporan telah diinput.',
            'laporan'
        ]);

        json_success(['id' => $newId], 'Laporan berhasil disimpan dan permohonan ditandai selesai', 201);
        break;

    default:
        json_error('Method not allowed', 405);
}
