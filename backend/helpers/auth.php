<?php
// ============================================================
// AUTH HELPERS
// ============================================================

function require_login(): array {
    if (!isset($_SESSION['user'])) {
        json_error('Unauthorized: Silakan login terlebih dahulu', 401);
    }
    return $_SESSION['user'];
}

function require_role(array $roles): array {
    $user = require_login();
    if (!in_array($user['role'], $roles)) {
        json_error('Forbidden: Anda tidak memiliki akses ke fitur ini', 403);
    }
    return $user;
}

function get_session_user(): ?array {
    return $_SESSION['user'] ?? null;
}
