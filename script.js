// ============================================================
// MAIN APPLICATION - Routing, Auth, SPA Navigation
// Sistem Informasi Peminjaman Kapal Phinisi
// Dinas Pariwisata Kota Makassar
// ============================================================

import DB from "./data.js";
import Dashboard from "./dashboard.js";
import Calendar from "./calendar.js";
import Notifications from "./notifications.js";

const App = {
  currentPage: "home",

  async init() {
    // Check PHP session validity in background
    await DB.checkSession();
    this.bindNavigation();
    this.handleRoute();
    window.addEventListener("hashchange", () => this.handleRoute());
  },

  handleRoute() {
    const hash = window.location.hash.slice(1) || "home";
    this.currentPage = hash;
    this.render();
  },

  navigate(page) {
    window.location.hash = page;
  },

  render() {
    const session = DB.getSession();
    const page = this.currentPage;

    // Protected routes
    const protectedPages = ["dashboard"];
    if (protectedPages.includes(page) && !session) {
      this.navigate("login");
      return;
    }

    // Render appropriate page
    switch (page) {
      case "home":
        this.renderHome();
        break;
      case "tentang":
        this.renderTentang();
        break;
      case "jadwal":
        this.renderJadwal();
        break;
      case "login":
        this.renderLogin();
        break;
      case "register":
        this.renderRegister();
        break;
      case "dashboard":
        this.renderDashboard();
        break;
      default:
        this.renderHome();
    }

    this.updateNav();
    window.scrollTo(0, 0);
  },

  updateNav() {
    const session = DB.getSession();
    const navRight = document.getElementById("navRight");
    if (!navRight) return;

    if (session) {
      navRight.innerHTML = `
                <div class="nav-user">
                    <div class="notif-wrapper" id="notifWrapper">
                        <button class="nav-notif-btn" id="notifBtn">🔔 <span id="notifBadge"></span></button>
                        <div class="notif-dropdown" id="notifDropdown" style="display:none">
                            <div id="notifPanel"></div>
                        </div>
                    </div>
                    <span class="nav-user-name">${session.nama}</span>
                    <span class="nav-role-badge role-${session.role}">${DB.getRoleLabel(session.role)}</span>
                    <a href="#dashboard" class="btn btn-sm btn-outline nav-dash-btn">Dashboard</a>
                    <button class="btn btn-sm btn-danger" id="logoutBtn">Keluar</button>
                </div>`;

      Notifications.renderBadge("notifBadge");

      document.getElementById("logoutBtn")?.addEventListener("click", async () => {
        await DB.logout();
        this.navigate("home");
      });

      document.getElementById("notifBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        const dd = document.getElementById("notifDropdown");
        const isVisible = dd.style.display !== "none";
        dd.style.display = isVisible ? "none" : "block";
        if (!isVisible) Notifications.renderPanel("notifPanel");
      });

      document.addEventListener("click", (e) => {
        const wrapper = document.getElementById("notifWrapper");
        if (wrapper && !wrapper.contains(e.target)) {
          document.getElementById("notifDropdown").style.display = "none";
        }
      });
    } else {
      navRight.innerHTML = `
                <a href="#login" class="btn btn-sm btn-outline">Masuk</a>
                <a href="#register" class="btn btn-sm btn-primary">Daftar</a>`;
    }
  },

  bindNavigation() {
    // Mobile menu toggle
    document.getElementById("mobileMenuBtn")?.addEventListener("click", () => {
      document.getElementById("navLinks")?.classList.toggle("show");
    });
  },

  // ======== PUBLIC PAGES ========
  renderHome() {
    const app = document.getElementById("app");
    app.innerHTML = `
            <section class="hero">
                <div class="hero-overlay"></div>
                <div class="hero-content">
                    <div class="hero-badge">🏛️ Dinas Pariwisata Kota Makassar</div>
                    <h1>Sistem Informasi Peminjaman<br><span class="hero-highlight">Kapal Phinisi</span></h1>
                    <p class="hero-desc">Platform digital untuk pengajuan dan pengelolaan peminjaman Kapal Phinisi Kota Makassar secara online, transparan, dan efisien.</p>
                    <div class="hero-actions">
                        <a href="#register" class="btn btn-primary btn-lg">⚓ Daftar Sekarang</a>
                        <a href="#jadwal" class="btn btn-outline-light btn-lg">📅 Lihat Jadwal</a>
                    </div>
                </div>
                <div class="hero-wave">
                    <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="#F8FAFC"/>
                    </svg>
                </div>
            </section>

            <section class="features" id="features">
                <div class="container">
                    <div class="section-title">
                        <h2>Fitur Unggulan</h2>
                        <p>Sistem digital yang memudahkan proses peminjaman Kapal Phinisi</p>
                    </div>
                    <div class="features-grid">
                        <div class="feature-card">
                            <div class="feature-icon">📋</div>
                            <h3>Pengajuan Online</h3>
                            <p>Ajukan peminjaman kapal secara digital tanpa perlu datang ke kantor dinas</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">📅</div>
                            <h3>Kalender Ketersediaan</h3>
                            <p>Lihat jadwal ketersediaan kapal secara real-time untuk menghindari bentrok</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🔄</div>
                            <h3>Tracking Status</h3>
                            <p>Pantau status permohonan dari pengajuan hingga persetujuan secara real-time</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🏛️</div>
                            <h3>Disposisi Digital</h3>
                            <p>Proses persetujuan pejabat dilakukan secara digital dan transparan</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🔒</div>
                            <h3>Keamanan Data</h3>
                            <p>Data tersimpan aman dengan sistem autentikasi dan enkripsi password</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">📊</div>
                            <h3>Laporan Terpusat</h3>
                            <p>Semua data peminjaman tersimpan terpusat untuk monitoring dan pelaporan</p>
                        </div>
                    </div>
                </div>
            </section>

            <section class="about-preview">
                <div class="container">
                    <div class="about-grid">
                        <div class="about-image">
                            <img src="https://mgx-backend-cdn.metadl.com/generate/images/842623/2026-02-18/aaf710b9-8b55-4afe-b8ba-dd594fb4744e.png" alt="Kapal Phinisi" loading="lazy">
                        </div>
                        <div class="about-text">
                            <h2>Tentang Kapal Phinisi</h2>
                            <p>Kapal Phinisi adalah kapal layar tradisional khas Suku Bugis-Makassar yang telah diakui UNESCO sebagai Warisan Budaya Tak Benda. Kapal ini menjadi simbol kebanggaan maritim Indonesia Timur.</p>
                            <p>Pemerintah Kota Makassar menyediakan Kapal Phinisi untuk kegiatan wisata edukasi, penelitian, acara budaya, dan kegiatan resmi pemerintahan.</p>
                            <a href="#tentang" class="btn btn-secondary">Selengkapnya →</a>
                        </div>
                    </div>
                </div>
            </section>

            <section class="cta-section">
                <div class="container">
                    <div class="cta-content">
                        <img src="https://mgx-backend-cdn.metadl.com/generate/images/842623/2026-02-18/2045d1e6-1f4a-4252-9b88-770138b7eda5.png" alt="Makassar Harbor" class="cta-bg-img" loading="lazy">
                        <div class="cta-overlay"></div>
                        <div class="cta-text">
                            <h2>Siap Mengajukan Peminjaman?</h2>
                            <p>Daftar sekarang dan ajukan peminjaman Kapal Phinisi secara online</p>
                            <a href="#register" class="btn btn-primary btn-lg">Daftar Sekarang</a>
                        </div>
                    </div>
                </div>
            </section>

            <section class="flow-section">
                <div class="container">
                    <div class="section-title">
                        <h2>Alur Peminjaman</h2>
                        <p>Proses peminjaman kapal yang mudah dan transparan</p>
                    </div>
                    <div class="flow-steps">
                        <div class="flow-step">
                            <div class="step-num">1</div>
                            <h4>Registrasi</h4>
                            <p>Daftar akun di sistem</p>
                        </div>
                        <div class="flow-arrow">→</div>
                        <div class="flow-step">
                            <div class="step-num">2</div>
                            <h4>Pengajuan</h4>
                            <p>Isi form & upload surat</p>
                        </div>
                        <div class="flow-arrow">→</div>
                        <div class="flow-step">
                            <div class="step-num">3</div>
                            <h4>Verifikasi</h4>
                            <p>Admin verifikasi berkas</p>
                        </div>
                        <div class="flow-arrow">→</div>
                        <div class="flow-step">
                            <div class="step-num">4</div>
                            <h4>Disposisi</h4>
                            <p>Wali Kota memberi disposisi</p>
                        </div>
                        <div class="flow-arrow">→</div>
                        <div class="flow-step">
                            <div class="step-num">5</div>
                            <h4>Validasi</h4>
                            <p>Kabid validasi teknis</p>
                        </div>
                        <div class="flow-arrow">→</div>
                        <div class="flow-step">
                            <div class="step-num">6</div>
                            <h4>Selesai</h4>
                            <p>Kapal siap digunakan</p>
                        </div>
                    </div>
                </div>
            </section>

            <footer class="main-footer">
                <div class="container">
                    <div class="footer-grid">
                        <div class="footer-col">
                            <h4>⚓ SI Peminjaman Kapal Phinisi</h4>
                            <p>Sistem Informasi Pendaftaran Peminjaman Kapal Phinisi - Dinas Pariwisata Kota Makassar</p>
                        </div>
                        <div class="footer-col">
                            <h4>Tautan</h4>
                            <ul>
                                <li><a href="#home">Beranda</a></li>
                                <li><a href="#tentang">Tentang</a></li>
                                <li><a href="#jadwal">Jadwal</a></li>
                                <li><a href="#login">Masuk</a></li>
                            </ul>
                        </div>
                        <div class="footer-col">
                            <h4>Kontak</h4>
                            <p>📍 Jl. Andi Pangerang Pettarani, Makassar</p>
                            <p>📞 (0411) 123-4567</p>
                            <p>📧 pariwisata@makassarkota.go.id</p>
                        </div>
                    </div>
                    <div class="footer-bottom">
                        <p>&copy; 2026 Dinas Pariwisata Kota Makassar. Hak Cipta Dilindungi.</p>
                    </div>
                </div>
            </footer>
        `;
  },

  renderTentang() {
    const app = document.getElementById("app");
    app.innerHTML = `
            <section class="page-header">
                <div class="container">
                    <h1>Tentang Kapal Phinisi</h1>
                    <p>Warisan Budaya Maritim Indonesia Timur</p>
                </div>
            </section>
            <section class="content-section">
                <div class="container">
                    <div class="content-grid">
                        <div class="content-main">
                            <img src="https://mgx-backend-cdn.metadl.com/generate/images/842623/2026-02-18/2611b7a4-e7ca-45a3-8925-7533a6b073cd.png" alt="Kapal Phinisi" class="content-hero-img" loading="lazy">
                            <h2>Sejarah Kapal Phinisi</h2>
                            <p>Kapal Phinisi adalah kapal layar tradisional yang berasal dari Suku Bugis dan Makassar di Sulawesi Selatan, Indonesia. Kapal ini telah digunakan selama berabad-abad untuk pelayaran antar pulau dan perdagangan maritim di Nusantara.</p>
                            <p>Pada tahun 2017, UNESCO mengakui seni pembuatan kapal Phinisi sebagai Warisan Budaya Tak Benda Kemanusiaan. Pengakuan ini menegaskan nilai budaya dan sejarah yang tinggi dari tradisi pembuatan kapal Phinisi.</p>

                            <h3>Karakteristik Kapal Phinisi</h3>
                            <ul class="feature-list">
                                <li>🔨 Dibuat secara tradisional tanpa menggunakan paku besi</li>
                                <li>⛵ Memiliki dua tiang layar utama dengan 7 helai layar</li>
                                <li>🌊 Mampu mengarungi lautan dengan stabil dan aman</li>
                                <li>🪵 Terbuat dari kayu pilihan seperti kayu ulin dan jati</li>
                                <li>📏 Panjang rata-rata 20-35 meter</li>
                                <li>👥 Kapasitas penumpang hingga 100 orang</li>
                            </ul>

                            <h3>Kegunaan Peminjaman</h3>
                            <p>Pemerintah Kota Makassar menyediakan Kapal Phinisi untuk berbagai kegiatan:</p>
                            <div class="use-cards">
                                <div class="use-card">
                                    <span class="use-icon">🎓</span>
                                    <h4>Wisata Edukasi</h4>
                                    <p>Kegiatan belajar tentang sejarah maritim dan budaya bahari</p>
                                </div>
                                <div class="use-card">
                                    <span class="use-icon">🔬</span>
                                    <h4>Penelitian</h4>
                                    <p>Riset akademis tentang arsitektur kapal tradisional</p>
                                </div>
                                <div class="use-card">
                                    <span class="use-icon">🎭</span>
                                    <h4>Acara Budaya</h4>
                                    <p>Festival, pameran, dan pertunjukan budaya maritim</p>
                                </div>
                                <div class="use-card">
                                    <span class="use-icon">🏛️</span>
                                    <h4>Kegiatan Resmi</h4>
                                    <p>Acara resmi pemerintahan dan kenegaraan</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <footer class="main-footer">
                <div class="container">
                    <div class="footer-bottom">
                        <p>&copy; 2026 Dinas Pariwisata Kota Makassar. Hak Cipta Dilindungi.</p>
                    </div>
                </div>
            </footer>
        `;
  },

  renderJadwal() {
    const app = document.getElementById("app");
    app.innerHTML = `
            <section class="page-header">
                <div class="container">
                    <h1>Jadwal Ketersediaan Kapal</h1>
                    <p>Lihat ketersediaan Kapal Phinisi untuk peminjaman</p>
                </div>
            </section>
            <section class="content-section">
                <div class="container">
                    <div class="jadwal-info-bar">
                        <div class="info-item"><span class="legend-dot" style="background:#059669"></span> Disetujui (Terkunci)</div>
                        <div class="info-item"><span class="legend-dot" style="background:#7C3AED"></span> Dalam Proses</div>
                        <div class="info-item"><span class="legend-dot" style="background:#6B7280"></span> Selesai</div>
                        <div class="info-item"><span class="legend-dot" style="background:#DC2626"></span> Ditolak</div>
                        <div class="info-item"><span class="legend-dot" style="background:#E2E8F0"></span> Tersedia</div>
                    </div>
                    <div id="publicCalendar" class="public-calendar"></div>
                    <div class="jadwal-note">
                        <p>💡 <strong>Catatan:</strong> Tanggal yang sudah terisi tidak dapat dipilih untuk peminjaman baru. Silakan pilih tanggal yang masih tersedia.</p>
                        <a href="#register" class="btn btn-primary mt-10">Daftar & Ajukan Peminjaman</a>
                    </div>
                </div>
            </section>

            <!-- Modal Detail -->
            <div id="modalDetail" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Detail Permohonan</h3>
                        <button class="modal-close" id="closeModal">&times;</button>
                    </div>
                    <div id="modalBody" class="modal-body"></div>
                </div>
            </div>

            <footer class="main-footer">
                <div class="container">
                    <div class="footer-bottom">
                        <p>&copy; 2026 Dinas Pariwisata Kota Makassar. Hak Cipta Dilindungi.</p>
                    </div>
                </div>
            </footer>
        `;
    Calendar.render("publicCalendar", { onBookedClick: (id) => Dashboard.showDetail(id) });
  },

  // ======== AUTH PAGES ========
  renderLogin() {
    const app = document.getElementById("app");
    app.innerHTML = `
            <section class="auth-section">
                <div class="auth-container">
                    <div class="auth-card">
                        <div class="auth-header">
                            <div class="auth-logo">⚓</div>
                            <h2>Masuk ke Sistem</h2>
                            <p>Sistem Informasi Peminjaman Kapal Phinisi</p>
                        </div>
                        <form id="loginForm" class="auth-form">
                            <div class="form-group">
                                <label>Username</label>
                                <input type="text" id="loginUsername" required placeholder="Masukkan username Anda">
                            </div>
                            <div class="form-group">
                                <label>Password</label>
                                <div class="input-password-wrapper">
                                    <input type="password" id="loginPassword" required placeholder="Masukkan password">
                                    <button type="button" class="toggle-password" id="toggleLoginPassword" aria-label="Tampilkan password">
                                        <svg id="eyeIconLogin" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                        <svg id="eyeOffIconLogin" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                                    </button>
                                </div>
                            </div>
                            <div id="loginError" class="alert alert-danger" style="display:none"></div>
                            <button type="submit" class="btn btn-primary btn-full">Masuk</button>
                        </form>
                        <div class="auth-footer">
                            <p>Belum punya akun? <a href="#register">Daftar di sini</a></p>
                        </div>
                    </div>
                </div>
            </section>
        `;

    // Toggle password visibility - Login
    document.getElementById("toggleLoginPassword")?.addEventListener("click", () => {
      const input = document.getElementById("loginPassword");
      const eyeOn  = document.getElementById("eyeIconLogin");
      const eyeOff = document.getElementById("eyeOffIconLogin");
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      eyeOn.style.display  = isHidden ? "none"  : "inline";
      eyeOff.style.display = isHidden ? "inline" : "none";
    });

    document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Memproses...';
      const username = document.getElementById("loginUsername").value;
      const password = document.getElementById("loginPassword").value;
      const result = await DB.login(username, password);

      if (result.success) {
        this.navigate("dashboard");
      } else {
        const err = document.getElementById("loginError");
        err.style.display = "block";
        err.textContent = result.message;
        btn.disabled = false;
        btn.textContent = 'Masuk';
      }
    });
  },


  renderRegister() {
    const app = document.getElementById("app");
    app.innerHTML = `
            <section class="auth-section">
                <div class="auth-container">
                    <div class="auth-card">
                        <div class="auth-header">
                            <div class="auth-logo">⚓</div>
                            <h2>Registrasi Akun</h2>
                            <p>Daftar untuk mengajukan peminjaman Kapal Phinisi</p>
                        </div>
                        <form id="registerForm" class="auth-form">
                            <div class="form-group">
                                <label>Nama Lengkap</label>
                                <input type="text" id="regNama" required placeholder="Masukkan nama lengkap">
                            </div>
                            <div class="form-group">
                                <label>Username</label>
                                <input type="text" id="regUsername" required placeholder="Masukkan username (huruf, angka, _)" pattern="[a-zA-Z0-9_]+" minlength="3">
                            </div>
                            <div class="form-group">
                                <label>Password</label>
                                <div class="input-password-wrapper">
                                    <input type="password" id="regPassword" required placeholder="Minimal 6 karakter" minlength="6">
                                    <button type="button" class="toggle-password" id="toggleRegPassword" aria-label="Tampilkan password">
                                        <svg id="eyeIconReg" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                        <svg id="eyeOffIconReg" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                                    </button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Konfirmasi Password</label>
                                <div class="input-password-wrapper">
                                    <input type="password" id="regConfirm" required placeholder="Ulangi password">
                                    <button type="button" class="toggle-password" id="toggleRegConfirm" aria-label="Tampilkan konfirmasi password">
                                        <svg id="eyeIconConfirm" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                        <svg id="eyeOffIconConfirm" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                                    </button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Nama Instansi</label>
                                <input type="text" id="regInstansi" required placeholder="Nama instansi/organisasi">
                            </div>
                            <div class="form-group">
                                <label>No. HP</label>
                                <input type="tel" id="regHp" required placeholder="08xxxxxxxxxx" maxlength="13" pattern="[0-9]{10,13}">
                            </div>
                            <div id="regError" class="alert alert-danger" style="display:none"></div>
                            <button type="submit" class="btn btn-primary btn-full">Daftar</button>
                        </form>
                        <div class="auth-footer">
                            <p>Sudah punya akun? <a href="#login">Masuk di sini</a></p>
                        </div>
                    </div>
                </div>
            </section>
        `;

    // Restrict Phone Number input to digits only and max 13 characters
    const regHpInput = document.getElementById("regHp");
    if (regHpInput) {
      regHpInput.addEventListener("input", (e) => {
        // Hapus karakter non-angka
        e.target.value = e.target.value.replace(/[^0-9]/g, "");
      });
    }

    // Toggle password visibility - Register
    const setupToggle = (btnId, inputId, eyeOnId, eyeOffId) => {
      document.getElementById(btnId)?.addEventListener("click", () => {
        const input  = document.getElementById(inputId);
        const eyeOn  = document.getElementById(eyeOnId);
        const eyeOff = document.getElementById(eyeOffId);
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        eyeOn.style.display  = isHidden ? "none"  : "inline";
        eyeOff.style.display = isHidden ? "inline" : "none";
      });
    };
    setupToggle("toggleRegPassword", "regPassword", "eyeIconReg", "eyeOffIconReg");
    setupToggle("toggleRegConfirm",  "regConfirm",  "eyeIconConfirm", "eyeOffIconConfirm");

    document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Memproses...';
      const nama = document.getElementById("regNama").value;
      const username = document.getElementById("regUsername").value;
      const password = document.getElementById("regPassword").value;
      const confirm = document.getElementById("regConfirm").value;
      const instansi = document.getElementById("regInstansi").value;
      const no_hp = document.getElementById("regHp").value;
      const errEl = document.getElementById("regError");

      if (password !== confirm) {
        errEl.style.display = "block";
        errEl.textContent = "Password dan konfirmasi tidak cocok";
        btn.disabled = false; btn.textContent = 'Daftar';
        return;
      }
      if (password.length < 6) {
        errEl.style.display = "block";
        errEl.textContent = "Password minimal 6 karakter";
        btn.disabled = false; btn.textContent = 'Daftar';
        return;
      }
      if (username.length < 3) {
        errEl.style.display = "block";
        errEl.textContent = "Username minimal 3 karakter";
        btn.disabled = false; btn.textContent = 'Daftar';
        return;
      }

      const result = await DB.addUser({ nama, username, password, role: "peminjam", instansi, no_hp });
      if (result && result.success) {
        await Swal.fire({ title: "Berhasil", text: "Registrasi berhasil! Silakan login.", icon: "success" });
        this.navigate("login");
      } else {
        errEl.style.display = "block";
        errEl.textContent = result?.message || 'Registrasi gagal. Coba lagi.';
        btn.disabled = false; btn.textContent = 'Daftar';
      }
    });
  },

  // ======== DASHBOARD ========
  renderDashboard() {
    const session = DB.getSession();
    if (!session) {
      this.navigate("login");
      return;
    }

    const app = document.getElementById("app");
    app.innerHTML = `
            <div class="dashboard-layout">
                <aside class="sidebar" id="sidebar">
                    <div class="sidebar-header">
                        <h3>⚓ SI Phinisi</h3>
                        <button class="sidebar-close" id="sidebarClose">✕</button>
                    </div>
                    <div class="sidebar-user">
                        <div class="user-avatar">${session.nama.charAt(0).toUpperCase()}</div>
                        <div class="user-info">
                            <strong>${session.nama}</strong>
                            <span class="role-badge role-${session.role}">${DB.getRoleLabel(session.role)}</span>
                        </div>
                    </div>
                    <nav class="sidebar-nav">
                        <a href="#dashboard" class="sidebar-link active">📊 Dashboard</a>
                        ${
                          session.role === "peminjam"
                            ? `
                            <a href="#jadwal" class="sidebar-link">📅 Jadwal Kapal</a>
                        `
                            : ""
                        }
                        ${
                          session.role === "admin"
                            ? `
                            <a href="#jadwal" class="sidebar-link">📅 Jadwal Kapal</a>
                        `
                            : ""
                        }
                        ${
                          session.role === "pengelola"
                            ? `
                            <a href="#jadwal" class="sidebar-link">📅 Jadwal Kapal</a>
                        `
                            : ""
                        }
                        <a href="#home" class="sidebar-link">🏠 Beranda</a>
                    </nav>
                    <div class="sidebar-footer">
                        <button class="btn btn-danger btn-full btn-sm" id="sidebarLogout">🚪 Keluar</button>
                    </div>
                </aside>
                <main class="dashboard-main">
                    <div class="dashboard-topbar">
                        <button class="mobile-menu-btn" id="dashMenuBtn">☰</button>
                        <h2 class="topbar-title">Dashboard ${DB.getRoleLabel(session.role)}</h2>
                        <div class="topbar-right">
                            <div class="notif-wrapper" id="dashNotifWrapper">
                                <button class="nav-notif-btn" id="dashNotifBtn">🔔 <span id="notifBadge"></span></button>
                                <div class="notif-dropdown" id="dashNotifDropdown" style="display:none">
                                    <div id="dashNotifPanel"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="dashboard-content" id="dashboardContent"></div>
                </main>
            </div>
        `;

    const contentEl = document.getElementById("dashboardContent");

    // Render role-specific dashboard
    switch (session.role) {
      case "peminjam":
        Dashboard.renderPeminjam(contentEl);
        break;
      case "admin":
        Dashboard.renderAdmin(contentEl);
        break;
      case "walikota":
        Dashboard.renderWalikota(contentEl);
        break;
      case "pimpinan":
        Dashboard.renderPimpinan(contentEl);
        break;
      case "kabid":
        Dashboard.renderKabid(contentEl);
        break;
      case "pengelola":
        Dashboard.renderPengelola(contentEl);
        break;
    }

    Notifications.renderBadge("notifBadge");

    // Sidebar toggle
    document.getElementById("dashMenuBtn")?.addEventListener("click", () => {
      document.getElementById("sidebar")?.classList.toggle("show");
    });
    document.getElementById("sidebarClose")?.addEventListener("click", () => {
      document.getElementById("sidebar")?.classList.remove("show");
    });
    document.getElementById("sidebarLogout")?.addEventListener("click", async () => {
      await DB.logout();
      this.navigate("home");
    });

    // Dashboard notifications
    document.getElementById("dashNotifBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const dd = document.getElementById("dashNotifDropdown");
      const isVisible = dd.style.display !== "none";
      dd.style.display = isVisible ? "none" : "block";
      if (!isVisible) Notifications.renderPanel("dashNotifPanel");
    });
    document.addEventListener("click", (e) => {
      const wrapper = document.getElementById("dashNotifWrapper");
      if (wrapper && !wrapper.contains(e.target)) {
        const dd = document.getElementById("dashNotifDropdown");
        if (dd) dd.style.display = "none";
      }
    });
  },
};

// Make App globally accessible
window.App = App;

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
