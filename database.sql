-- ============================================================
-- DATABASE: SISTEM INFORMASI PEMINJAMAN KAPAL PHINISI
-- Dinas Pariwisata Kota Makassar
-- Versi dengan PHP Backend (password_hash + tabel_notifikasi)
-- ============================================================

CREATE DATABASE IF NOT EXISTS db_phinisi_final;
USE db_phinisi_final;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS tabel_notifikasi;
DROP TABLE IF EXISTS tabel_laporan;
DROP TABLE IF EXISTS tabel_jadwal;
DROP TABLE IF EXISTS tabel_disposisi;
DROP TABLE IF EXISTS tabel_permohonan;
DROP TABLE IF EXISTS tabel_users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---- Tabel Users ----
CREATE TABLE IF NOT EXISTS tabel_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('peminjam', 'admin', 'pimpinan', 'walikota', 'kabid', 'pengelola') NOT NULL DEFAULT 'peminjam',
    instansi VARCHAR(200),
    no_hp VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---- Tabel Permohonan ----
CREATE TABLE IF NOT EXISTS tabel_permohonan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_user INT NOT NULL,
    tanggal_pengajuan DATE NOT NULL,
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    tujuan_kegiatan TEXT NOT NULL,
    nama_kapal VARCHAR(50),
    jumlah_peserta INT DEFAULT 0,
    pic VARCHAR(255),
    file_surat VARCHAR(255),
    status ENUM('verifikasi_admin', 'disposisi_walikota', 'proses_dinas', 'validasi_kabid', 'disetujui', 'ditolak', 'selesai') NOT NULL DEFAULT 'verifikasi_admin',
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (id_user) REFERENCES tabel_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---- Tabel Disposisi ----
CREATE TABLE IF NOT EXISTS tabel_disposisi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_permohonan INT NOT NULL,
    role_pemberi ENUM('admin', 'walikota', 'pimpinan', 'kabid') NOT NULL,
    keputusan ENUM('diteruskan', 'disetujui', 'ditolak', 'divalidasi') NOT NULL,
    catatan TEXT,
    tanggal DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_permohonan) REFERENCES tabel_permohonan(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---- Tabel Jadwal ----
CREATE TABLE IF NOT EXISTS tabel_jadwal (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_permohonan INT NOT NULL,
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    status ENUM('terjadwal', 'berlangsung', 'selesai', 'dibatalkan') NOT NULL DEFAULT 'terjadwal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (id_permohonan) REFERENCES tabel_permohonan(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---- Tabel Laporan ----
CREATE TABLE IF NOT EXISTS tabel_laporan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_permohonan INT NOT NULL,
    laporan_kegiatan TEXT NOT NULL,
    tanggal_laporan DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_permohonan) REFERENCES tabel_permohonan(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---- Tabel Notifikasi ----
CREATE TABLE IF NOT EXISTS tabel_notifikasi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_user INT NOT NULL,
    pesan TEXT NOT NULL,
    tipe VARCHAR(50) NOT NULL DEFAULT 'info',
    dibaca TINYINT(1) NOT NULL DEFAULT 0,
    tanggal DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_user) REFERENCES tabel_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- DATA DUMMY
-- Password: 123456 (hashed dengan password_hash PHP)
-- Jalankan script PHP berikut untuk generate hash:
--   echo password_hash('123456', PASSWORD_DEFAULT);
-- ============================================================

-- ---- Users (password: 123456 - akan diupdate oleh generate_hash.php) ----
-- Gunakan INSERT IGNORE agar aman saat re-import (tidak duplikat)
INSERT IGNORE INTO tabel_users (id, nama, username, password, role, instansi, no_hp) VALUES
(1, 'Ahmad Peminjam',           'peminjam',         '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Dinas Pendidikan Kota Makassar',      '081234567890'),
(2, 'Siti Rahayu',              'admin',             '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'admin',    'Dinas Pariwisata Kota Makassar',      '081234567891'),
(3, 'H. Muh. Ramdhan Pomanto',  'walikota',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'walikota', 'Pemerintah Kota Makassar',            '081234567892'),
(4, 'Ir. Budi Santoso',         'kabid',             '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'kabid',    'Dinas Pariwisata Kota Makassar',      '081234567893'),
(5, 'Daeng Mattola',            'pengelola',         '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'pengelola','Unit Pengelola Kapal Phinisi',         '081234567894'),
(6, 'Fatimah Zahra',            'fatimah',           '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Universitas Hasanuddin',               '081234567895'),
(7, 'Andi Pimpinan',            'pimpinan',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'pimpinan', 'Dinas Pariwisata Kota Makassar',      '081234567896'),
(8, 'KEJARI',                   'kejari',            '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejaksaan Negeri',                    '081200000001'),
(9, 'ALUMNI ATHIRAH 1988',      'athirah88',         '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Alumni Athirah',                      '081200000002'),
(10, 'YON ARHANUD 4',           'arhanud4',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'YON ARHANUD 4',                       '081200000003'),
(11, 'KIMIA FARMA',             'kimiafarma',        '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kimia Farma',                         '081200000004'),
(12, 'SMP NEG. 6 MAKASSAR',     'smpn6',             '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'SMP Negeri 6 Makassar',               '081200000005'),
(13, 'KEJAKSAAN NEGERI BARRU',  'kejaribarru',       '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejaksaan Negeri Barru',              '081200000006'),
(14, 'POLDA SUL-SEL',           'poldasulsel',       '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Polda Sul-Sel',                       '081200000007'),
(15, 'FAKULTAS HUKUM UI',       'fh_ui',             '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Universitas Indonesia',               '081200000015'),
(16, 'IPM SELURUH INDONESIA',   'ipm',               '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'IPM',                                 '081200000016'),
(17, 'KEJARI SIDRAP',           'kejari_sidrap',     '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejari Sidrap',                       '081200000017'),
(18, 'KAPOLSEK UJUNG PANDANG',  'kapolsek_ujpandang','$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Polsek Ujung Pandang',               '081200000018'),
(19, 'BATALYON ARMED TAMARUNANG','armed_tamarunang',  '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Batalyon Armed',                      '081200000019'),
(20, 'UNHAS HUKUM',             'unhas_hukum',       '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Universitas Hasanuddin',              '081200000020'),
(21, 'TIM PENGAWASAN KEJAKSAAN AGUNG','kejaksaan_agung','$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejaksaan Agung',                   '081200000021'),
(22, 'KEJARI PALU',             'kejari_palu',       '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejari Palu',                         '081200000022'),
(23, 'AISEC UNHAS',             'aisec_unhas',       '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'AISEC Unhas',                         '081200000023'),
(24, 'VOICE PEOPLE',            'voice_people',      '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Voice People',                        '081200000024'),
(25, 'POLRES PELABUHAN',        'polres_pelabuhan',  '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Polres Pelabuhan',                    '081200000025'),
(26, 'KELUARGA IBU WALIKOTA',   'keluarga_walikota', '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Keluarga Walikota',                   '081200000026'),
(27, 'ALUMNI SMANSA ANGK.90',   'smansa90',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Alumni Smansa',                       '081200000027'),
(28, 'BOSOWA MAKASSAR SCHOOL',  'bosowa_school',     '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Bosowa School',                       '081200000028'),
(29, 'BIRO KESRA PEMPROV SULSEL','biro_kesra',        '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Pemprov Sulsel',                      '081200000029'),
(30, 'PUSKESMAS BALLAPARANG',   'puskesmas_ballaparang','$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Puskesmas Ballaparang',             '081200000030'),
(31, 'ROMBONGAN IBU KAPOLDA',   'kapolda_sulsel',    '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Polda Sulsel',                        '081200000031'),
(32, 'PURNA PRAJA ANGKATAN 08', 'purnapraja08',      '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Purna Praja',                         '081200000032'),
(33, 'SETDA KOTA MAKASSAR',     'setda_makassar',    '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Setda Makassar',                      '081200000033'),
(34, 'SEKRETARIS DINAS KOPERASI','dinas_koperasi',    '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Dinas Koperasi',                      '081200000034'),
(35, 'IKA ALUMNI TARUNA NUSANTARA','taruna_nusantara','$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Taruna Nusantara',                   '081200000035'),
(36, 'SATLANTAS POLRES PELABUHAN','satlantas_pelabuhan','$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Satlantas Polres Pelabuhan',        '081200000036'),
(37, 'AKABRI ANGKATAN 91',      'akabri91',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'AKABRI',                              '081200000037'),
(38, 'IBU KEJARI MAKASSAR',     'ibu_kejari',        '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejari Makassar',                     '081200000038'),
(39, 'XMAXRIDERS',              'xmaxriders',        '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'XMAXRIDERS',                          '081200000039'),
(40, 'PAK WALI & IBU',          'pak_wali',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Pemkot Makassar',                     '081200000040'),
(41, 'KEJATI SULSEL',           'kejati_sulsel',     '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Kejati Sulsel',                       '081200000041'),
(42, 'INTERNATIONAL DENTISTRY', 'intl_dentistry',    '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'Intl Dentistry',                      '081200000042'),
(43, 'PIN PERDOSNI',            'perdosni',          '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'PERDOSNI',                            '081200000043'),
(44, 'KKBP',                    'kkbp',              '$2y$10$7GqgOPz/2VeeN8KscBy3aO.DyGRjtnA.xUWh9aNWiqKG/j.Q3AaMW', 'peminjam', 'KKBP',                                '081200000044');

INSERT IGNORE INTO tabel_permohonan (id, id_user, tanggal_pengajuan, tanggal_mulai, tanggal_selesai, tujuan_kegiatan, nama_kapal, jumlah_peserta, pic, file_surat, status) VALUES
(1, 8,  '2025-12-01', '2026-01-09', '2026-01-09', 'Agenda Kejaksaan Negeri',      'ADAMA',    35, 'SUKMA-NURIDAR-IDHA-HENDRA-WINA-YANTI-UUN', 'surat_01.pdf', 'selesai'),
(2, 9,  '2025-12-02', '2026-01-10', '2026-01-10', 'Reuni Alumni Athirah 1988',    'TUNGGUMA', 40, 'YANTI - NOER ASIZAH',                      'surat_02.pdf', 'selesai'),
(3, 10, '2025-12-05', '2026-01-11', '2026-01-11', 'Agenda Yon Arhanud 4',         'ADAMA',    80, 'DANI',                                     'surat_03.pdf', 'selesai'),
(4, 11, '2025-12-10', '2026-01-12', '2026-01-12', 'Agenda Kimia Farma',           'TUNGGUMA', 40, 'BUNGA-YANTI-AGUS-PKL',                     'surat_04.pdf', 'selesai'),
(5, 12, '2025-12-15', '2026-01-22', '2026-01-22', 'Kunjungan SMP Neg. 6 Makassar','ADAMA',    50, 'HENDRA-BUNGA-YANTI-AGUS',                  'surat_05.pdf', 'selesai'),
(6, 13, '2025-12-20', '2026-01-23', '2026-01-23', 'Agenda Kejaksaan Negeri Barru','ADAMA',    70, 'YANTI-UUN-RATNA-AGUS',                     'surat_06.pdf', 'selesai'),
(7, 14, '2025-12-25', '2026-01-31', '2026-01-31', 'Agenda Polda Sul-Sel',         'ADAMA',    40, 'YANTI-UUN-DHANI',                          'surat_07.pdf', 'selesai'),
(8, 15, '2025-12-10', '2026-02-04', '2026-02-04', 'Kegiatan Peminjaman Kapal', 'ADAMA', 25, 'AMIR-BUNGA-UUN-YANTI', 'surat_08.pdf', 'selesai'),
(9, 16, '2025-12-10', '2026-02-05', '2026-02-05', 'Kegiatan Peminjaman Kapal', 'ADAMA', 50, 'YANTI-AGUS-DHANI', 'surat_09.pdf', 'selesai'),
(10, 17, '2025-12-10', '2026-02-06', '2026-02-06', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 25, 'UUN-YANTI-AGUS-DHANI', 'surat_10.pdf', 'selesai'),
(11, 18, '2025-12-10', '2026-02-07', '2026-02-07', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 15, 'DHANI', 'surat_11.pdf', 'selesai'),
(12, 19, '2025-12-10', '2026-02-08', '2026-02-08', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 60, 'AGUS-DAFFA', 'surat_12.pdf', 'selesai'),
(13, 20, '2025-12-10', '2026-02-09', '2026-02-09', 'Kegiatan Peminjaman Kapal', 'ADAMA', 70, '-', 'surat_13.pdf', 'selesai'),
(14, 21, '2025-12-10', '2026-02-12', '2026-02-12', 'Kegiatan Peminjaman Kapal', 'ADAMA', 40, 'YANTI-AGUS', 'surat_14.pdf', 'selesai'),
(15, 22, '2025-12-10', '2026-02-14', '2026-02-14', 'Kegiatan Peminjaman Kapal', 'ADAMA', 20, 'YANTI-ICHA', 'surat_15.pdf', 'selesai'),
(16, 23, '2025-12-10', '2026-02-15', '2026-02-15', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 17, 'DHANI-DAFFA', 'surat_16.pdf', 'selesai'),
(17, 24, '2025-12-10', '2026-02-28', '2026-02-28', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 50, 'YANTI-WINA', 'surat_17.pdf', 'selesai'),
(18, 12, '2025-12-10', '2026-03-01', '2026-03-01', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 70, 'BUNGA-DHANI', 'surat_18.pdf', 'selesai'),
(19, 25, '2025-12-10', '2026-03-24', '2026-03-24', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 20, 'YANTI', 'surat_19.pdf', 'selesai'),
(20, 26, '2025-12-10', '2026-03-25', '2026-03-25', 'Kegiatan Peminjaman Kapal', 'ADAMA', 80, 'RAMA-UUN-YANTI', 'surat_20.pdf', 'selesai'),
(21, 27, '2025-12-10', '2026-03-27', '2026-03-27', 'Kegiatan Peminjaman Kapal', 'ADAMA', 70, 'BUNGA-YANTI-DHANI', 'surat_21.pdf', 'selesai'),
(22, 28, '2025-12-10', '2026-03-29', '2026-03-29', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 30, 'DAFFA', 'surat_22.pdf', 'selesai'),
(23, 29, '2025-12-10', '2026-03-30', '2026-03-30', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 40, 'AGUS-YANTI', 'surat_23.pdf', 'selesai'),
(24, 30, '2025-12-10', '2026-03-31', '2026-03-31', 'Kegiatan Peminjaman Kapal', 'ADAMA', 40, 'BUNGA-AGUS-YANTI', 'surat_24.pdf', 'selesai'),
(25, 31, '2025-12-10', '2026-04-01', '2026-04-01', 'Kegiatan Peminjaman Kapal', 'ADAMA', 40, 'YANTI', 'surat_25.pdf', 'selesai'),
(26, 32, '2025-12-10', '2026-04-01', '2026-04-01', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 26, 'AGUS', 'surat_26.pdf', 'selesai'),
(27, 33, '2025-12-10', '2026-04-02', '2026-04-02', 'Kegiatan Peminjaman Kapal', 'ADAMA', 40, 'RATNA-WINA', 'surat_27.pdf', 'selesai'),
(28, 34, '2025-12-10', '2026-04-04', '2026-04-04', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 50, 'YANTI', 'surat_28.pdf', 'selesai'),
(29, 35, '2025-12-10', '2026-04-05', '2026-04-05', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 55, 'YANTI-AGUS-DHANI', 'surat_29.pdf', 'selesai'),
(30, 36, '2025-12-10', '2026-04-07', '2026-04-07', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 45, 'BUNGA-YANTI', 'surat_30.pdf', 'selesai'),
(31, 37, '2025-12-10', '2026-04-08', '2026-04-08', 'Kegiatan Peminjaman Kapal', 'ADAMA', 40, 'RAMA-HENDRA-AGUS', 'surat_31.pdf', 'selesai'),
(32, 38, '2025-12-10', '2026-04-10', '2026-04-10', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 30, 'AGUS-YANTI', 'surat_32.pdf', 'selesai'),
(33, 39, '2025-12-10', '2026-04-17', '2026-04-17', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 70, 'BUNGA-YANTI', 'surat_33.pdf', 'selesai'),
(34, 40, '2025-12-10', '2026-04-17', '2026-04-17', 'Kegiatan Peminjaman Kapal', 'ADAMA', 80, 'WINA-RATNA', 'surat_34.pdf', 'selesai'),
(35, 41, '2025-12-10', '2026-04-18', '2026-04-18', 'Kegiatan Peminjaman Kapal', 'ADAMA', 80, 'UUN-YANTI', 'surat_35.pdf', 'selesai'),
(36, 42, '2025-12-10', '2026-04-29', '2026-04-29', 'Kegiatan Peminjaman Kapal', 'ADAMA', 80, 'UUN-WINA-YANTI', 'surat_36.pdf', 'selesai'),
(37, 43, '2025-12-10', '2026-05-02', '2026-05-02', 'Kegiatan Peminjaman Kapal', 'ADAMA', 70, 'AGUS-YANTI', 'surat_37.pdf', 'selesai'),
(38, 44, '2025-12-10', '2026-05-03', '2026-05-03', 'Kegiatan Peminjaman Kapal', 'TUNGGUMA', 50, 'DAFFA-YANTI', 'surat_38.pdf', 'selesai');

INSERT IGNORE INTO tabel_disposisi (id_permohonan, role_pemberi, keputusan, catatan, tanggal) VALUES
(1, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-02'), (1, 'walikota', 'disetujui', 'Setuju', '2025-12-03'), (1, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-04'), (1, 'kabid', 'divalidasi', 'OK', '2025-12-05'),
(2, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-03'), (2, 'walikota', 'disetujui', 'Setuju', '2025-12-04'), (2, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-05'), (2, 'kabid', 'divalidasi', 'OK', '2025-12-06'),
(3, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-06'), (3, 'walikota', 'disetujui', 'Setuju', '2025-12-07'), (3, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-08'), (3, 'kabid', 'divalidasi', 'OK', '2025-12-09'),
(4, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (4, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (4, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (4, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(5, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-16'), (5, 'walikota', 'disetujui', 'Setuju', '2025-12-17'), (5, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-18'), (5, 'kabid', 'divalidasi', 'OK', '2025-12-19'),
(6, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-21'), (6, 'walikota', 'disetujui', 'Setuju', '2025-12-22'), (6, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-23'), (6, 'kabid', 'divalidasi', 'OK', '2025-12-24'),
(7, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-26'), (7, 'walikota', 'disetujui', 'Setuju', '2025-12-27'), (7, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-28'), (7, 'kabid', 'divalidasi', 'OK', '2025-12-29'),
(8, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (8, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (8, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (8, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(9, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (9, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (9, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (9, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(10, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (10, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (10, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (10, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(11, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (11, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (11, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (11, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(12, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (12, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (12, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (12, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(13, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (13, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (13, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (13, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(14, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (14, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (14, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (14, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(15, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (15, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (15, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (15, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(16, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (16, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (16, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (16, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(17, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (17, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (17, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (17, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(18, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (18, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (18, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (18, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(19, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (19, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (19, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (19, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(20, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (20, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (20, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (20, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(21, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (21, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (21, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (21, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(22, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (22, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (22, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (22, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(23, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (23, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (23, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (23, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(24, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (24, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (24, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (24, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(25, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (25, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (25, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (25, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(26, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (26, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (26, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (26, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(27, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (27, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (27, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (27, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(28, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (28, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (28, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (28, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(29, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (29, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (29, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (29, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(30, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (30, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (30, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (30, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(31, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (31, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (31, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (31, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(32, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (32, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (32, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (32, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(33, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (33, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (33, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (33, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(34, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (34, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (34, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (34, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(35, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (35, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (35, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (35, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(36, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (36, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (36, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (36, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(37, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (37, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (37, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (37, 'kabid', 'divalidasi', 'OK', '2025-12-14'),
(38, 'admin', 'diteruskan', 'Berkas lengkap', '2025-12-11'), (38, 'walikota', 'disetujui', 'Setuju', '2025-12-12'), (38, 'pimpinan', 'diteruskan', 'Silakan diproses', '2025-12-13'), (38, 'kabid', 'divalidasi', 'OK', '2025-12-14');

INSERT IGNORE INTO tabel_jadwal (id_permohonan, tanggal_mulai, tanggal_selesai, status) VALUES
(1, '2026-01-09', '2026-01-09', 'selesai'),
(2, '2026-01-10', '2026-01-10', 'selesai'),
(3, '2026-01-11', '2026-01-11', 'selesai'),
(4, '2026-01-12', '2026-01-12', 'selesai'),
(5, '2026-01-22', '2026-01-22', 'selesai'),
(6, '2026-01-23', '2026-01-23', 'selesai'),
(7, '2026-01-31', '2026-01-31', 'selesai'),
(8, '2026-02-04', '2026-02-04', 'selesai'),
(9, '2026-02-05', '2026-02-05', 'selesai'),
(10, '2026-02-06', '2026-02-06', 'selesai'),
(11, '2026-02-07', '2026-02-07', 'selesai'),
(12, '2026-02-08', '2026-02-08', 'selesai'),
(13, '2026-02-09', '2026-02-09', 'selesai'),
(14, '2026-02-12', '2026-02-12', 'selesai'),
(15, '2026-02-14', '2026-02-14', 'selesai'),
(16, '2026-02-15', '2026-02-15', 'selesai'),
(17, '2026-02-28', '2026-02-28', 'selesai'),
(18, '2026-03-01', '2026-03-01', 'selesai'),
(19, '2026-03-24', '2026-03-24', 'selesai'),
(20, '2026-03-25', '2026-03-25', 'selesai'),
(21, '2026-03-27', '2026-03-27', 'selesai'),
(22, '2026-03-29', '2026-03-29', 'selesai'),
(23, '2026-03-30', '2026-03-30', 'selesai'),
(24, '2026-03-31', '2026-03-31', 'selesai'),
(25, '2026-04-01', '2026-04-01', 'selesai'),
(26, '2026-04-01', '2026-04-01', 'selesai'),
(27, '2026-04-02', '2026-04-02', 'selesai'),
(28, '2026-04-04', '2026-04-04', 'selesai'),
(29, '2026-04-05', '2026-04-05', 'selesai'),
(30, '2026-04-07', '2026-04-07', 'selesai'),
(31, '2026-04-08', '2026-04-08', 'selesai'),
(32, '2026-04-10', '2026-04-10', 'selesai'),
(33, '2026-04-17', '2026-04-17', 'selesai'),
(34, '2026-04-17', '2026-04-17', 'selesai'),
(35, '2026-04-18', '2026-04-18', 'selesai'),
(36, '2026-04-29', '2026-04-29', 'selesai'),
(37, '2026-05-02', '2026-05-02', 'selesai'),
(38, '2026-05-03', '2026-05-03', 'selesai');

INSERT IGNORE INTO tabel_laporan (id_permohonan, laporan_kegiatan, tanggal_laporan) VALUES
(1, 'Agenda Kejaksaan Negeri berjalan lancar.', '2026-01-10'),
(2, 'Reuni Alumni Athirah sukses besar.', '2026-01-11');

INSERT IGNORE INTO tabel_notifikasi (id_user, pesan, tipe, dibaca, tanggal) VALUES
(8, 'Permohonan Anda telah disetujui! Jadwal kapal telah dikunci.', 'disetujui', 0, '2025-12-05');

-- ============================================================
-- CATATAN INSTALASI (XAMPP)
-- ============================================================
-- 1. Install XAMPP: https://www.apachefriends.org/
-- 2. Start Apache dan MySQL dari XAMPP Control Panel
-- 3. Buka phpMyAdmin: http://localhost/phpmyadmin
-- 4. Import file database.sql ini
-- 5. Copy semua file project ke: C:\xampp\htdocs\phinisi\
-- 6. Buka: http://localhost/phinisi/backend/setup/generate_hash.php
--    untuk mengupdate password hash secara otomatis
-- 7. Buka: http://localhost/phinisi/
--
-- Akun Demo (semua password: 123456):
-- - peminjam   (Peminjam)
-- - admin      (Admin Dinas)
-- - walikota   (Wali Kota)
-- - pimpinan   (Pimpinan Dinas)
-- - kabid      (Kabid Destinasi)
-- - pengelola  (Pengelola Kapal)
--
-- Akun Peminjam Asli (Januari 2026):
-- - kejari
-- - athirah88
-- - arhanud4
-- - kimiafarma
-- - smpn6
-- - kejaribarru
-- - poldasulsel
-- ============================================================