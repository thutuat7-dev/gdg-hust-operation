(function () {
  "use strict";

  const FUND_SHEET = "https://docs.google.com/spreadsheets/d/1Rjh5zKvQVfyNMNHhsRg4VyNHYxu4GRxpgsyBvOHMXbU/edit";
  const shortcuts = [
    ["Tổng quan sổ quỹ", 200],
    ["Quỹ & Áo CLB", 201],
    ["Đã đóng quỹ / Áo Polo", 206],
    ["Chỉ đóng quỹ", 207],
    ["Áo Sweater", 208],
    ["Phân tích thu chi", 1576875948],
  ];
  const reviewStatuses = [
    ["approval", "Chờ duyệt", ["Chờ duyệt"]],
    ["reimbursement", "Chờ hoàn ứng", ["Đã mua / Chờ hoàn ứng"]],
    ["advance", "Đã tạm ứng", ["Đã tạm ứng"]],
  ];
  const balanceRange = "'TỔNG QUAN'!E11:E16";
  let activeFilter = "all";
  let sheetSession;
  let balance;
  let balanceMessage = "";
  let loadingBalance = false;

  async function loadBalance() {
    const auth = window.firebase?.auth();
    const user = auth?.currentUser;
    if (!user) throw new Error("Đăng nhập Google vào web để xem số dư.");
    if (sheetSession?.uid !== user.uid) {
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.addScope("https://www.googleapis.com/auth/spreadsheets.readonly");
      const result = await user.reauthenticateWithPopup(provider);
      if (!result.credential?.accessToken) throw new Error("Google chưa cấp quyền đọc sổ quỹ.");
      sheetSession = { uid: user.uid, token: result.credential.accessToken };
    }
    const sheetId = FUND_SHEET.split("/")[5];
    const range = encodeURIComponent(balanceRange);
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}?valueRenderOption=UNFORMATTED_VALUE`, {
      headers: { Authorization: `Bearer ${sheetSession.token}` },
      cache: "no-store",
    });
    if (response.status === 401) {
      sheetSession = undefined;
      throw new Error("Phiên đọc sổ đã hết hạn. Bấm Kết nối sổ quỹ để tải lại.");
    }
    if (response.status === 403) throw new Error("Google từ chối đọc sổ. Kiểm tra quyền mở sổ và quyền Google Sheets của tài khoản.");
    if (!response.ok) throw new Error("Chưa tải được số dư từ sổ quỹ.");
    const { values } = await response.json();
    const available = values?.[0]?.[0];
    const shirts = values?.[1]?.[0];
    const total = values?.[5]?.[0];
    if (![available, shirts, total].every(Number.isFinite)) {
      throw new Error("Các ô số dư trong tab TỔNG QUAN thiếu dữ liệu dạng số.");
    }
    if (auth.currentUser?.uid !== user.uid) return;
    balance = { uid: user.uid, total, available, shirts, time: new Date() };
  }

  function buildLedger(events, workbooks) {
    return (events || []).map((event) => {
      const rows = (workbooks?.[event.id]?.budget || []).filter((row) => String(row.item || "").trim());
      const planned = rows.reduce((sum, row) => sum + (Number(row.qty) || 0) * (Number(row.unitPrice) || 0), 0);
      const actual = rows.reduce((sum, row) => sum + (Number(row.actual) || 0), 0);
      return { event, rows, planned, actual };
    }).filter(({ rows }) => rows.length)
      .sort((a, b) => String(a.event.date || "9999").localeCompare(String(b.event.date || "9999")));
  }

  function render({ state, me, esc, formatDate, badgeClass, mount }) {
    if (me?.role !== "admin") return;
    const { formatVnd } = window.GDG_SHEETS_CORE;
    const uid = window.firebase?.auth().currentUser?.uid;
    const current = uid && balance?.uid === uid ? balance : undefined;
    const ledger = buildLedger(state.events, state.eventWorkbooks);
    const totals = ledger.reduce((sum, event) => ({
      planned: sum.planned + event.planned,
      actual: sum.actual + event.actual,
    }), { planned: 0, actual: 0 });
    const attention = ledger.flatMap(({ event, rows }) =>
      rows.filter((row) => reviewStatuses.some(([, , statuses]) => statuses.includes(row.status)))
        .map((row) => ({ event, row })));
    const topics = [
      ["all", "Tất cả", attention.length],
      ...reviewStatuses.map(([id, label, statuses]) =>
        [id, label, attention.filter(({ row }) => statuses.includes(row.status)).length]),
    ];
    const chosenStatuses = reviewStatuses.find(([id]) => id === activeFilter)?.[2];
    const filtered = chosenStatuses ? attention.filter(({ row }) => chosenStatuses.includes(row.status)) : attention;
    const eventBudget = (id) => `#event/${encodeURIComponent(id)}/budget`;
    mount.innerHTML = `
      <section class="fund-admin" aria-label="Quỹ CLB">
        <header class="fund-head">
          <h1 class="page-title">Quỹ CLB · Gen 6</h1>
          <a class="btn btn-green" href="${FUND_SHEET}#gid=200" target="_blank" rel="noopener noreferrer">Mở sổ quỹ ↗</a>
        </header>
        <section class="fund-balance" aria-label="Số dư quỹ">
          <div class="fund-head">
            <h2 class="section-title">Số dư theo sổ quỹ</h2>
            <button type="button" class="btn btn-subtle btn-sm" data-fund-balance ${loadingBalance ? "disabled" : ""}>
              ${loadingBalance ? "Đang tải…" : current && sheetSession ? "Cập nhật số dư" : "Kết nối sổ quỹ"}
            </button>
          </div>
          <dl class="fund-totals">
            <div><dt>Tổng quỹ hiện tại</dt><dd>${current ? formatVnd(current.total) : "—"}</dd></div>
            <div><dt>Quỹ CLB có thể dùng</dt><dd>${current ? formatVnd(current.available) : "—"}</dd></div>
            <div><dt>Tiền áo đang giữ</dt><dd>${current ? formatVnd(current.shirts) : "—"}</dd></div>
          </dl>
          <p class="sheet-plain-meta" role="status">${esc(balanceMessage || (current
            ? `Đọc từ sổ lúc ${current.time.toLocaleString("vi-VN")}`
            : "Kết nối tài khoản Google có quyền mở sổ để xem số dư."))}</p>
        </section>
        <nav class="fund-shortcuts" aria-label="Các tab trong sổ quỹ">
          ${shortcuts.map(([label, gid]) =>
            `<a class="btn btn-subtle btn-sm" href="${FUND_SHEET}#gid=${gid}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
          ).join("")}
        </nav>
        <h2 class="section-title">Thu chi sự kiện trên web</h2>
        <dl class="fund-totals">
          <div><dt>Dự trù sự kiện</dt><dd>${formatVnd(totals.planned)}</dd></div>
          <div><dt>Thực chi đã ghi</dt><dd>${formatVnd(totals.actual)}</dd></div>
          <div><dt>Chênh lệch dự trù</dt><dd>${formatVnd(totals.planned - totals.actual)}</dd></div>
        </dl>
        <section aria-label="Khoản cần xử lý">
          <h2 class="section-title">Khoản cần xử lý</h2>
          <div class="fund-filter" aria-label="Lọc khoản chi">
            ${topics.map(([id, label, count]) => `<button type="button" class="btn btn-subtle btn-sm"
              data-fund-filter="${id}" aria-pressed="${id === activeFilter}">${label} <strong>${count}</strong></button>`).join("")}
          </div>
          ${filtered.length ? `
            <div class="sheet-card"><div class="sheet-scroll"><table class="sheet-table">
              <thead><tr><th>Khoản mục</th><th>Sự kiện</th><th>Hạn</th><th>Phụ trách</th><th>Dự trù</th><th>Thực chi</th><th>Trạng thái</th></tr></thead>
              <tbody>${filtered.map(({ event, row }) => `<tr>
                <td>${esc(row.item)}</td>
                <td><a href="${eventBudget(event.id)}">${esc(event.name)} ↗</a></td>
                <td>${esc(formatDate(row.due) || "—")}</td>
                <td>${esc(row.owner || "—")}</td>
                <td>${formatVnd((Number(row.qty) || 0) * (Number(row.unitPrice) || 0))}</td>
                <td>${formatVnd(Number(row.actual) || 0)}</td>
                <td><span class="badge ${badgeClass(row.status)}">${esc(row.status)}</span></td>
              </tr>`).join("")}</tbody>
            </table></div></div>` : '<p class="sheet-plain-meta">Chưa có khoản nào trong nhóm này.</p>'}
        </section>
        <section aria-label="Đối soát theo sự kiện">
          <h2 class="section-title">Đối soát theo sự kiện</h2>
          ${ledger.length ? `<div class="sheet-card"><div class="sheet-scroll"><table class="sheet-table">
            <thead><tr><th>Sự kiện</th><th>Dự trù</th><th>Thực chi</th><th>Chênh lệch</th></tr></thead>
            <tbody>${ledger.map(({ event, planned, actual }) => `<tr>
              <td><a href="${eventBudget(event.id)}">${esc(event.name)} ↗</a></td>
              <td>${formatVnd(planned)}</td><td>${formatVnd(actual)}</td><td>${formatVnd(planned - actual)}</td>
            </tr>`).join("")}</tbody>
          </table></div></div>` : '<p class="sheet-plain-meta">Chưa có dự trù sự kiện trên web.</p>'}
        </section>
      </section>`;
    mount.querySelector("[data-fund-balance]").onclick = async () => {
      const redraw = () => {
        if (location.hash === "#fund" && mount.querySelector(".fund-admin")) {
          render({ state, me, esc, formatDate, badgeClass, mount });
        }
      };
      loadingBalance = true;
      balanceMessage = "";
      redraw();
      try {
        await loadBalance();
      } catch (error) {
        balanceMessage = error.code ? "Chưa kết nối được tài khoản Google dùng để đăng nhập web." : error.message;
      } finally {
        loadingBalance = false;
        redraw();
      }
    };
    mount.querySelectorAll("[data-fund-filter]").forEach((button) => {
      button.onclick = () => {
        activeFilter = button.dataset.fundFilter;
        render({ state, me, esc, formatDate, badgeClass, mount });
        mount.querySelector('[data-fund-filter][aria-pressed="true"]')?.focus();
      };
    });
  }

  window.GDG_FUND_ADMIN = { render };
})();
