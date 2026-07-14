<?php
// ============================================================
// API: PERMOHONAN - CRUD, Filter, Date Check
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;
$pdo    = getDB();

// ---- Public: cek ketersediaan tanggal ----
if ($method === 'GET' && isset($_GET['check'])) {
    $mulai   = $_GET['mulai'] ?? '';
    $selesai = $_GET['selesai'] ?? '';
    $kapal   = $_GET['kapal'] ?? '';
    if (!$mulai || !$selesai) json_error('Tanggal mulai dan selesai wajib diisi');

    $activeStatuses = ['verifikasi_admin', 'disposisi_walikota', 'proses_dinas', 'validasi_kabid', 'disetujui'];
    $placeholders   = implode(',', array_fill(0, count($activeStatuses), '?'));

    $params = [...$activeStatuses, $selesai, $mulai];
    $kapalFilter = '';
    if ($kapal) {
        $kapalFilter = ' AND nama_kapal = ?';
        $params[] = $kapal;
    }

    $stmt = $pdo->prepare(
        "SELECT COUNT(*) as cnt FROM tabel_permohonan
         WHERE status IN ($placeholders)
           AND tanggal_mulai <= ? AND tanggal_selesai >= ?"
        . $kapalFilter
    );
    $stmt->execute($params);
    $cnt = $stmt->fetch()['cnt'];
    json_success(['available' => $cnt === '0' || $cnt === 0]);
}

// ---- Public: get all booked dates for calendar ----
if ($method === 'GET' && isset($_GET['booked_dates'])) {
    $relevantStatuses = ['verifikasi_admin', 'disposisi_walikota', 'proses_dinas', 'validasi_kabid', 'disetujui', 'selesai', 'ditolak'];
    $placeholders     = implode(',', array_fill(0, count($relevantStatuses), '?'));
    $stmt = $pdo->prepare(
        "SELECT p.id, p.tanggal_mulai, p.tanggal_selesai, p.status, p.tujuan_kegiatan, p.nama_kapal, u.nama as pemohon_nama
         FROM tabel_permohonan p
         JOIN tabel_users u ON p.id_user = u.id
         WHERE p.status IN ($placeholders)"
    );
    $stmt->execute($relevantStatuses);
    $permohonan = $stmt->fetchAll();

    $bookedDates = [];
    foreach ($permohonan as $p) {
        $start   = new DateTime($p['tanggal_mulai']);
        $end     = new DateTime($p['tanggal_selesai']);
        $current = clone $start;
        while ($current <= $end) {
            $bookedDates[] = [
                'date'          => $current->format('Y-m-d'),
                'status'        => $p['status'],
                'tujuan'        => mb_substr($p['tujuan_kegiatan'], 0, 50),
                'id_permohonan' => $p['id'],
                'kapal'         => $p['nama_kapal'],
                'pemohon'       => $p['pemohon_nama']
            ];
            $current->modify('+1 day');
        }
    }
    json_success($bookedDates);
}

