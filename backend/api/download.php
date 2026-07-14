<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$file = $_GET['file'] ?? '';
// Basic directory traversal protection
if (!$file || strpos($file, '..') !== false || strpos($file, '/') !== false) {
    die("Invalid file.");
}

$path = __DIR__ . '/../../uploads/surat/' . $file;
if (!file_exists($path)) {
    die("File not found.");
}

// Ensure only PDF files are served since we only allow PDF uploads
$ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
if ($ext !== 'pdf') {
    die("Invalid file type.");
}

header('Content-Type: application/pdf');
header('Content-Disposition: inline; filename="' . basename($file) . '"');
header('Content-Length: ' . filesize($path));
readfile($path);
exit;
