// ============================================================
// NOTIFICATIONS MODULE
// ============================================================

import DB from "./data.js";

const Notifications = {
  async renderBadge(containerId) {
    const session = DB.getSession();
    if (!session) return;
    const count = await DB.getUnreadCount(session.id);
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML =
      count > 0
        ? `<span class="notif-badge">${count > 9 ? "9+" : count}</span>`
        : "";
  },

  async renderPanel(containerId) {
    const session = DB.getSession();
    if (!session) return;
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '<div class="notif-empty"><p>Memuat...</p></div>';

    const notifs = (await DB.getNotifikasi(session.id)).sort(
      (a, b) => new Date(b.tanggal) - new Date(a.tanggal),
    );

    if (notifs.length === 0) {
      container.innerHTML =
        '<div class="notif-empty"><i class="icon-bell"></i><p>Tidak ada notifikasi</p></div>';
      return;
    }

    let html = `
            <div class="notif-header-bar">
                <h4>Notifikasi</h4>
                <button class="btn-mark-all" id="markAllRead">Tandai semua dibaca</button>
            </div>
            <div class="notif-list">`;

    notifs.forEach((n) => {
      const icon = this.getIcon(n.tipe);
      html += `
                <div class="notif-item ${n.dibaca ? "read" : "unread"}" data-id="${n.id}">
                    <div class="notif-icon">${icon}</div>
                    <div class="notif-content">
                        <p class="notif-text">${n.pesan}</p>
                        <span class="notif-date">${n.tanggal}</span>
                    </div>
                </div>`;
    });

    html += "</div>";
    container.innerHTML = html;

    // Mark all as read
    document.getElementById("markAllRead")?.addEventListener("click", async () => {
      await DB.markAllAsRead(session.id);
      await this.renderPanel(containerId);
      await this.renderBadge("notifBadge");
    });

    // Mark individual as read
    container.querySelectorAll(".notif-item.unread").forEach((el) => {
      el.addEventListener("click", async () => {
        await DB.markAsRead(el.dataset.id);
        el.classList.remove("unread");
        el.classList.add("read");
        await this.renderBadge("notifBadge");
      });
    });
  },

  getIcon(tipe) {
    const icons = {
      permohonan_baru: "📋",
      disetujui: "✅",
      ditolak: "❌",
      validasi: "🔍",
      jadwal: "📅",
      laporan: "📝",
      info: "ℹ️",
    };
    return icons[tipe] || "🔔";
  },
};

export default Notifications;