// ---- Protected routes ----
switch ($method) {

    case 'GET':
        if ($id) {
            // Get single permohonan with user info
            $stmt = $pdo->prepare(
                "SELECT p.*, u.nama as pemohon_nama, u.instansi as pemohon_instansi, u.no_hp as pemohon_no_hp
                 FROM tabel_permohonan p
                 JOIN tabel_users u ON p.id_user = u.id
                 WHERE p.id = ? LIMIT 1"
            );
            $stmt->execute([$id]);
            $pmh = $stmt->fetch();
            if (!$pmh) json_error('Permohonan tidak ditemukan', 404);

            // Peminjam can see other's details for transparency
            json_success($pmh);
        }

        // List permohonan
        $user = require_login();
        $status = $_GET['status'] ?? '';
        $userId = $_GET['id_user'] ?? null;

        $params = [];
        $where  = [];

        // Peminjam only sees own
        if ($user['role'] === 'peminjam') {
            $where[]  = 'p.id_user = ?';
            $params[] = $user['id'];
        } elseif ($userId) {
            $where[]  = 'p.id_user = ?';
            $params[] = (int)$userId;
        }

        if ($status) {
            $where[]  = 'p.status = ?';
            $params[] = $status;
        }

        $whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';

        $stmt = $pdo->prepare(
            "SELECT p.*, u.nama as pemohon_nama, u.instansi as pemohon_instansi
             FROM tabel_permohonan p
             JOIN tabel_users u ON p.id_user = u.id
             $whereClause
             ORDER BY p.tanggal_pengajuan DESC"
        );
        $stmt->execute($params);
        json_success($stmt->fetchAll());
        break;

    case 'POST':
        $user = require_role(['peminjam']);
        $body = !empty($_POST) ? $_POST : get_request_body();

        $tanggalMulai   = $body['tanggal_mulai'] ?? '';
        $tanggalSelesai = $body['tanggal_selesai'] ?? '';
        $tujuan         = trim($body['tujuan_kegiatan'] ?? '');
        $kapal          = trim($body['nama_kapal'] ?? '');
        $peserta        = (int)($body['jumlah_peserta'] ?? 0);
        $pic            = trim($body['pic'] ?? '');

        if (!$tanggalMulai || !$tanggalSelesai || !$tujuan) {
            json_error('Tanggal mulai, selesai, dan tujuan wajib diisi');
        }
        if ($tanggalSelesai < $tanggalMulai) {
            json_error('Tanggal selesai harus setelah tanggal mulai');
        }
        if (!$kapal) {
            json_error('Pilihan kapal wajib diisi');
        }
        if ($peserta < 1 || $peserta > 100) {
            json_error('Jumlah peserta minimal 1 dan maksimal 100 orang');
        }

        // Double booking check per kapal
        $activeStatuses = ['verifikasi_admin', 'disposisi_walikota', 'proses_dinas', 'validasi_kabid', 'disetujui'];
        $placeholders   = implode(',', array_fill(0, count($activeStatuses), '?'));

        $params = [...$activeStatuses, $tanggalSelesai, $tanggalMulai, $kapal];
        $excludeIdSql = "";
        if (!empty($body['id'])) {
            $excludeIdSql = " AND id != ?";
            $params[] = $body['id'];
        }

        $stmt = $pdo->prepare(
            "SELECT COUNT(*) as cnt FROM tabel_permohonan
             WHERE status IN ($placeholders)
               AND tanggal_mulai <= ? AND tanggal_selesai >= ?
               AND nama_kapal = ?" . $excludeIdSql
        );
        $stmt->execute($params);
        if ($stmt->fetch()['cnt'] > 0) {
            json_error('Tanggal tersebut sudah dipesan untuk kapal ' . htmlspecialchars($kapal) . '. Silakan pilih kapal lain atau tanggal lain.');
        }

        // Handle file upload
        $fileSurat = null;
        if (!empty($_FILES['file_surat']['name'])) {
            $uploadDir = __DIR__ . '/../../uploads/surat/';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);

            $allowedTypes = ['application/pdf'];
            $fileType     = mime_content_type($_FILES['file_surat']['tmp_name']);
            if (!in_array($fileType, $allowedTypes)) {
                json_error('Format file harus PDF');
            }
            if ($_FILES['file_surat']['size'] > 5 * 1024 * 1024) {
                json_error('Ukuran file maksimal 5MB');
            }
            $ext       = pathinfo($_FILES['file_surat']['name'], PATHINFO_EXTENSION);
            $fileName  = 'surat_' . time() . '_' . uniqid() . '.' . $ext;
            move_uploaded_file($_FILES['file_surat']['tmp_name'], $uploadDir . $fileName);
            $fileSurat = $fileName;
        } else {
            // If sent as JSON with filename string
            $fileSurat = $body['file_surat'] ?? null;
        }

        $idEdit = $body['id'] ?? null;
        if ($idEdit) {
            // Edit existing
            $stmt = $pdo->prepare("SELECT * FROM tabel_permohonan WHERE id = ? AND id_user = ? LIMIT 1");
            $stmt->execute([$idEdit, $user['id']]);
            $existing = $stmt->fetch();
            
            if (!$existing) json_error('Permohonan tidak ditemukan atau Anda tidak berhak mengubahnya', 404);
            if ($existing['status'] !== 'verifikasi_admin') {
                json_error('Hanya permohonan dengan status Menunggu Verifikasi yang dapat diubah', 403);
            }

            if ($fileSurat === null) {
                $fileSurat = $existing['file_surat']; // Keep old if no new file
            }

            $stmt = $pdo->prepare(
                "UPDATE tabel_permohonan SET 
                    tanggal_mulai = ?, tanggal_selesai = ?, tujuan_kegiatan = ?, nama_kapal = ?, 
                    jumlah_peserta = ?, pic = ?, file_surat = ?, updated_at = NOW()
                 WHERE id = ?"
            );
            $stmt->execute([$tanggalMulai, $tanggalSelesai, $tujuan, $kapal, $peserta, $pic, $fileSurat, $idEdit]);

            $stmt = $pdo->prepare(
                "SELECT p.*, u.nama as pemohon_nama FROM tabel_permohonan p
                 JOIN tabel_users u ON p.id_user = u.id WHERE p.id = ?"
            );
            $stmt->execute([$idEdit]);
            json_success($stmt->fetch(), 'Permohonan berhasil diperbarui', 200);

        } else {
            // Create new
            $stmt = $pdo->prepare(
                "INSERT INTO tabel_permohonan
                 (id_user, tanggal_pengajuan, tanggal_mulai, tanggal_selesai, tujuan_kegiatan, nama_kapal, jumlah_peserta, pic, file_surat, status, catatan)
                 VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, 'verifikasi_admin', '')"
            );
            $stmt->execute([$user['id'], $tanggalMulai, $tanggalSelesai, $tujuan, $kapal, $peserta, $pic, $fileSurat]);
            $newId = $pdo->lastInsertId();

            // Notify admins
            _notifyByRole($pdo, 'admin',
                "Permohonan baru dari {$user['nama']} - " . mb_substr($tujuan, 0, 40),
                'permohonan_baru'
            );

            $stmt = $pdo->prepare(
                "SELECT p.*, u.nama as pemohon_nama FROM tabel_permohonan p
                 JOIN tabel_users u ON p.id_user = u.id WHERE p.id = ?"
            );
            $stmt->execute([$newId]);
            json_success($stmt->fetch(), 'Permohonan berhasil diajukan', 201);
        }
        break;

    case 'PUT':
        $user = require_role(['admin', 'walikota', 'kabid', 'pengelola']);
        if (!$id) json_error('ID permohonan wajib disertakan');

        $body = get_request_body();

        // Get existing
        $stmt = $pdo->prepare("SELECT * FROM tabel_permohonan WHERE id = ? LIMIT 1");
        $stmt->execute([$id]);
        $pmh = $stmt->fetch();
        if (!$pmh) json_error('Permohonan tidak ditemukan', 404);

        $status  = $body['status']  ?? $pmh['status'];
        $catatan = $body['catatan'] ?? $pmh['catatan'];

        $stmt = $pdo->prepare(
            "UPDATE tabel_permohonan SET status = ?, catatan = ?, updated_at = NOW() WHERE id = ?"
        );
        $stmt->execute([$status, $catatan, $id]);
        json_success(['id' => $id, 'status' => $status], 'Permohonan berhasil diupdate');
        break;

    default:
        json_error('Method not allowed', 405);
}

// ---- Internal helper: notify by role ----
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
