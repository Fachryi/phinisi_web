// ============================================================
// DASHBOARD MODULE - All Role Dashboards (Async PHP API version)
// Sistem Informasi Peminjaman Kapal Phinisi
// ============================================================

import DB from "./data.js";
import Calendar from "./calendar.js";
import Notifications from "./notifications.js";

const Dashboard = {

  // ======== COMPONENT: LAPORAN HARIAN ========
  async renderLaporanHarianComponent(containerEl) {
    const allPermohonan = await DB.getPermohonan();
    
    containerEl.innerHTML = `
        <div class="report-summary mt-10">
            <div class="report-card"><h4>Total Peminjaman</h4><p class="report-num" id="repTotal">0</p></div>
            <div class="report-card"><h4>Diterima (Disetujui/Selesai)</h4><p class="report-num text-success" id="repApproved">0</p></div>
            <div class="report-card"><h4>Ditolak</h4><p class="report-num text-danger" id="repRejected">0</p></div>
            <div class="report-card"><h4>Dalam Proses</h4><p class="report-num text-warning" id="repPending">0</p></div>
        </div>
        <div class="report-filter-bar mt-20">
            <div class="filter-item">
                <label>Pilih Tanggal Mulai</label>
                <input type="date" id="repDateStart" class="form-control">
            </div>
            <div class="filter-item">
                <label>Pilih Tanggal Selesai</label>
                <input type="date" id="repDateEnd" class="form-control">
            </div>
            <div class="filter-item">
                <label>Filter Status</label>
                <select id="repStatus" class="form-select">
                    <option value="">Semua Status</option>
                    <option value="diterima">Diterima</option>
                    <option value="ditolak">Ditolak</option>
                    <option value="proses">Dalam Proses</option>
                </select>
            </div>
            <div class="filter-actions">
                <button class="btn btn-primary" id="repBtnFilter">🔍 Filter</button>
                <button class="btn btn-outline" id="repBtnReset">🔄 Reset</button>
                <button class="btn btn-success" id="repBtnDownloadPDF">📄 Unduh PDF</button>
            </div>
        </div>
        <div class="table-responsive mt-15">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 50px;">No</th>
                        <th>Nama Instansi</th>
                        <th>Tanggal Masuk</th>
                        <th>Tanggal Keluar</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="repTableBody">
                    <!-- Dynamic -->
                </tbody>
            </table>
        </div>
    `;

    const tbody = document.getElementById("repTableBody");
    const inputStart = document.getElementById("repDateStart");
    const inputEnd = document.getElementById("repDateEnd");
    const selectStatus = document.getElementById("repStatus");

    // Populate data
    const updateReportTable = () => {
      const startVal = inputStart.value;
      const endVal = inputEnd.value;
      const statusVal = selectStatus.value;

      // Filter permohonan
      let filtered = allPermohonan;

      if (startVal) {
        filtered = filtered.filter(p => new Date(p.tanggal_mulai) >= new Date(startVal));
      }
      if (endVal) {
        filtered = filtered.filter(p => new Date(p.tanggal_selesai) <= new Date(endVal));
      }
      if (statusVal) {
        filtered = filtered.filter(p => {
          const isDiterima = ["disetujui", "selesai"].includes(p.status);
          const isDitolak = p.status === "ditolak";
          const isPending = !isDiterima && !isDitolak;
          if (statusVal === "diterima") return isDiterima;
          if (statusVal === "ditolak") return isDitolak;
          if (statusVal === "proses") return isPending;
          return true;
        });
      }

      // Sort by newest
      filtered.sort((a, b) => new Date(b.tanggal_pengajuan) - new Date(a.tanggal_pengajuan));

      // Update counters
      const total = filtered.length;
      const accepted = filtered.filter(p => ["disetujui", "selesai"].includes(p.status)).length;
      const rejected = filtered.filter(p => p.status === "ditolak").length;
      const pending = total - accepted - rejected;

      document.getElementById("repTotal").textContent = total;
      document.getElementById("repApproved").textContent = accepted;
      document.getElementById("repRejected").textContent = rejected;
      document.getElementById("repPending").textContent = pending;

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Tidak ada data untuk filter yang dipilih</td></tr>';
        return filtered;
      }

      tbody.innerHTML = filtered.map((p, idx) => {
        let statusText = "Dalam Proses";
        let color = "#D97706";
        let bg = "#FEF3C7";
        if (p.status === "disetujui" || p.status === "selesai") {
          statusText = "Diterima";
          color = "#059669";
          bg = "#D1FAE5";
        } else if (p.status === "ditolak") {
          statusText = "Ditolak";
          color = "#DC2626";
          bg = "#FEE2E2";
        }

        return `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${p.pemohon_instansi || "-"}</strong></td>
            <td>${p.tanggal_mulai}</td>
            <td>${p.tanggal_selesai}</td>
            <td><span class="status-badge" style="background:${bg};color:${color}">${statusText}</span></td>
          </tr>
        `;
      }).join("");

      return filtered;
    };

    let currentFilteredData = updateReportTable();

    document.getElementById("repBtnFilter").addEventListener("click", () => {
      currentFilteredData = updateReportTable();
    });

    document.getElementById("repBtnReset").addEventListener("click", () => {
      inputStart.value = "";
      inputEnd.value = "";
      selectStatus.value = "";
      currentFilteredData = updateReportTable();
    });

    document.getElementById("repBtnDownloadPDF").addEventListener("click", async () => {
      try {
        if (currentFilteredData.length === 0) {
          await Swal.fire({ title: "Informasi", text: "Tidak ada data untuk diunduh.", icon: "info" });
          return;
        }

        const { jsPDF } = window.jspdf;
        if (!jsPDF) {
          throw new Error("Pustaka jsPDF gagal dimuat. Harap periksa koneksi internet Anda.");
        }
        const doc = new jsPDF();

        // ============================================================
        // KOP SURAT RESMI (LETTERHEAD)
        // ============================================================

        // 1. Gambar Logo dari file
        try {
          const img = new Image();
          img.src = "./assets/logo_dispar.png"; // Path ke gambar logo
          
          // Memuat gambar secara asynchronous
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = () => reject(new Error("Gagal memuat logo. Pastikan ada file logo_dispar.png di folder assets."));
          });

          // Menambahkan logo ke PDF (format, X, Y, lebar, tinggi)
          doc.addImage(img, "PNG", 14, 12, 22, 22);
        } catch (e) {
          console.warn("Logo kustom tidak ditemukan atau gagal dimuat, abaikan logo.", e);
          // Opsi fallback jika logo gagal dimuat bisa ditulis di sini
        }

        // Teks Kop Surat di sebelah kanan Logo (Mulai X = 42)
        doc.setTextColor(30, 41, 59); // Slate-800
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text("PEMERINTAH KOTA MAKASSAR", 42, 18);

        doc.setTextColor(12, 74, 110); // Deep Blue
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("DINAS PARIWISATA KOTA MAKASSAR", 42, 24);

        doc.setTextColor(71, 85, 105); // Slate-600
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("Jl. Andi Pangerang Pettarani, Makassar | Telp: (0411) 123-4567 | KP. 90222", 42, 29);
        doc.text("Email: pariwisata@makassarkota.go.id | Web: https://pariwisata.makassarkota.go.id", 42, 33);

        // Garis Kop Surat Ganda (Garis tebal dan tipis pembatas)
        doc.setDrawColor(15, 23, 42); // Dark slate
        doc.setLineWidth(1.5);
        doc.line(14, 37, 196, 37); // Garis atas (tebal)
        doc.setLineWidth(0.5);
        doc.line(14, 39, 196, 39); // Garis bawah (tipis)

        // ============================================================
        // JUDUL LAPORAN & RENTANG TANGGAL
        // ============================================================
        doc.setTextColor(30, 41, 59);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text("LAPORAN HARIAN PEMINJAMAN KAPAL PHINISI", 105, 48, { align: "center" });

        // Add filter information if applied
        let subtitle = "Periode Laporan: Semua Data";
        if (inputStart.value && inputEnd.value) {
          subtitle = `Periode: ${inputStart.value} s/d ${inputEnd.value}`;
        } else if (inputStart.value) {
          subtitle = `Mulai dari: ${inputStart.value}`;
        } else if (inputEnd.value) {
          subtitle = `Hingga: ${inputEnd.value}`;
        }
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(subtitle, 105, 54, { align: "center" });

        // Table data
        const headers = [["No", "Nama Instansi", "Tanggal Masuk", "Tanggal Keluar", "Status"]];
        const rows = currentFilteredData.map((p, idx) => {
          let statusText = "Dalam Proses";
          if (p.status === "disetujui" || p.status === "selesai") {
            statusText = "Diterima";
          } else if (p.status === "ditolak") {
            statusText = "Ditolak";
          }
          return [
            idx + 1,
            p.pemohon_instansi || "-",
            p.tanggal_mulai,
            p.tanggal_selesai,
            statusText
          ];
        });

        if (typeof doc.autoTable !== "function") {
          throw new Error("Metode autoTable tidak ditemukan. Harap pastikan plugin jspdf-autotable terpasang dengan benar.");
        }

        doc.autoTable({
          head: headers,
          body: rows,
          startY: 60,
          theme: 'striped',
          headStyles: { fillColor: [12, 74, 110], halign: 'center' }, // Deep ocean blue
          columnStyles: {
            0: { halign: 'center', cellWidth: 15 },
            2: { halign: 'center' },
            3: { halign: 'center' },
            4: { halign: 'center' }
          },
          styles: { fontSize: 10, cellPadding: 3 },
        });

        // Footer
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          doc.setPage(i);
          doc.setFontSize(9);
          doc.setTextColor(150);
          doc.text(`Unduh pada: ${new Date().toLocaleString('id-ID')}`, 14, doc.internal.pageSize.height - 10);
          doc.text(`Halaman ${i} dari ${totalPages}`, doc.internal.pageSize.width - 30, doc.internal.pageSize.height - 10);
        }

        doc.save(`Laporan_Peminjaman_Phinisi_${new Date().toISOString().split('T')[0]}.pdf`);
      } catch (err) {
        console.error("PDF Download Error: ", err);
        await Swal.fire({ title: "Error", text: "Gagal mengunduh PDF: " + err.message, icon: "error" });
      }
    });
  },

  // ======== PEMINJAM DASHBOARD ========
  async renderPeminjam(contentEl) {
    contentEl.innerHTML = '<div class="dash-loading">⏳ Memuat dashboard...</div>';
    const session = DB.getSession();
    const myPermohonan = await DB.getPermohonanByUser(session.id);
    const pending = myPermohonan.filter((p) => !["selesai", "ditolak"].includes(p.status)).length;
    const approved = myPermohonan.filter((p) => p.status === "disetujui" || p.status === "selesai").length;
    const today = new Date().toISOString().split("T")[0];

    contentEl.innerHTML = `
            <div class="dashboard-welcome">
                <h2>Selamat Datang, ${session.nama}</h2>
                <p>Dashboard Peminjam - ${session.instansi}</p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon" style="background:#E0F2FE;color:#0EA5E9">📋</div>
                    <div class="stat-info"><h3>${myPermohonan.length}</h3><p>Total Permohonan</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#EDE9FE;color:#7C3AED">⏳</div>
                    <div class="stat-info"><h3>${pending}</h3><p>Dalam Proses</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#D1FAE5;color:#059669">✅</div>
                    <div class="stat-info"><h3>${approved}</h3><p>Disetujui</p></div>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="dash-section">
                    <div class="section-header"><h3>📅 Kalender Ketersediaan Kapal</h3></div>
                    <div id="peminjamCalendar"></div>
                </div>
                <div class="dash-section">
                    <div class="section-header"><h3>📝 Ajukan Peminjaman Baru</h3></div>
                    <form id="formPeminjaman" class="form-peminjaman">
                        <div class="form-group">
                            <label>Tanggal Mulai</label>
                            <input type="date" id="tglMulai" required min="${today}">
                        </div>
                        <div class="form-group">
                            <label>Tanggal Selesai</label>
                            <input type="date" id="tglSelesai" required min="${today}">
                        </div>
                        <div class="form-group">
                            <label>Tujuan Kegiatan</label>
                            <textarea id="tujuanKegiatan" rows="3" required placeholder="Jelaskan tujuan peminjaman kapal..."></textarea>
                        </div>
                        <div class="form-group">
                            <label>Pilihan Kapal</label>
                            <select id="pilihanKapal" required>
                                <option value="">-- Pilih Kapal --</option>
                                <option value="ADAMA">Kapal Adama</option>
                                <option value="TUNGGUMA">Kapal Tungguma</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Jumlah Peserta <span class="tip-icon" data-tip="Maksimal 75 orang">ⓘ</span></label>
                            <input type="number" id="jumlahPeserta" required min="1" max="75" placeholder="Masukkan jumlah peserta">
                            <small class="form-hint">Maksimal 75 orang</small>
                        </div>
                        <div class="form-group mb-15">
                            <label class="form-label" for="fileSurat">Upload Surat Permohonan (PDF)</label>
                            <input type="file" id="fileSurat" accept=".pdf">
                            <small class="form-hint">Format: PDF, Maks: 5MB</small>
                        </div>
                        <div id="dateWarning" class="alert alert-warning" style="display:none"></div>
                        <button type="submit" id="btnAjukan" class="btn btn-primary btn-full">
                            <span>⚓</span> Ajukan Peminjaman
                        </button>
                    </form>
                </div>
            </div>

            <div class="dash-section full-width">
                <div class="section-header"><h3>📊 Riwayat Permohonan</h3></div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr><th>No</th><th>Tanggal Pengajuan</th><th>Periode</th><th>Tujuan</th><th>Status</th><th>Aksi</th></tr>
                        </thead>
                        <tbody id="riwayatBody"></tbody>
                    </table>
                </div>
            </div>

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

            <!-- Modal Edit -->
            <div id="modalEdit" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Edit Permohonan</h3>
                        <button class="modal-close" onclick="document.getElementById('modalEdit').style.display='none'">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="formEditPeminjaman" class="form-peminjaman">
                            <input type="hidden" id="editId">
                            <div class="form-group">
                                <label>Tanggal Mulai</label>
                                <input type="date" id="editTglMulai" required>
                            </div>
                            <div class="form-group">
                                <label>Tanggal Selesai</label>
                                <input type="date" id="editTglSelesai" required>
                            </div>
                            <div class="form-group">
                                <label>Tujuan Kegiatan</label>
                                <textarea id="editTujuanKegiatan" rows="3" required></textarea>
                            </div>
                            <div class="form-group">
                                <label>Pilihan Kapal</label>
                                <select id="editPilihanKapal" required>
                                    <option value="">-- Pilih Kapal --</option>
                                    <option value="ADAMA">Kapal Adama</option>
                                    <option value="TUNGGUMA">Kapal Tungguma</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Jumlah Peserta <span class="tip-icon" data-tip="Maksimal 75 orang">ⓘ</span></label>
                                <input type="number" id="editJumlahPeserta" required min="1" max="75">
                                <small class="form-hint">Maksimal 75 orang</small>
                            </div>
                            <div class="form-group mb-15">
                                <label>Upload Surat Permohonan (Biarkan kosong jika tidak diubah)</label>
                                <input type="file" id="editFileSurat" accept=".pdf">
                                <small class="form-hint">Format: PDF, Maks: 5MB</small>
                            </div>
                            <button type="submit" id="btnSimpanEdit" class="btn btn-primary btn-full">
                                💾 Simpan Perubahan
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        `;

    const renderCal = (start, end) => {
      Calendar.render("peminjamCalendar", {
        selectable: true,
        selectedStart: start,
        selectedEnd: end,
        onSelect: (dateStr) => {
          const tglMulai = document.getElementById("tglMulai");
          const tglSelesai = document.getElementById("tglSelesai");

          if (tglMulai.value && tglSelesai.value) {
            tglMulai.value = dateStr;
            tglSelesai.value = "";
          } else if (tglMulai.value) {
            if (dateStr < tglMulai.value) {
              tglSelesai.value = tglMulai.value;
              tglMulai.value = dateStr;
            } else {
              tglSelesai.value = dateStr;
            }
          } else {
            tglMulai.value = dateStr;
          }

          tglMulai.dispatchEvent(new Event("change"));
          tglSelesai.dispatchEvent(new Event("change"));

          renderCal(tglMulai.value, tglSelesai.value);
        },
        onBookedClick: (id) => Dashboard.showDetail(id),
      });
    };

    renderCal(document.getElementById("tglMulai")?.value, document.getElementById("tglSelesai")?.value);

    this._renderRiwayatPeminjam(myPermohonan);
    this._bindFormPeminjaman(session);
  },

  _renderRiwayatPeminjam(list) {
    const tbody = document.getElementById("riwayatBody");
    if (!tbody) return;
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center">Belum ada permohonan</td></tr>';
      return;
    }
    tbody.innerHTML = list
      .sort((a, b) => new Date(b.tanggal_pengajuan) - new Date(a.tanggal_pengajuan))
      .map((p, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${p.tanggal_pengajuan}</td>
                <td>${p.tanggal_mulai} s/d ${p.tanggal_selesai}</td>
                <td>${(p.tujuan_kegiatan || '').substring(0, 50)}...</td>
                <td><span class="status-badge" style="background:${DB.getStatusBg(p.status)};color:${DB.getStatusColor(p.status)}">${DB.getStatusLabel(p.status)}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline" onclick="Dashboard.showDetail(${p.id})">Detail</button>
                    ${p.status === 'verifikasi_admin' ? `<button class="btn btn-sm btn-primary" onclick="Dashboard.openEditPermohonan(${p.id})">Edit</button>` : ''}
                </td>
            </tr>
        `)
      .join("");
  },

  _bindFormPeminjaman(session) {
    const form = document.getElementById("formPeminjaman");
    const tglMulai = document.getElementById("tglMulai");
    const tglSelesai = document.getElementById("tglSelesai");
    const warning = document.getElementById("dateWarning");

    const pilihanKapal = document.getElementById("pilihanKapal");

    const checkAvailability = async () => {
      if (tglMulai.value && tglSelesai.value) {
        if (new Date(tglSelesai.value) < new Date(tglMulai.value)) {
          warning.style.display = "block";
          warning.textContent = "⚠️ Tanggal selesai harus setelah tanggal mulai";
          return false;
        }
        const kapal = pilihanKapal?.value || '';
        if (!kapal) {
          warning.style.display = "none";
          return true;
        }
        const available = await DB.isDateAvailable(tglMulai.value, tglSelesai.value, kapal);
        if (!available) {
          warning.style.display = "block";
          warning.textContent = `⚠️ Kapal ${kapal === 'ADAMA' ? 'Adama' : 'Tungguma'} sudah dipesan di tanggal tersebut. Silakan pilih kapal lain atau tanggal lain.`;
          return false;
        }
        warning.style.display = "none";
        return true;
      }
      return true;
    };

    tglMulai?.addEventListener("change", checkAvailability);
    tglSelesai?.addEventListener("change", checkAvailability);
    pilihanKapal?.addEventListener("change", checkAvailability);

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const tglMulai = document.getElementById("tglMulai");
      const tglSelesai = document.getElementById("tglSelesai");
      const tujuan = document.getElementById("tujuanKegiatan").value.trim();
      const kapal = document.getElementById("pilihanKapal").value;
      const peserta = document.getElementById("jumlahPeserta").value;
      const btn = document.getElementById("btnAjukan");

      if (!(await checkAvailability())) return;

      if (!tujuan.trim()) { await Swal.fire({ title: "Informasi", text: "Tujuan kegiatan harus diisi", icon: "info" }); return; }
      if (!kapal) { await Swal.fire({ title: "Informasi", text: "Pilihan kapal harus diisi", icon: "info" }); return; }
      if (!peserta) { await Swal.fire({ title: "Informasi", text: "Jumlah peserta harus diisi", icon: "info" }); return; }
      if (parseInt(peserta) > 75) { await Swal.fire({ title: "Gagal", text: "Jumlah peserta maksimal 75 orang", icon: "error" }); return; }

      btn.disabled = true;
      btn.textContent = "⏳ Mengajukan...";

      const formData = new FormData();
      formData.append("tanggal_mulai", tglMulai.value);
      formData.append("tanggal_selesai", tglSelesai.value);
      formData.append("tujuan_kegiatan", tujuan);
      formData.append("nama_kapal", kapal);
      formData.append("jumlah_peserta", peserta);

      const fileSurat = document.getElementById("fileSurat").files[0];
      if (fileSurat) {
        formData.append("file_surat", fileSurat);
      }

      const result = await DB.addPermohonan(formData);

      if (result) {
        await Swal.fire({ title: "Berhasil", text: "Permohonan berhasil diajukan! Menunggu verifikasi Admin.", icon: "success" });
        await this.renderPeminjam(document.getElementById("dashboardContent"));
        Notifications.renderBadge("notifBadge");
      } else {
        await Swal.fire({ title: "Gagal", text: "Gagal mengajukan permohonan. Coba lagi.", icon: "error" });
        btn.disabled = false;
        btn.textContent = "⚓ Ajukan Peminjaman";
      }
    });

    const formEdit = document.getElementById("formEditPeminjaman");
    formEdit?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("editId").value;
      const tglMulai = document.getElementById("editTglMulai").value;
      const tglSelesai = document.getElementById("editTglSelesai").value;
      const tujuan = document.getElementById("editTujuanKegiatan").value.trim();
      const kapal = document.getElementById("editPilihanKapal").value;
      const peserta = document.getElementById("editJumlahPeserta").value;
      const btn = document.getElementById("btnSimpanEdit");

      if (!tujuan.trim()) { await Swal.fire({ title: "Informasi", text: "Tujuan kegiatan harus diisi", icon: "info" }); return; }
      if (!kapal) { await Swal.fire({ title: "Informasi", text: "Pilihan kapal harus diisi", icon: "info" }); return; }
      if (!peserta) { await Swal.fire({ title: "Informasi", text: "Jumlah peserta harus diisi", icon: "info" }); return; }
      if (parseInt(peserta) > 75) { await Swal.fire({ title: "Gagal", text: "Jumlah peserta maksimal 75 orang", icon: "error" }); return; }

      btn.disabled = true;
      btn.textContent = "⏳ Menyimpan...";

      const formData = new FormData();
      formData.append("id", id);
      formData.append("tanggal_mulai", tglMulai);
      formData.append("tanggal_selesai", tglSelesai);
      formData.append("tujuan_kegiatan", tujuan);
      formData.append("nama_kapal", kapal);
      formData.append("jumlah_peserta", peserta);

      const fileSurat = document.getElementById("editFileSurat").files[0];
      if (fileSurat) {
        formData.append("file_surat", fileSurat);
      }

      const result = await DB.addPermohonan(formData);

      if (result) {
        document.getElementById('modalEdit').style.display = 'none';
        await Swal.fire({ title: "Berhasil", text: "Permohonan berhasil diperbarui!", icon: "success" });
        await this.renderPeminjam(document.getElementById("dashboardContent"));
      } else {
        await Swal.fire({ title: "Gagal", text: "Gagal menyimpan perubahan. Coba lagi.", icon: "error" });
        btn.disabled = false;
        btn.textContent = "💾 Simpan Perubahan";
      }
    });
  },

  async openEditPermohonan(id) {
    const p = await DB.getPermohonanById(id);
    if (!p) return;

    document.getElementById("editId").value = p.id;
    document.getElementById("editTglMulai").value = p.tanggal_mulai;
    document.getElementById("editTglSelesai").value = p.tanggal_selesai;
    document.getElementById("editTujuanKegiatan").value = p.tujuan_kegiatan;
    document.getElementById("editPilihanKapal").value = p.nama_kapal || "";
    document.getElementById("editJumlahPeserta").value = p.jumlah_peserta || "";
    document.getElementById("editFileSurat").value = "";

    document.getElementById("modalEdit").style.display = "flex";
  },

  async showDetail(pmhId) {
    const p = await DB.getPermohonanById(pmhId);
    if (!p) return;
    const disposisi = await DB.getDisposisiByPermohonan(pmhId);
    const laporan = await DB.getLaporanByPermohonan(pmhId);

    const modal = document.getElementById("modalDetail");
    const body = document.getElementById("modalBody");

    let html = `
            <div class="detail-grid">
                <div class="detail-item"><strong>Pemohon:</strong> ${p.pemohon_nama || "-"}</div>
                <div class="detail-item"><strong>Instansi:</strong> ${p.pemohon_instansi || "-"}</div>
                <div class="detail-item"><strong>Tanggal Pengajuan:</strong> ${p.tanggal_pengajuan}</div>
                <div class="detail-item"><strong>Periode:</strong> ${p.tanggal_mulai} s/d ${p.tanggal_selesai}</div>
                <div class="detail-item"><strong>Kapal:</strong> ${p.nama_kapal || "Belum Ditentukan"}</div>
                <div class="detail-item"><strong>Jumlah Peserta:</strong> ${p.jumlah_peserta ? p.jumlah_peserta + " Orang" : "-"}</div>
                <div class="detail-item"><strong>PIC:</strong> ${p.pic || "-"}</div>
                <div class="detail-item full"><strong>Tujuan:</strong> ${p.tujuan_kegiatan}</div>
                <div class="detail-item"><strong>Status:</strong> <span class="status-badge" style="background:${DB.getStatusBg(p.status)};color:${DB.getStatusColor(p.status)}">${DB.getStatusLabel(p.status)}</span></div>
                <div class="detail-item"><strong>File Surat:</strong> ${p.file_surat ? `<a href="./backend/api/download.php?file=${p.file_surat}" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none;">📄 Lihat File</a>` : "-"}</div>
            </div>

            <h4 class="mt-20">📋 Progress Disposisi</h4>
            <div class="timeline">`;

    const stages = [
      { key: "verifikasi_admin",   label: "Verifikasi Admin",   icon: "📋", role: "admin"    },
      { key: "disposisi_walikota", label: "Disposisi Wali Kota", icon: "🏛️", role: "walikota" },
      { key: "proses_dinas",       label: "Proses Dinas",        icon: "🏢", role: "pimpinan" },
      { key: "validasi_kabid",     label: "Validasi Kabid",      icon: "✔️",  role: "kabid"   },
      { key: "disetujui",          label: "Disetujui",           icon: "✅",  role: null       },
      { key: "selesai",            label: "Selesai",             icon: "🏁",  role: null       },
    ];

    const statusOrder = ["verifikasi_admin", "disposisi_walikota", "proses_dinas", "validasi_kabid", "disetujui", "selesai"];
    const currentIdx = statusOrder.indexOf(p.status);

    stages.forEach((s, i) => {
      const done  = i < currentIdx || (p.status === "selesai" && i <= currentIdx);
      const active = i === currentIdx && p.status !== "ditolak";
      const relDisposisi = disposisi.filter((d) => d.role_pemberi === s.role);
      html += `
                <div class="timeline-item ${done ? "done" : ""} ${active ? "active" : ""}">
                    <div class="timeline-dot">${done ? "✓" : s.icon}</div>
                    <div class="timeline-content">
                        <strong>${s.label}</strong>
                        ${relDisposisi.map((d) => `<p class="timeline-note">"${d.catatan}" - ${d.tanggal}</p>`).join("")}
                    </div>
                </div>`;
    });

    if (p.status === "ditolak") {
      html += `<div class="timeline-item rejected"><div class="timeline-dot">❌</div><div class="timeline-content"><strong>Ditolak</strong>${p.catatan ? `<p class="timeline-note">${p.catatan}</p>` : ""}</div></div>`;
    }

    html += "</div>";

    if (laporan) {
      html += `
                <h4 class="mt-20">📝 Laporan Kegiatan</h4>
                <div class="laporan-box">
                    <p>${laporan.laporan_kegiatan}</p>
                    <small>Tanggal Laporan: ${laporan.tanggal_laporan}</small>
                </div>`;
    }

    body.innerHTML = html;
    modal.style.display = "flex";

    document.getElementById("closeModal")?.addEventListener("click", () => { modal.style.display = "none"; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.style.display = "none"; });
  },

  // ======== ADMIN DASHBOARD ========
  async renderAdmin(contentEl) {
    contentEl.innerHTML = '<div class="dash-loading">⏳ Memuat dashboard...</div>';
    const allPermohonan = await DB.getPermohonan();
    const allUsers = await DB.getUsers();
    const allPics = await DB.getPics();
    const pending  = allPermohonan.filter((p) => p.status === "verifikasi_admin").length;
    const total    = allPermohonan.length;
    const approved = allPermohonan.filter((p) => ["disetujui", "selesai"].includes(p.status)).length;

    contentEl.innerHTML = `
            <div class="dashboard-welcome">
                <h2>Dashboard Admin</h2>
                <p>Dinas Pariwisata Kota Makassar</p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon" style="background:#FEF3C7;color:#D97706">⏳</div>
                    <div class="stat-info"><h3>${pending}</h3><p>Menunggu Verifikasi</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#E0F2FE;color:#0EA5E9">📋</div>
                    <div class="stat-info"><h3>${total}</h3><p>Total Permohonan</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#D1FAE5;color:#059669">✅</div>
                    <div class="stat-info"><h3>${approved}</h3><p>Disetujui</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#F3E8FF;color:#7C3AED">👥</div>
                    <div class="stat-info"><h3>${allUsers.length}</h3><p>Total Pengguna</p></div>
                </div>
            </div>

            <div class="admin-tabs">
                <button class="tab-btn active" data-tab="permohonan">📋 Permohonan</button>
                <button class="tab-btn" data-tab="pengguna">👥 Pengguna</button>
                <button class="tab-btn" data-tab="pic">⚓ Kelola PIC</button>
                <button class="tab-btn" data-tab="laporan">📊 Laporan</button>
            </div>

            <div id="tabPermohonan" class="tab-content active">
                <div class="section-header">
                    <h3>Daftar Permohonan</h3>
                    <div class="filter-group">
                        <select id="filterStatus" class="form-select">
                            <option value="">Semua Status</option>
                            <option value="verifikasi_admin">Menunggu Verifikasi</option>
                            <option value="disposisi_walikota">Disposisi Wali Kota</option>
                            <option value="proses_dinas">Proses Dinas</option>
                            <option value="validasi_kabid">Validasi Kabid</option>
                            <option value="disetujui">Disetujui</option>
                            <option value="ditolak">Ditolak</option>
                            <option value="selesai">Selesai</option>
                        </select>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr><th>No</th><th>Pemohon</th><th>Instansi</th><th>Periode</th><th>Status</th><th>Aksi</th></tr>
                        </thead>
                        <tbody id="adminPermohonanBody"></tbody>
                    </table>
                </div>
            </div>

            <div id="tabPengguna" class="tab-content" style="display:none">
                <div class="section-header"><h3>Kelola Pengguna</h3></div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead><tr><th>No</th><th>Nama</th><th>Username</th><th>Role</th><th>Instansi</th><th>No HP</th></tr></thead>
                        <tbody id="adminPenggunaBody"></tbody>
                    </table>
                </div>
            </div>

            <div id="tabPic" class="tab-content" style="display:none">
                <div class="section-header">
                    <h3>Kelola Data PIC Kapal</h3>
                    <button class="btn btn-sm btn-primary" onclick="document.getElementById('modalAddPic').style.display='flex'">+ Tambah PIC</button>
                </div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead><tr><th>No</th><th>Nama PIC</th><th>Ditambahkan</th><th>Aksi</th></tr></thead>
                        <tbody id="adminPicBody"></tbody>
                    </table>
                </div>
            </div>

            <!-- Modal Add PIC -->
            <div id="modalAddPic" class="modal" style="display:none">
                <div class="modal-content" style="max-width: 400px;">
                    <div class="modal-header"><h3>Tambah PIC Baru</h3><button class="modal-close" onclick="document.getElementById('modalAddPic').style.display='none'">&times;</button></div>
                    <div class="modal-body">
                        <div class="form-group">
                            <label>Nama PIC / Pengelola</label>
                            <input type="text" id="newPicName" class="form-control" placeholder="Masukkan nama PIC">
                        </div>
                        <button class="btn btn-primary btn-full mt-15" onclick="Dashboard.addAdminPIC()">Simpan</button>
                    </div>
                </div>
            </div>

            <div id="tabLaporan" class="tab-content" style="display:none">
                <div class="section-header"><h3>Laporan Peminjaman</h3></div>
                <div id="adminReportContainer"></div>
                <div id="adminCalendar" class="mt-20"></div>
            </div>

            <!-- Modal Detail -->
            <div id="modalDetail" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header"><h3>Detail Permohonan</h3><button class="modal-close" id="closeModal">&times;</button></div>
                    <div id="modalBody" class="modal-body"></div>
                </div>
            </div>
        `;

    this._renderAdminPermohonan(allPermohonan);
    this._renderAdminPengguna(allUsers);
    this._renderAdminPIC(allPics);
    Calendar.render("adminCalendar", { onBookedClick: (id) => Dashboard.showDetail(id) });
    await this.renderLaporanHarianComponent(document.getElementById("adminReportContainer"));
    this._bindAdminTabs();
    this._bindAdminFilter(allPermohonan);
  },

  _renderAdminPermohonan(list, filter = "") {
    const filtered = filter ? list.filter((p) => p.status === filter) : list;
    const tbody = document.getElementById("adminPermohonanBody");
    if (!tbody) return;
    tbody.innerHTML = filtered
      .sort((a, b) => new Date(b.tanggal_pengajuan) - new Date(a.tanggal_pengajuan))
      .map((p, i) => {
        const canVerify = p.status === "verifikasi_admin";
        return `
                <tr>
                    <td>${i + 1}</td>
                    <td>${p.pemohon_nama || "-"}</td>
                    <td>${p.pemohon_instansi || "-"}</td>
                    <td>${p.tanggal_mulai} s/d ${p.tanggal_selesai}</td>
                    <td><span class="status-badge" style="background:${DB.getStatusBg(p.status)};color:${DB.getStatusColor(p.status)}">${DB.getStatusLabel(p.status)}</span></td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="Dashboard.showDetail(${p.id})">Detail</button>
                        ${canVerify ? `
                            <button class="btn btn-sm btn-primary" onclick="Dashboard.adminVerify(${p.id})">Verifikasi</button>
                            <button class="btn btn-sm btn-danger" onclick="Dashboard.adminReject(${p.id})">Tolak</button>` : ""}
                    </td>
                </tr>`;
      })
      .join("");
  },

  _renderAdminPengguna(users) {
    const tbody = document.getElementById("adminPenggunaBody");
    if (!tbody) return;
    tbody.innerHTML = users
      .map((u, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${u.nama}</td>
                <td>${u.username}</td>
                <td><span class="role-badge role-${u.role}">${DB.getRoleLabel(u.role)}</span></td>
                <td>${u.instansi}</td>
                <td>${u.no_hp}</td>
            </tr>`)
      .join("");
  },

  _renderAdminPIC(pics) {
    const tbody = document.getElementById("adminPicBody");
    if (!tbody) return;
    tbody.innerHTML = pics
      .map((p, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${p.nama_pic}</td>
                <td>${p.created_at}</td>
                <td><button class="btn btn-sm btn-danger" onclick="Dashboard.deleteAdminPIC(${p.id})">Hapus</button></td>
            </tr>`)
      .join("");
  },

  async addAdminPIC() {
    const name = document.getElementById("newPicName").value.trim();
    if (!name) return await Swal.fire({ title: "Informasi", text: "Nama PIC harus diisi", icon: "info" });
    await DB.addPic({ nama_pic: name });
    document.getElementById("modalAddPic").style.display = "none";
    await Swal.fire({ title: "Berhasil", text: "PIC berhasil ditambahkan", icon: "success" });
    this.renderAdmin(document.getElementById("dashboardContent"));
  },

  async deleteAdminPIC(id) {
    const { isConfirmed } = await Swal.fire({
      title: 'Konfirmasi',
      text: 'Hapus PIC ini?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Lanjutkan',
      cancelButtonText: 'Batal'
    });
    if (!isConfirmed) return;
    await DB.deletePic(id);
    this.renderAdmin(document.getElementById("dashboardContent"));
  },

  _bindAdminTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach((c) => { c.style.display = "none"; c.classList.remove("active"); });
        btn.classList.add("active");
        const tab = document.getElementById("tab" + btn.dataset.tab.charAt(0).toUpperCase() + btn.dataset.tab.slice(1));
        if (tab) { tab.style.display = "block"; tab.classList.add("active"); }
      });
    });
  },

  _bindAdminFilter(allPermohonan) {
    document.getElementById("filterStatus")?.addEventListener("change", (e) => {
      this._renderAdminPermohonan(allPermohonan, e.target.value);
    });
  },

  async adminVerify(pmhId) {
    const { isConfirmed } = await Swal.fire({
      title: 'Konfirmasi',
      text: 'Verifikasi dan teruskan permohonan ini ke Wali Kota?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Lanjutkan',
      cancelButtonText: 'Batal'
    });
    if (!isConfirmed) return;
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "diteruskan",
      catatan: "Dokumen terverifikasi, diteruskan ke Wali Kota",
      new_status: "disposisi_walikota",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Berhasil", text: "Permohonan berhasil diverifikasi dan diteruskan ke Wali Kota", icon: "success" });
    await this.renderAdmin(document.getElementById("dashboardContent"));
  },

  async adminReject(pmhId) {
    const { value: catatan } = await Swal.fire({
      title: 'Input',
      text: 'Masukkan alasan penolakan:',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (!catatan) return;
    
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "ditolak",
      catatan,
      new_status: "ditolak",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Informasi", text: "Permohonan ditolak", icon: "info" });
    await this.renderAdmin(document.getElementById("dashboardContent"));
  },

  // ======== WALI KOTA DASHBOARD ========

  // ======== WALI KOTA DASHBOARD ========
  async renderWalikota(contentEl) {
    contentEl.innerHTML = '<div class="dash-loading">⏳ Memuat dashboard...</div>';
    const [pending, allDisposisi] = await Promise.all([
      DB.getPermohonanByStatus("disposisi_walikota"),
      DB.getDisposisi(),
    ]);
    const walikotaDisposisi = allDisposisi.filter((d) => d.role_pemberi === "walikota");

    contentEl.innerHTML = `
            <div class="dashboard-welcome">
                <h2>Dashboard Wali Kota</h2>
                <p>Pemerintah Kota Makassar</p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon" style="background:#FEF3C7;color:#D97706">📨</div>
                    <div class="stat-info"><h3>${pending.length}</h3><p>Menunggu Disposisi</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#D1FAE5;color:#059669">✅</div>
                    <div class="stat-info"><h3>${walikotaDisposisi.filter((d) => d.keputusan === "disetujui").length}</h3><p>Disetujui</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#FEE2E2;color:#DC2626">❌</div>
                    <div class="stat-info"><h3>${walikotaDisposisi.filter((d) => d.keputusan === "ditolak").length}</h3><p>Ditolak</p></div>
                </div>
            </div>

            <div class="admin-tabs">
                <button class="tab-btn active" data-tab="walidisposisi">📨 Disposisi</button>
                <button class="tab-btn" data-tab="walilaporan">📊 Laporan Harian</button>
            </div>

            <div id="tabWalidisposisi" class="tab-content active">
                <div class="dash-section full-width">
                    <div class="section-header"><h3>📨 Permohonan Menunggu Disposisi</h3></div>
                    ${pending.length === 0 ? '<div class="empty-state"><p>Tidak ada permohonan yang menunggu disposisi</p></div>' : ""}
                    <div class="cards-list" id="walikotaCards"></div>
                </div>

                <div class="dash-section full-width mt-20">
                    <div class="section-header"><h3>📋 Riwayat Disposisi</h3></div>
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead><tr><th>Tanggal</th><th>Pemohon</th><th>Keputusan</th><th>Catatan</th></tr></thead>
                            <tbody id="riwayatDisposisiBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div id="tabWalilaporan" class="tab-content" style="display:none">
                <div class="dash-section full-width">
                    <div class="section-header"><h3>📊 Laporan Harian / Periodik</h3></div>
                    <div id="walikotaReportContainer"></div>
                </div>
            </div>

            <div id="modalDetail" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header"><h3>Detail Permohonan</h3><button class="modal-close" id="closeModal">&times;</button></div>
                    <div id="modalBody" class="modal-body"></div>
                </div>
            </div>
        `;

    const cardsEl = document.getElementById("walikotaCards");
    if (cardsEl && pending.length > 0) {
      cardsEl.innerHTML = pending.map((p) => `
                <div class="permohonan-card">
                    <div class="card-header-info">
                        <h4>${p.pemohon_nama || "-"}</h4>
                        <span class="card-date">${p.tanggal_pengajuan}</span>
                    </div>
                    <p class="card-instansi">${p.pemohon_instansi || "-"}</p>
                    <p class="card-tujuan">${p.tujuan_kegiatan}</p>
                    <p class="card-periode">📅 ${p.tanggal_mulai} s/d ${p.tanggal_selesai}</p>
                    <div class="card-actions">
                        <button class="btn btn-sm btn-outline" onclick="Dashboard.showDetail(${p.id})">Detail</button>
                        <button class="btn btn-sm btn-success" onclick="Dashboard.walikotaApprove(${p.id})">✅ Setujui</button>
                        <button class="btn btn-sm btn-danger" onclick="Dashboard.walikotaReject(${p.id})">❌ Tolak</button>
                    </div>
                </div>`).join("");
    }

    const histBody = document.getElementById("riwayatDisposisiBody");
    if (histBody) {
      histBody.innerHTML = walikotaDisposisi
        .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
        .map((d) => `<tr>
                    <td>${d.tanggal}</td>
                    <td>${d.pemohon_nama || "-"}</td>
                    <td><span class="status-badge ${d.keputusan === "disetujui" ? "badge-success" : "badge-danger"}">${d.keputusan}</span></td>
                    <td>${d.catatan || "-"}</td>
                </tr>`).join("");
    }
    await this.renderLaporanHarianComponent(document.getElementById("walikotaReportContainer"));
    this._bindAdminTabs();
  },

  async walikotaApprove(pmhId) {
    const { value: catatan_val } = await Swal.fire({
      title: 'Input',
      text: 'Catatan disposisi (opsional):',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (catatan_val === undefined) return;
    const catatan = catatan_val || 'Disetujui oleh Wali Kota';
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "disetujui",
      catatan,
      new_status: "proses_dinas",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Berhasil", text: "Permohonan disetujui dan diteruskan ke Pimpinan Dinas", icon: "success" });
    await this.renderWalikota(document.getElementById("dashboardContent"));
  },

  async walikotaReject(pmhId) {
    const { value: catatan } = await Swal.fire({
      title: 'Input',
      text: 'Alasan penolakan:',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (!catatan) return;
    
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "ditolak",
      catatan,
      new_status: "ditolak",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Informasi", text: "Permohonan ditolak", icon: "info" });
    await this.renderWalikota(document.getElementById("dashboardContent"));
  },

  // ======== PIMPINAN DINAS DASHBOARD ========
  async renderPimpinan(contentEl) {
    contentEl.innerHTML = '<div class="dash-loading">⏳ Memuat dashboard...</div>';
    const [pending, allDisposisi] = await Promise.all([
      DB.getPermohonanByStatus("proses_dinas"),
      DB.getDisposisi(),
    ]);
    const pimpinanDisposisi = allDisposisi.filter((d) => d.role_pemberi === "pimpinan");

    contentEl.innerHTML = `
            <div class="dashboard-welcome">
                <h2>Dashboard Pimpinan Dinas</h2>
                <p>Dinas Pariwisata Kota Makassar</p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon" style="background:#FEF3C7;color:#D97706">📨</div>
                    <div class="stat-info"><h3>${pending.length}</h3><p>Menunggu Proses</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#D1FAE5;color:#059669">✅</div>
                    <div class="stat-info"><h3>${pimpinanDisposisi.filter((d) => d.keputusan === "diteruskan").length}</h3><p>Diteruskan</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#FEE2E2;color:#DC2626">❌</div>
                    <div class="stat-info"><h3>${pimpinanDisposisi.filter((d) => d.keputusan === "ditolak").length}</h3><p>Ditolak</p></div>
                </div>
            </div>

            <div class="admin-tabs">
                <button class="tab-btn active" data-tab="pimpindisposisi">📨 Disposisi</button>
                <button class="tab-btn" data-tab="pimpinlaporan">📊 Laporan Harian</button>
            </div>

            <div id="tabPimpindisposisi" class="tab-content active">
                <div class="dash-section full-width">
                    <div class="section-header"><h3>📨 Permohonan Menunggu Proses Dinas</h3></div>
                    ${pending.length === 0 ? '<div class="empty-state"><p>Tidak ada permohonan yang menunggu proses dinas</p></div>' : ""}
                    <div class="cards-list" id="pimpinanCards"></div>
                </div>

                <div class="dash-section full-width mt-20">
                    <div class="section-header"><h3>📋 Riwayat Disposisi</h3></div>
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead><tr><th>Tanggal</th><th>Pemohon</th><th>Keputusan</th><th>Catatan</th></tr></thead>
                            <tbody id="riwayatDisposisiBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div id="tabPimpinlaporan" class="tab-content" style="display:none">
                <div class="dash-section full-width">
                    <div class="section-header"><h3>📊 Laporan Harian / Periodik</h3></div>
                    <div id="pimpinanReportContainer"></div>
                </div>
            </div>

            <div id="modalDetail" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header"><h3>Detail Permohonan</h3><button class="modal-close" id="closeModal">&times;</button></div>
                    <div id="modalBody" class="modal-body"></div>
                </div>
            </div>
        `;

    const cardsEl = document.getElementById("pimpinanCards");
    if (cardsEl && pending.length > 0) {
      cardsEl.innerHTML = pending.map((p) => `
                <div class="permohonan-card">
                    <div class="card-header-info">
                        <h4>${p.pemohon_nama || "-"}</h4>
                        <span class="card-date">${p.tanggal_pengajuan}</span>
                    </div>
                    <p class="card-instansi">${p.pemohon_instansi || "-"}</p>
                    <p class="card-tujuan">${p.tujuan_kegiatan}</p>
                    <p class="card-periode">📅 ${p.tanggal_mulai} s/d ${p.tanggal_selesai}</p>
                    <div class="card-actions">
                        <button class="btn btn-sm btn-outline" onclick="Dashboard.showDetail(${p.id})">Detail</button>
                        <button class="btn btn-sm btn-success" onclick="Dashboard.pimpinanApprove(${p.id})">✅ Teruskan ke Kabid</button>
                        <button class="btn btn-sm btn-danger" onclick="Dashboard.pimpinanReject(${p.id})">❌ Tolak</button>
                    </div>
                </div>`).join("");
    }

    const histBody = document.getElementById("riwayatDisposisiBody");
    if (histBody) {
      histBody.innerHTML = pimpinanDisposisi
        .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
        .map((d) => `<tr>
                    <td>${d.tanggal}</td>
                    <td>${d.pemohon_nama || "-"}</td>
                    <td><span class="status-badge ${d.keputusan === "diteruskan" ? "badge-success" : "badge-danger"}">${d.keputusan}</span></td>
                    <td>${d.catatan || "-"}</td>
                </tr>`).join("");
    }
    await this.renderLaporanHarianComponent(document.getElementById("pimpinanReportContainer"));
    this._bindAdminTabs();
  },

  async pimpinanApprove(pmhId) {
    const { value: catatan_val } = await Swal.fire({
      title: 'Input',
      text: 'Catatan (opsional):',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (catatan_val === undefined) return;
    const catatan = catatan_val || 'Diteruskan ke Kabid Destinasi';
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "diteruskan",
      catatan,
      new_status: "validasi_kabid",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Berhasil", text: "Permohonan diteruskan ke Kabid Destinasi", icon: "success" });
    await this.renderPimpinan(document.getElementById("dashboardContent"));
  },

  async pimpinanReject(pmhId) {
    const { value: catatan } = await Swal.fire({
      title: 'Input',
      text: 'Alasan penolakan:',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (!catatan) return;
    
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "ditolak",
      catatan,
      new_status: "ditolak",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Informasi", text: "Permohonan ditolak", icon: "info" });
    await this.renderPimpinan(document.getElementById("dashboardContent"));
  },

  // ======== KABID DASHBOARD ========
  async renderKabid(contentEl) {
    contentEl.innerHTML = '<div class="dash-loading">⏳ Memuat dashboard...</div>';
    const [pending, allDisposisi] = await Promise.all([
      DB.getPermohonanByStatus("validasi_kabid"),
      DB.getDisposisi(),
    ]);
    const kabidDisposisi = allDisposisi.filter((d) => d.role_pemberi === "kabid");

    contentEl.innerHTML = `
            <div class="dashboard-welcome">
                <h2>Dashboard Kabid Destinasi</h2>
                <p>Dinas Pariwisata Kota Makassar</p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon" style="background:#FDE8D0;color:#8B5E3C">🔍</div>
                    <div class="stat-info"><h3>${pending.length}</h3><p>Menunggu Validasi</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#D1FAE5;color:#059669">✅</div>
                    <div class="stat-info"><h3>${kabidDisposisi.filter((d) => d.keputusan === "divalidasi").length}</h3><p>Tervalidasi</p></div>
                </div>
            </div>

            <div class="admin-tabs">
                <button class="tab-btn active" data-tab="kabidvalidasi">🔍 Validasi</button>
                <button class="tab-btn" data-tab="kabidlaporan">📊 Laporan Harian</button>
            </div>

            <div id="tabKabidvalidasi" class="tab-content active">
                <div class="dash-section full-width">
                    <div class="section-header">🔍 Permohonan Menunggu Validasi Teknis</div>
                    ${pending.length === 0 ? '<div class="empty-state"><p>Tidak ada permohonan yang menunggu validasi</p></div>' : ""}
                    <div class="cards-list" id="kabidCards"></div>
                </div>
            </div>

            <div id="tabKabidlaporan" class="tab-content" style="display:none">
                <div class="dash-section full-width">
                    <div class="section-header"><h3>📊 Laporan Harian / Periodik</h3></div>
                    <div id="kabidReportContainer"></div>
                </div>
            </div>

            <!-- Modal Validasi Kabid -->
            <div id="modalKabidValidasi" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Validasi & Penetapan PIC</h3>
                        <button class="modal-close" onclick="document.getElementById('modalKabidValidasi').style.display='none'">&times;</button>
                    </div>
                    <div class="modal-body">
                        <input type="hidden" id="kabidPmhId">
                        <input type="hidden" id="kabidTglMulai">
                        <input type="hidden" id="kabidTglSelesai">
                        <div class="form-group">
                            <label>Pilih Pengelola Kapal (PIC)</label>
                            <select id="kabidPicSelect" class="form-select"></select>
                        </div>
                        <div class="form-group">
                            <label>Instruksi Pelaksanaan</label>
                            <textarea id="kabidCatatan" class="form-control" rows="3"></textarea>
                        </div>
                        <div style="display: flex; gap: 10px; margin-top: 15px;">
                            <button class="btn btn-primary" style="flex: 1" onclick="Dashboard.submitKabidValidate()">Simpan Validasi</button>
                            <button class="btn btn-outline" style="flex: 1" onclick="document.getElementById('modalKabidValidasi').style.display='none'">Batal</button>
                        </div>
                    </div>
                </div>
            </div>

            <div id="modalDetail" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header"><h3>Detail Permohonan</h3><button class="modal-close" id="closeModal">&times;</button></div>
                    <div id="modalBody" class="modal-body"></div>
                </div>
            </div>
        `;

    const cardsEl = document.getElementById("kabidCards");
    if (cardsEl && pending.length > 0) {
      cardsEl.innerHTML = pending.map((p) => `
                <div class="permohonan-card">
                    <div class="card-header-info">
                        <h4>${p.pemohon_nama || "-"}</h4>
                        <span class="card-date">${p.tanggal_pengajuan}</span>
                    </div>
                    <p class="card-instansi">${p.pemohon_instansi || "-"}</p>
                    <p class="card-tujuan">${p.tujuan_kegiatan}</p>
                    <p class="card-periode">📅 ${p.tanggal_mulai} s/d ${p.tanggal_selesai}</p>
                    <div class="card-actions">
                        <button class="btn btn-sm btn-outline" onclick="Dashboard.showDetail(${p.id})">Detail</button>
                        <button class="btn btn-sm btn-success" onclick="Dashboard.kabidValidate(${p.id}, '${p.tanggal_mulai}', '${p.tanggal_selesai}')">✔️ Validasi</button>
                        <button class="btn btn-sm btn-danger" onclick="Dashboard.kabidReject(${p.id})">❌ Tolak</button>
                    </div>
                </div>`).join("");
    }
    await this.renderLaporanHarianComponent(document.getElementById("kabidReportContainer"));
    this._bindAdminTabs();
  },

  async kabidValidate(pmhId, tglMulai, tglSelesai) {
    const pics = await DB.getPics();
    
    const select = document.getElementById('kabidPicSelect');
    select.innerHTML = '<option value="">-- Pilih PIC --</option>' + pics.map(p => `<option value="${p.nama_pic}">${p.nama_pic}</option>`).join('');
    
    document.getElementById('kabidPmhId').value = pmhId;
    document.getElementById('kabidTglMulai').value = tglMulai;
    document.getElementById('kabidTglSelesai').value = tglSelesai;
    document.getElementById('kabidCatatan').value = "Validasi teknis OK. Kapal siap digunakan.";
    document.getElementById('modalKabidValidasi').style.display = 'flex';
  },

  async submitKabidValidate() {
    const pmhId = document.getElementById('kabidPmhId').value;
    const tglMulai = document.getElementById('kabidTglMulai').value;
    const tglSelesai = document.getElementById('kabidTglSelesai').value;
    const pic = document.getElementById('kabidPicSelect').value;
    const instruksi = document.getElementById('kabidCatatan').value;

    if (!pic) {
        await Swal.fire({ title: "Informasi", text: "Silakan pilih PIC dari daftar!", icon: "info" });
        return;
    }

    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "divalidasi",
      catatan: instruksi,
      new_status: "disetujui",
      pic: pic
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    // Lock schedule
    await DB.addJadwal({
      id_permohonan: pmhId,
      tanggal_mulai: tglMulai,
      tanggal_selesai: tglSelesai,
      status: "terjadwal",
    });
    document.getElementById('modalKabidValidasi').style.display = 'none';
    await Swal.fire({ title: "Berhasil", text: "Permohonan divalidasi, jadwal kapal terkunci dan PIC telah ditetapkan.", icon: "success" });
    await this.renderKabid(document.getElementById("dashboardContent"));
  },

  async kabidReject(pmhId) {
    const { value: catatan } = await Swal.fire({
      title: 'Input',
      text: 'Alasan penolakan teknis:',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (!catatan) return;
    
    const result = await DB.addDisposisi({
      id_permohonan: pmhId,
      keputusan: "ditolak",
      catatan,
      new_status: "ditolak",
    });
    if (!result) {
      await Swal.fire({ title: "Gagal", text: "Gagal menghubungi server, coba lagi.", icon: "error" });
      return;
    }
    await Swal.fire({ title: "Informasi", text: "Permohonan ditolak", icon: "info" });
    await this.renderKabid(document.getElementById("dashboardContent"));
  },

  // ======== PENGELOLA KAPAL DASHBOARD ========
  async renderPengelola(contentEl) {
    contentEl.innerHTML = '<div class="dash-loading">⏳ Memuat dashboard...</div>';
    const jadwal = await DB.getJadwal();
    const active  = jadwal.filter((j) => j.status === "terjadwal" || j.status === "berlangsung");
    const completed = jadwal.filter((j) => j.status === "selesai");

    contentEl.innerHTML = `
            <div class="dashboard-welcome">
                <h2>Dashboard Pengelola Kapal</h2>
                <p>Unit Pengelola Kapal Phinisi</p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon" style="background:#E0F2FE;color:#0EA5E9">⚓</div>
                    <div class="stat-info"><h3>${active.length}</h3><p>Jadwal Aktif</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:#D1FAE5;color:#059669">🏁</div>
                    <div class="stat-info"><h3>${completed.length}</h3><p>Selesai</p></div>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="dash-section">
                    <div class="section-header"><h3>📅 Kalender Jadwal</h3></div>
                    <div id="pengelolaCalendar"></div>
                </div>
                <div class="dash-section">
                    <div class="section-header"><h3>⚓ Jadwal Mendatang</h3></div>
                    <div id="jadwalList" class="jadwal-list"></div>
                </div>
            </div>

            <div id="modalDetail" class="modal" style="display:none">
                <div class="modal-content">
                    <div class="modal-header"><h3>Detail Permohonan</h3><button class="modal-close" id="closeModal">&times;</button></div>
                    <div id="modalBody" class="modal-body"></div>
                </div>
            </div>
        `;

    Calendar.render("pengelolaCalendar", { onBookedClick: (id) => Dashboard.showDetail(id) });

    const jadwalList = document.getElementById("jadwalList");
    if (jadwalList) {
      if (active.length === 0) {
        jadwalList.innerHTML = '<div class="empty-state"><p>Tidak ada jadwal aktif</p></div>';
      } else {
        jadwalList.innerHTML = active.map((j) => {
          return `
                        <div class="jadwal-card">
                            <div class="jadwal-dates">
                                <span class="jadwal-date-start">${j.tanggal_mulai}</span>
                                <span class="jadwal-arrow">→</span>
                                <span class="jadwal-date-end">${j.tanggal_selesai}</span>
                            </div>
                            <p><strong>${j.pemohon_nama || "-"}</strong> - ${j.instansi || "-"}</p>
                            <p class="jadwal-tujuan">${j.tujuan_kegiatan || "-"}</p>
                            <div class="card-actions">
                                <button class="btn btn-sm btn-outline" onclick="Dashboard.showDetail(${j.id_permohonan})">Detail</button>
                                ${j.status === 'terjadwal'
                                  ? `<button class="btn btn-sm btn-primary" onclick="Dashboard.confirmReady(${j.id})">✅ Konfirmasi Siap</button>`
                                  : `<span class="status-badge" style="background:#D1FAE5;color:#059669">✅ Siap</span>`}
                                <button class="btn btn-sm btn-success" onclick="Dashboard.inputLaporan(${j.id_permohonan}, ${j.id})">📝 Input Laporan</button>
                            </div>
                        </div>`;
        }).join("");
      }
    }
  },

  async confirmReady(jadwalId) {
    const { isConfirmed } = await Swal.fire({
      title: 'Konfirmasi',
      text: 'Konfirmasi bahwa kapal siap untuk jadwal ini?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Lanjutkan',
      cancelButtonText: 'Batal'
    });
    if (!isConfirmed) return;
    await DB.updateJadwal(jadwalId, { status: "berlangsung" });
    await Swal.fire({ title: "Berhasil", text: "Kesiapan kapal dikonfirmasi, status diubah ke Berlangsung", icon: "success" });
    await this.renderPengelola(document.getElementById("dashboardContent"));
  },

  async inputLaporan(pmhId, jadwalId) {
    const { value: laporan } = await Swal.fire({
      title: 'Input',
      text: 'Masukkan laporan pelaksanaan kegiatan:',
      input: 'textarea',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal'
    });
    if (!laporan) return;
    
    const result = await DB.addLaporan({
      id_permohonan: pmhId,
      laporan_kegiatan: laporan,
    });
    if (result) {
      if (jadwalId) await DB.updateJadwal(jadwalId, { status: "selesai" });
      await Swal.fire({ title: "Berhasil", text: "Laporan berhasil disimpan. Permohonan ditandai selesai.", icon: "success" });
      await this.renderPengelola(document.getElementById("dashboardContent"));
    } else {
      await Swal.fire({ title: "Gagal", text: "Gagal menyimpan laporan. Mungkin laporan sudah ada.", icon: "error" });
    }
  },
};

// Make Dashboard globally accessible for onclick handlers
window.Dashboard = Dashboard;

export default Dashboard;
