// ============================================================
// DATA MODULE - PHP API Backend Integration
// Sistem Informasi Peminjaman Kapal Phinisi
// Dinas Pariwisata Kota Makassar
// ============================================================

const API_BASE = './backend/api';

// ---- Helper: fetch wrapper ----
async function apiFetch(url, options = {}) {
  try {
    let defaultHeaders = { 'Content-Type': 'application/json' };
    if (options.body && options.body instanceof FormData) {
      delete defaultHeaders['Content-Type'];
    }

    const res = await fetch(url, {
      credentials: 'include',
      headers: { ...defaultHeaders, ...(options.headers || {}) },
      ...options,
    });
    
    const text = await res.text();
    if (!text) {
      return { success: false, message: "Server mengembalikan response kosong (error " + res.status + ")." };
    }
    try {
      return JSON.parse(text);
    } catch {
      console.warn("API returned non-JSON response:", text);
      return { success: false, message: "Respons server tidak valid." };
    }
  } catch (error) {
    console.error("API Fetch Error:", error);
    return { success: false, message: "Tidak dapat terhubung ke server." };
  }
}

// ---- DB Module (async version) ----
const DB = {

  // ======== Session / Auth ========
  getSession() {
    try {
      const data = localStorage.getItem('phinisi_session');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async checkSession() {
    const res = await apiFetch(`${API_BASE}/auth.php?action=me`);
    if (res.success) {
      localStorage.setItem('phinisi_session', JSON.stringify(res.data));
      return res.data;
    }
    localStorage.removeItem('phinisi_session');
    return null;
  },

  async login(username, password) {
    const res = await apiFetch(`${API_BASE}/auth.php?action=login`, {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (res.success) {
      localStorage.setItem('phinisi_session', JSON.stringify(res.data));
      return { success: true, user: res.data };
    }
    return { success: false, message: res.message || 'Username atau password salah' };
  },

  async logout() {
    await apiFetch(`${API_BASE}/auth.php?action=logout`, { method: 'POST' });
    localStorage.removeItem('phinisi_session');
  },

  // ======== Users ========
  async getUsers() {
    const res = await apiFetch(`${API_BASE}/users.php`);
    return res.success ? res.data : [];
  },

  async getUserById(id) {
    const res = await apiFetch(`${API_BASE}/users.php?id=${id}`);
    return res.success ? res.data : null;
  },

  async addUser(userData) {
    const res = await apiFetch(`${API_BASE}/auth.php?action=register`, {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return res;
  },

  async getUserByUsername(username) {
    // Client-side check during registration (used before form submit)
    return null; // Handled server-side; this signals "no client-side check needed"
  },

  // ======== PIC ========
  async getPics() {
    const res = await apiFetch(`${API_BASE}/pic.php`);
    return res.success ? res.data : [];
  },

  async addPic(data) {
    const res = await apiFetch(`${API_BASE}/pic.php${data.id ? '?id=' + data.id : ''}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.success;
  },

  async deletePic(id) {
    const res = await apiFetch(`${API_BASE}/pic.php?id=${id}`, { method: 'DELETE' });
    return res.success;
  },

  // ======== Permohonan ========
  async getPermohonan() {
    const res = await apiFetch(`${API_BASE}/permohonan.php`);
    return res.success ? res.data : [];
  },

  async getPermohonanById(id) {
    const res = await apiFetch(`${API_BASE}/permohonan.php?id=${id}`);
    return res.success ? res.data : null;
  },

  async getPermohonanByUser(userId) {
    const res = await apiFetch(`${API_BASE}/permohonan.php`);
    return res.success ? res.data : [];
  },

  async getPermohonanByStatus(status) {
    const res = await apiFetch(`${API_BASE}/permohonan.php?status=${encodeURIComponent(status)}`);
    return res.success ? res.data : [];
  },

  async addPermohonan(data) {
    const isFormData = data instanceof FormData;
    const res = await apiFetch(`${API_BASE}/permohonan.php`, {
      method: 'POST',
      body: isFormData ? data : JSON.stringify(data),
    });
    return res.success ? res.data : null;
  },

  async updatePermohonan(id, updates) {
    const res = await apiFetch(`${API_BASE}/permohonan.php?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.success ? res.data : null;
  },

  // ======== Disposisi ========
  async getDisposisi() {
    const res = await apiFetch(`${API_BASE}/disposisi.php`);
    return res.success ? res.data : [];
  },

  async getDisposisiByPermohonan(pmhId) {
    const res = await apiFetch(`${API_BASE}/disposisi.php?id_permohonan=${pmhId}`);
    return res.success ? res.data : [];
  },

  async addDisposisi(data) {
    const res = await apiFetch(`${API_BASE}/disposisi.php`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.success ? res.data : null;
  },

  // ======== Jadwal ========
  async getJadwal() {
    const res = await apiFetch(`${API_BASE}/jadwal.php`);
    return res.success ? res.data : [];
  },

  async addJadwal(data) {
    const res = await apiFetch(`${API_BASE}/jadwal.php`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.success ? res.data : null;
  },

  async updateJadwal(id, updates) {
    const res = await apiFetch(`${API_BASE}/jadwal.php?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.success ? res.data : null;
  },

  // ======== Laporan ========
  async getLaporanByPermohonan(pmhId) {
    const res = await apiFetch(`${API_BASE}/laporan.php?id_permohonan=${pmhId}`);
    return res.success ? res.data : null;
  },

  async addLaporan(data) {
    const res = await apiFetch(`${API_BASE}/laporan.php`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.success ? res.data : null;
  },

  // ======== Notifikasi ========
  async getNotifikasi(userId) {
    const res = await apiFetch(`${API_BASE}/notifikasi.php`);
    return res.success ? res.data : [];
  },

  async getUnreadCount(userId) {
    const res = await apiFetch(`${API_BASE}/notifikasi.php?count=1`);
    return res.success ? (res.data.count || 0) : 0;
  },

  async addNotifikasi(userId, pesan, tipe) {
    const res = await apiFetch(`${API_BASE}/notifikasi.php`, {
      method: 'POST',
      body: JSON.stringify({ id_user: userId, pesan, tipe: tipe || 'info' }),
    });
    return res.success ? res.data : null;
  },

  async notifyByRole(role, pesan, tipe) {
    // Server-side handled in disposisi/permohonan endpoints
    // This is kept for compatibility but notifications are auto-sent server-side
  },

  async markAsRead(notifId) {
    await apiFetch(`${API_BASE}/notifikasi.php?id=${notifId}`, { method: 'PUT' });
  },

  async markAllAsRead(userId) {
    await apiFetch(`${API_BASE}/notifikasi.php?all=1`, { method: 'PUT' });
  },

  // ======== Date Availability ========
  async isDateAvailable(startDate, endDate, kapal = '') {
    const res = await apiFetch(
      `${API_BASE}/permohonan.php?check=1&mulai=${startDate}&selesai=${endDate}&kapal=${encodeURIComponent(kapal)}`
    );
    return res.success ? res.data.available : true;
  },

  async getBookedDates() {
    const res = await apiFetch(`${API_BASE}/permohonan.php?booked_dates=1`);
    return res.success ? res.data : [];
  },

  // ======== Status Helpers (sync - UI only) ========
  getStatusLabel(status) {
    const labels = {
      verifikasi_admin:   'Menunggu Verifikasi',
      disposisi_walikota: 'Disposisi Wali Kota',
      proses_dinas:       'Proses Dinas',
      validasi_kabid:     'Validasi Kabid',
      disetujui:          'Disetujui',
      ditolak:            'Ditolak',
      selesai:            'Selesai',
    };
    return labels[status] || status;
  },

  getStatusColor(status) {
    const colors = {
      verifikasi_admin:   '#7C3AED',
      disposisi_walikota: '#7C3AED',
      proses_dinas:       '#7C3AED',
      validasi_kabid:     '#7C3AED',
      disetujui:          '#059669',
      ditolak:            '#DC2626',
      selesai:            '#6B7280',
    };
    return colors[status] || '#6B7280';
  },

  getStatusBg(status) {
    const bgs = {
      verifikasi_admin:   '#EDE9FE',
      disposisi_walikota: '#EDE9FE',
      proses_dinas:       '#EDE9FE',
      validasi_kabid:     '#EDE9FE',
      disetujui:          '#D1FAE5',
      ditolak:            '#FEE2E2',
      selesai:            '#F1F5F9',
    };
    return bgs[status] || '#F1F5F9';
  },

  getRoleLabel(role) {
    const labels = {
      peminjam:  'Peminjam',
      admin:     'Admin Dinas',
      walikota:  'Wali Kota',
      pimpinan:  'Pimpinan Dinas',
      kabid:     'Kabid Destinasi',
      pengelola: 'Pengelola Kapal',
    };
    return labels[role] || role;
  },

  // Kept for compatibility (no-op in PHP backend mode)
  initialize() {},
};

export default DB;
