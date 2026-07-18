<?php
// ============================================================
// API: DISPOSISI - Verifikasi, Disposisi, Validasi
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$method        = $_SERVER['REQUEST_METHOD'];
$pdo           = getDB();
$idPermohonan  = isset($_GET['id_permohonan']) ? (int)$_GET['id_permohonan'] : null;
$filterRole    = $_GET['role'] ?? '';

switch ($method) {

    case 'GET':
        if ($idPermohonan) {
            $stmt = $pdo->prepare(
                "SELECT * FROM tabel_disposisi WHERE id_permohonan = ? ORDER BY tanggal ASC"
            );
            $stmt->execute([$idPermohonan]);
            json_success($stmt->fetchAll());
        }

        // List all, optional role filter
        require_login();
        $where  = [];
        $params = [];
        if ($filterRole) {
            $where[]  = 'role_pemberi = ?';
            $params[] = $filterRole;
        }
        $whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $stmt = $pdo->prepare(
            "SELECT d.*, p.tujuan_kegiatan, p.tanggal_mulai, p.tanggal_selesai, u.nama as pemohon_nama
             FROM tabel_disposisi d
             JOIN tabel_permohonan p ON d.id_permohonan = p.id
             JOIN tabel_users u ON p.id_user = u.id
             $whereClause
             ORDER BY d.tanggal DESC"
        );
        $stmt->execute($params);
        json_success($stmt->fetchAll());
        break;

    case 'POST':
        $user = require_role(['admin', 'walikota', 'pimpinan', 'kabid']);
        $body = get_request_body();

        $idPmh      = (int)($body['id_permohonan'] ?? 0);
        $keputusan  = $body['keputusan'] ?? '';
        $catatan    = trim($body['catatan'] ?? '');
        $newStatus  = $body['new_status'] ?? null;

        if (!$idPmh || !$keputusan) {
            json_error('id_permohonan dan keputusan wajib diisi');
        }

        // Validate permohonan exists
        $stmt = $pdo->prepare("SELECT * FROM tabel_permohonan WHERE id = ? LIMIT 1");
        $stmt->execute([$idPmh]);
        $pmh = $stmt->fetch();
        if (!$pmh) json_error('Permohonan tidak ditemukan', 404);

        // Insert disposisi
        $stmt = $pdo->prepare(
            "INSERT INTO tabel_disposisi (id_permohonan, role_pemberi, keputusan, catatan, tanggal)
             VALUES (?, ?, ?, ?, CURDATE())"
        );
        $stmt->execute([$idPmh, $user['role'], $keputusan, $catatan]);
        $disposisiId = $pdo->lastInsertId();

        // Update permohonan status if new_status given
        if ($newStatus) {
            $pic = $body['pic'] ?? null;
            if ($user['role'] === 'kabid' && $newStatus === 'disetujui' && $pic) {
                $stmt = $pdo->prepare(
                    "UPDATE tabel_permohonan SET status = ?, catatan = ?, pic = ?, updated_at = NOW() WHERE id = ?"
                );
                $stmt->execute([$newStatus, $catatan, $pic, $idPmh]);
            } else {
                $stmt = $pdo->prepare(
                    "UPDATE tabel_permohonan SET status = ?, catatan = ?, updated_at = NOW() WHERE id = ?"
                );
                $stmt->execute([$newStatus, $catatan, $idPmh]);
            }
        }

        // Notify pemohon
        $notifPesan = '';
        switch ($user['role']) {
            case 'admin':
                $notifPesan = 'Permohonan Anda telah diverifikasi Admin dan diteruskan ke Wali Kota';
                break;
            case 'walikota':
                $notifPesan = $keputusan === 'disetujui'
                    ? 'Permohonan Anda disetujui Wali Kota, menunggu proses di Pimpinan Dinas'
                    : "Permohonan Anda ditolak oleh Wali Kota: $catatan";
                break;
            case 'pimpinan':
                $notifPesan = $keputusan === 'diteruskan'
                    ? 'Permohonan Anda diteruskan oleh Pimpinan Dinas, menunggu validasi teknis Kabid'
                    : "Permohonan Anda ditolak oleh Pimpinan Dinas: $catatan";
                break;
            case 'kabid':
                $notifPesan = $keputusan === 'divalidasi'
                    ? 'Permohonan Anda telah disetujui! Jadwal kapal telah dikunci.'
                    : "Permohonan Anda ditolak secara teknis: $catatan";
                break;
            default:
                $notifPesan = "Permohonan Anda telah diupdate oleh {$user['role']}";
        }
        $notifTipe = 'info';
        switch ($user['role']) {
            case 'admin':
                $notifTipe = 'info';
                break;
            case 'walikota':
                $notifTipe = $keputusan === 'disetujui' ? 'disetujui' : 'ditolak';
                break;
            case 'pimpinan':
                $notifTipe = $keputusan === 'diteruskan' ? 'disetujui' : 'ditolak';
                break;
            case 'kabid':
                $notifTipe = $keputusan === 'divalidasi' ? 'disetujui' : 'ditolak';
                break;
        }

        $ins = $pdo->prepare(
            "INSERT INTO tabel_notifikasi (id_user, pesan, tipe, dibaca, tanggal)
             VALUES (?, ?, ?, 0, CURDATE())"
        );
        $ins->execute([$pmh['id_user'], $notifPesan, $notifTipe]);

        // Additional role-based notifications
        if ($user['role'] === 'admin' && $keputusan === 'diteruskan') {
            // Notify walikota
            _notifyByRole($pdo, 'walikota',
                "Permohonan dari pemohon menunggu disposisi Anda",
                'permohonan_baru'
            );
        } elseif ($user['role'] === 'walikota' && $keputusan === 'disetujui') {
            // Notify pimpinan
            _notifyByRole($pdo, 'pimpinan',
                "Permohonan disetujui Wali Kota, menunggu proses dinas Anda",
                'validasi'
            );
        } elseif ($user['role'] === 'pimpinan' && $keputusan === 'diteruskan') {
            // Notify kabid
            _notifyByRole($pdo, 'kabid',
                "Permohonan diteruskan Pimpinan Dinas, menunggu validasi teknis",
                'validasi'
            );
        } elseif ($user['role'] === 'kabid' && $keputusan === 'divalidasi') {
            // Notify pengelola
            _notifyByRole($pdo, 'pengelola',
                "Jadwal baru: {$pmh['tanggal_mulai']} s/d {$pmh['tanggal_selesai']}",
                'jadwal'
            );
        }

        json_success(['id' => $disposisiId], 'Disposisi berhasil disimpan', 201);
        break;

    default:
        json_error('Method not allowed', 405);
}

function _notifyByRole(PDO $pdo, string $role, string $pesan, string $tipe): void {
    $stmt = $pdo->prepare("SELECT id FROM tabel_users WHERE role = ?");
    $stmt->execute([$role]);
    $users = $stmt->fetchAll();
    $ins   = $pdo->prepare(
        "INSERT INTO tabel_notifikasi (id_user, pesan, tipe, dibaca, tanggal) VALUES (?, ?, ?, 0, CURDATE())"
    );
    foreach ($users as $u) {
        $ins->execute([$u['id'], $pesan, $tipe]);
    }
}
