import DB from "./data.js";

const Calendar = {
  currentMonth: new Date().getMonth(),
  currentYear: new Date().getFullYear(),

  async render(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const {
      selectable = false,
      onSelect = null,
      selectedStart = null,
      selectedEnd = null,
    } = options;

    container.innerHTML = '<div class="cal-loading">⏳ Memuat kalender...</div>';

    const bookedDates = await DB.getBookedDates();
    const bookedMap = {};
    bookedDates.forEach((b) => {
      if (!bookedMap[b.date]) bookedMap[b.date] = [];
      bookedMap[b.date].push(b);
    });

    const year = this.currentYear;
    const month = this.currentMonth;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthNames = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember",
    ];

    let html = `
            <div class="calendar-widget">
                <div class="calendar-header-nav">
                    <button class="cal-nav-btn" id="calPrev">&#9664;</button>
                    <h3 class="cal-month-title">${monthNames[month]} ${year}</h3>
                    <button class="cal-nav-btn" id="calNext">&#9654;</button>
                </div>
                <div class="calendar-legend">
                    <span class="legend-item"><span style="color:#059669">✅</span> Disetujui</span>
                    <span class="legend-item"><span style="color:#D97706">⏳</span> Proses</span>
                    <span class="legend-item"><span style="color:#6B7280">🏁</span> Selesai</span>
                    <span class="legend-item"><span style="color:#DC2626">❌</span> Ditolak</span>
                </div>
                <div class="calendar-legend" style="margin-top: 10px;">
                    <span class="legend-item">🟦 Kapal Adama</span>
                    <span class="legend-item">🟧 Kapal Tungguma</span>
                    <span class="legend-item">⬜ Tidak Ditentukan</span>
                </div>
                <div class="calendar-grid">
                    <div class="cal-day-header">Min</div>
                    <div class="cal-day-header">Sen</div>
                    <div class="cal-day-header">Sel</div>
                    <div class="cal-day-header">Rab</div>
                    <div class="cal-day-header">Kam</div>
                    <div class="cal-day-header">Jum</div>
                    <div class="cal-day-header">Sab</div>`;

    for (let i = 0; i < firstDay; i++) {
      html += '<div class="cal-day empty"></div>';
    }

    const today = new Date().toISOString().split("T")[0];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const bookings = bookedMap[dateStr] || [];
      let classes = "cal-day";
      let dotHtml = "";
      let shipHtml = "";
      let tooltip = "";

      if (dateStr === today) classes += " today";

      if (bookings.length > 0) {
        classes += " booked";
        if (bookings.length > 1) classes += " has-multi";

        const dots = bookings.map((b) => {
          if (b.status === "disetujui") return `<span style="color:#059669;font-size:10px">✅</span>`;
          if (b.status === "ditolak") return `<span style="color:#DC2626;font-size:10px">❌</span>`;
          if (b.status === "selesai") return `<span style="color:#6B7280;font-size:10px">🏁</span>`;
          if (["verifikasi_admin","disposisi_walikota","proses_dinas","validasi_kabid"].includes(b.status)) return `<span style="color:#D97706;font-size:10px">⏳</span>`;
          const color = DB.getStatusColor(b.status);
          return `<span class="cal-dot" style="background:${color}"></span>`;
        }).join('');
        dotHtml = `<span class="cal-dot-group">${dots}</span>`;

        const ships = bookings.map((b) => {
          let icon = "⬜";
          if (b.kapal === "ADAMA") icon = "🟦";
          else if (b.kapal === "TUNGGUMA") icon = "🟧";
          return `<span class="cal-ship-icon">${icon}</span>`;
        }).join('');
        shipHtml = `<span class="cal-ship-group">${ships}</span>`;

        const tooltipLines = bookings.map((b) => {
          const shipLabel = b.kapal === 'ADAMA' ? 'Adama' : b.kapal === 'TUNGGUMA' ? 'Tungguma' : 'Tidak Ditentukan';
          const statusIcon = b.status === 'disetujui' ? '✅ ' : b.status === 'ditolak' ? '❌ ' : b.status === 'selesai' ? '🏁 ' : '⏳ ';
          return `${b.kapal === 'ADAMA' ? '🟦' : b.kapal === 'TUNGGUMA' ? '🟧' : '⬜'} ${shipLabel} | ${statusIcon}${DB.getStatusLabel(b.status)}: ${b.pemohon || 'Unknown'}`;
        }).join('&#10;');
        tooltip = `title="${tooltipLines}"`;
      }

      if (selectable) {
        classes += " selectable";
        if (selectedStart && dateStr === selectedStart) classes += " selected-start";
        if (selectedEnd && dateStr === selectedEnd) classes += " selected-end";
        if (selectedStart && selectedEnd && dateStr > selectedStart && dateStr < selectedEnd)
          classes += " selected-range";
      }

      html += `<div class="${classes}" data-date="${dateStr}" ${tooltip}>
                        <span class="cal-day-num">${day}</span>
                        ${dotHtml}
                        ${shipHtml}
                     </div>`;
    }

    html += "</div></div>";
    container.innerHTML = html;

    document.getElementById("calPrev")?.addEventListener("click", () => {
      this.currentMonth--;
      if (this.currentMonth < 0) {
        this.currentMonth = 11;
        this.currentYear--;
      }
      this.render(containerId, options);
    });
    document.getElementById("calNext")?.addEventListener("click", () => {
      this.currentMonth++;
      if (this.currentMonth > 11) {
        this.currentMonth = 0;
        this.currentYear++;
      }
      this.render(containerId, options);
    });

    if (selectable && onSelect) {
      container.querySelectorAll(".cal-day.selectable").forEach((el) => {
        el.addEventListener("click", () => {
          onSelect(el.dataset.date);
        });
      });
    }

    if (!selectable && options.onBookedClick) {
      container.querySelectorAll(".cal-day.booked").forEach((el) => {
        el.addEventListener("click", () => {
          const dateStr = el.dataset.date;
          const bookings = bookedMap[dateStr] || [];
          if (bookings.length === 0) return;
          if (bookings.length === 1) {
            options.onBookedClick(bookings[0].id_permohonan);
          } else {
            this._showMultiPicker(bookings, options.onBookedClick);
          }
        });
        el.style.cursor = "pointer";
      });
    }
  },

  _showMultiPicker(bookings, onBookedClick) {
    const existing = document.getElementById("calMultiPicker");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.className = "cal-picker-overlay";
    overlay.id = "calMultiPicker";

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.remove();
    });

    const listHtml = bookings.map((b, i) => {
      const shipLabel = b.kapal === 'ADAMA' ? 'Adama' : b.kapal === 'TUNGGUMA' ? 'Tungguma' : 'Tidak Ditentukan';
      const shipIcon = b.kapal === 'ADAMA' ? '🟦' : b.kapal === 'TUNGGUMA' ? '🟧' : '⬜';
      return `
        <div class="cal-picker-item" data-id="${b.id_permohonan}">
          <div class="cal-picker-item-left">
            <span class="cal-picker-ship">${shipIcon} ${shipLabel}</span>
            <span class="cal-picker-status" style="background:${DB.getStatusBg(b.status)};color:${DB.getStatusColor(b.status)}">${b.status === 'disetujui' ? '✅ ' : b.status === 'ditolak' ? '❌ ' : b.status === 'selesai' ? '🏁 ' : '⏳ '}${DB.getStatusLabel(b.status)}</span>
          </div>
          <div class="cal-picker-item-center">
            <span class="cal-picker-pemohon">${b.pemohon || 'Unknown'}</span>
            <span class="cal-picker-tanggal">${b.date}</span>
          </div>
          <button class="btn btn-sm btn-outline cal-picker-btn">Lihat Detail</button>
        </div>
      `;
    }).join('');

    overlay.innerHTML = `
      <div class="cal-picker-box">
        <div class="cal-picker-header">
          <h4>Pilih Booking</h4>
          <button class="cal-picker-close">&times;</button>
        </div>
        <div class="cal-picker-body">
          ${listHtml}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelectorAll(".cal-picker-item").forEach((el) => {
      const id = parseInt(el.dataset.id);
      el.addEventListener("click", (e) => {
        if (e.target.closest('.cal-picker-btn') || e.target.closest('.cal-picker-item')) {
          overlay.remove();
          onBookedClick(id);
        }
      });
    });

    overlay.querySelector(".cal-picker-close")?.addEventListener("click", () => overlay.remove());

    requestAnimationFrame(() => overlay.classList.add("visible"));
  },

  async renderMini(containerId) {
    await this.render(containerId, { selectable: false });
  },
};

export default Calendar;
