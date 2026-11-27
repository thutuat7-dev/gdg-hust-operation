(function () {
  "use strict";

  function downloadCsv(filename, rows) {
    const csv = rows
      .map((cols) =>
        cols
          .map((cell) => {
            const s = String(cell == null ? "" : cell);
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function formatVnd(num) {
    const n = Number(num) || 0;
    return n.toLocaleString("vi-VN") + " đ";
  }

  // ---------- 1. EVENT MINI-GOOGLE-SHEET WORKSPACE (#event/<id>) ----------
  function renderEventWorkspace(ctx, eventId, activeTab) {
    const { state, me, esc, formatRangeVN, statusTone, saveState, showToast, openModal, renderApp } = ctx;
    const { PR_ROLES, PR_STATUSES, createDefaultEventWorkbook } = window.GDG_DATA;

    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) {
      window.location.hash = "#events";
      return;
    }

    // Enforce Admin access lock on completed / restricted events
    if (me.role !== "admin" && (ev.lockedForMembers || me.canViewEvents === false)) {
      const appEl = document.getElementById("app");
      appEl.innerHTML = `
        <div class="lock-screen-card">
          <img src="assets/club/sandglass.png" alt="" class="px-art" style="height:64px;margin:0 auto 14px;" />
          <div class="lock-badge" style="margin-bottom:10px;">🔒 Đã khóa quyền truy cập</div>
          <h1 class="section-title" style="margin-bottom:8px;">${esc(ev.name)}</h1>
          <p class="section-sub" style="margin-bottom:18px;">
            ${
              me.canViewEvents === false
                ? "Tài khoản của bạn hiện đang bị Trưởng ban Operation hạn chế xem Mini-Sheet sự kiện."
                : "Hoạt động này đã được Trưởng ban Operation khóa quyền truy cập dữ liệu đối với thành viên."
            }
          </p>
          <a href="#events" class="btn btn-primary">← Quay lại Lịch sự kiện</a>
        </div>
      `;
      return;
    }

    if (!state.eventWorkbooks) state.eventWorkbooks = {};
    if (!state.eventWorkbooks[ev.id]) {
      state.eventWorkbooks[ev.id] = createDefaultEventWorkbook(ev);
      saveState();
    }
    const wb = state.eventWorkbooks[ev.id];
    const defaultTabForRole =
      me.team === "PR" ? "guests" : me.team === "HR" ? "checklist" : "timeline";
    const tab = ["timeline", "budget", "risks", "checklist", "guests"].includes(activeTab)
      ? activeTab
      : defaultTabForRole;

    const totalBudget = wb.budget.reduce(
      (sum, row) => sum + (Number(row.qty) || 0) * (Number(row.unitPrice) || 0),
      0
    );
    const totalActual = wb.budget.reduce((sum, row) => sum + (Number(row.actual) || 0), 0);
    const ckDone = wb.checklist.filter((c) => c.done).length;
    const ckTotal = wb.checklist.length;
    const eventPartners = state.prPartners.filter((p) => p.eventId === ev.id);

    const canEdit =
      me.role === "admin" ||
      (me.canEditSheets !== false && !ev.lockedForMembers && ["Event", "HR", "PR"].includes(me.team));

    let tabBodyHtml = "";

    if (tab === "timeline") {
      tabBodyHtml = `
        <div class="sheet-card">
          <div class="sheet-toolbar">
            <div>
              <strong>📅 Timeline & Kịch bản sự kiện (Run of Show)</strong>
              <span class="person-sub" style="margin-left:8px;">Bấm trực tiếp vào ô để chỉnh sửa, tự động lưu</span>
            </div>
            <div class="section-actions">
              <button type="button" id="ev-export-csv" class="btn btn-soft btn-sm">Xuất CSV</button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">+ Thêm mốc timeline</button>` : ""}
            </div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th style="width:140px;">Thời gian / Mốc</th>
                  <th>Hạng mục / Hoạt động</th>
                  <th style="width:105px;">Mảng</th>
                  <th style="width:170px;">Phụ trách</th>
                  <th style="width:145px;">Trạng thái</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:60px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.timeline
                  .map(
                    (row, idx) => `
                    <tr>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="time" value="${esc(row.time)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="item" value="${esc(row.item)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-tl-cell" data-idx="${idx}" data-field="team" ${canEdit ? "" : "disabled"}>
                          ${["Event", "HR", "PR", "Marcom", "Chung"]
                            .map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`)
                            .join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-tl-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                            .map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`)
                            .join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" ${canEdit ? "" : "disabled"} /></td>
                      ${canEdit ? `<td><button type="button" class="btn btn-ghost btn-xs js-del-tl" data-idx="${idx}" title="Xóa dòng">✕</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "budget") {
      const diff = totalBudget - totalActual;
      tabBodyHtml = `
        <div class="sheet-card">
          <div class="sheet-toolbar">
            <div>
              <strong>💰 Dự trù tài chính & Quyết toán</strong>
              <span class="person-sub" style="margin-left:8px;">Tự động tính Thành tiền = SL × Đơn giá</span>
            </div>
            <div class="section-actions">
              <button type="button" id="ev-export-csv" class="btn btn-soft btn-sm">Xuất CSV</button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">+ Thêm hạng mục chi</button>` : ""}
            </div>
          </div>
          <div class="sheet-summary-strip strip-yellow">
            <div class="sheet-metric">Tổng dự trù: <strong id="budget-total-est">${formatVnd(totalBudget)}</strong></div>
            <div class="sheet-metric">Tổng thực chi: <strong id="budget-total-act">${formatVnd(totalActual)}</strong></div>
            <div class="sheet-metric">Còn lại / Chênh lệch: <strong id="budget-total-diff">${formatVnd(diff)}</strong></div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Hạng mục chi</th>
                  <th style="width:125px;">Phân loại</th>
                  <th style="width:76px;">SL</th>
                  <th style="width:130px;">Đơn giá (VNĐ)</th>
                  <th style="width:135px;">Thành tiền</th>
                  <th style="width:130px;">Thực chi (VNĐ)</th>
                  <th style="width:130px;">Trạng thái</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:55px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.budget
                  .map((row, idx) => {
                    const lineTotal = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
                    return `
                      <tr>
                        <td><input class="cell-input js-bg-cell" data-idx="${idx}" data-field="item" value="${esc(row.item)}" ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="category" ${canEdit ? "" : "disabled"}>
                            ${["Hậu cần", "In ấn", "Quà tặng", "Giải thưởng", "Truyền thông", "Dự phòng", "Khác"]
                              .map((c) => `<option value="${c}" ${row.category === c ? "selected" : ""}>${c}</option>`)
                              .join("")}
                          </select>
                        </td>
                        <td><input type="number" min="0" class="cell-input js-bg-cell" data-idx="${idx}" data-field="qty" value="${esc(row.qty)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="unitPrice" value="${esc(row.unitPrice)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><strong class="js-bg-line-total" data-idx="${idx}">${formatVnd(lineTotal)}</strong></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="actual" value="${esc(row.actual)}" ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                            ${["Chờ duyệt", "Đã duyệt", "Đã tạm ứng", "Đã quyết toán", "Dự phòng"]
                              .map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`)
                              .join("")}
                          </select>
                        </td>
                        <td><input class="cell-input js-bg-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" ${canEdit ? "" : "disabled"} /></td>
                        ${canEdit ? `<td><button type="button" class="btn btn-ghost btn-xs js-del-bg" data-idx="${idx}">✕</button></td>` : ""}
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "risks") {
      tabBodyHtml = `
        <div class="sheet-card">
          <div class="sheet-toolbar">
            <div>
              <strong>🛡️ Ma trận Quản lý Rủi ro & Plan B</strong>
            </div>
            <div class="section-actions">
              <button type="button" id="ev-export-csv" class="btn btn-soft btn-sm">Xuất CSV</button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">+ Thêm rủi ro</button>` : ""}
            </div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Rủi ro có thể xảy ra</th>
                  <th style="width:115px;">Mức độ</th>
                  <th>Phương án phòng ngừa</th>
                  <th>Phương án xử lý (Plan B)</th>
                  <th style="width:155px;">Người xử lý</th>
                  <th style="width:135px;">Trạng thái</th>
                  ${canEdit ? `<th style="width:55px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.risks
                  .map(
                    (row, idx) => `
                    <tr>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="risk" value="${esc(row.risk)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-rk-cell" data-idx="${idx}" data-field="level" ${canEdit ? "" : "disabled"}>
                          ${["Cao", "Trung bình", "Thấp"]
                            .map((lv) => `<option value="${lv}" ${row.level === lv ? "selected" : ""}>${lv}</option>`)
                            .join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="prevention" value="${esc(row.prevention)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="planB" value="${esc(row.planB)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-rk-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Đang theo dõi", "Đã kiểm soát", "Đang xảy ra"]
                            .map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`)
                            .join("")}
                        </select>
                      </td>
                      ${canEdit ? `<td><button type="button" class="btn btn-ghost btn-xs js-del-rk" data-idx="${idx}">✕</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "checklist") {
      const pct = ckTotal ? Math.round((ckDone / ckTotal) * 100) : 0;
      tabBodyHtml = `
        <div class="sheet-card">
          <div class="sheet-toolbar">
            <div>
              <strong>✅ Checklist hậu cần & Đầu việc sự kiện</strong>
            </div>
            <div class="section-actions">
              <button type="button" id="ev-export-csv" class="btn btn-soft btn-sm">Xuất CSV</button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">+ Thêm đầu việc</button>` : ""}
            </div>
          </div>
          <div class="sheet-summary-strip strip-green">
            <div class="sheet-metric">Hoàn thành: <strong>${ckDone}/${ckTotal} (${pct}%)</strong></div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th style="width:60px;text-align:center;">Xong</th>
                  <th>Đầu việc chuẩn bị</th>
                  <th style="width:105px;">Mảng</th>
                  <th style="width:165px;">Phụ trách</th>
                  <th style="width:135px;">Deadline</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:55px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.checklist
                  .map(
                    (row, idx) => `
                    <tr>
                      <td class="tick-cell"><input type="checkbox" class="tick-box js-ck-toggle" data-idx="${idx}" ${row.done ? "checked" : ""} ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="title" value="${esc(row.title)}" style="${row.done ? "text-decoration:line-through;opacity:0.65;" : ""}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-ck-cell" data-idx="${idx}" data-field="team" ${canEdit ? "" : "disabled"}>
                          ${["Event", "HR", "PR", "Marcom"]
                            .map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`)
                            .join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input type="date" class="cell-input js-ck-cell" data-idx="${idx}" data-field="due" value="${esc(row.due)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" ${canEdit ? "" : "disabled"} /></td>
                      ${canEdit ? `<td><button type="button" class="btn btn-ghost btn-xs js-del-ck" data-idx="${idx}">✕</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      tabBodyHtml = `
        <div class="sheet-card">
          <div class="sheet-toolbar">
            <div>
              <strong>🎤 BGK · Mentor · Khách mời & Support cho sự kiện này</strong>
              <span class="person-sub" style="margin-left:8px;">Đồng bộ trực tiếp với Sheet mảng PR</span>
            </div>
            <div class="section-actions">
              <a href="#PR" class="btn btn-soft btn-sm">Mở toàn bộ Sheet PR →</a>
              ${canEdit ? `<button type="button" id="ev-add-guest" class="btn btn-primary btn-sm">+ Thêm BGK / Mentor / Khách mời</button>` : ""}
            </div>
          </div>
          ${
            eventPartners.length === 0
              ? `<div style="padding:20px;"><div class="empty-state">${window.GDG_ART.emptyStateArt()}<h3 class="empty-state-title">Chưa có BGK / Mentor / Khách mời nào cho sự kiện này</h3><p class="empty-state-desc">Bấm "+ Thêm BGK / Mentor / Khách mời" để theo dõi cùng mảng PR nhé.</p></div></div>`
              : `<div class="sheet-scroll">
                  <table class="sheet-table">
                    <thead>
                      <tr>
                        <th>Họ tên / Đơn vị</th>
                        <th>Vai trò</th>
                        <th>Tổ chức / Công ty</th>
                        <th>Liên hệ</th>
                        <th>Trạng thái</th>
                        <th>PR phụ trách</th>
                        <th>Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${eventPartners
                        .map(
                          (p) => `
                          <tr>
                            <td><strong>${esc(p.name)}</strong></td>
                            <td><span class="pill pill-blue">${esc(p.role)}</span></td>
                            <td>${esc(p.org)}</td>
                            <td>${esc(p.contact)}</td>
                            <td>
                              <select class="cell-select js-ev-partner-status" data-id="${esc(p.id)}" ${canEdit ? "" : "disabled"}>
                                ${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                              </select>
                            </td>
                            <td>${esc(p.prOwner)}</td>
                            <td>${esc(p.note)}</td>
                          </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      `;
    }

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div style="margin-bottom:12px;">
        <a href="#events" class="btn btn-soft btn-sm">← Quay lại Lịch sự kiện</a>
      </div>

      <section class="team-banner team-banner-Event">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="section-kicker" style="margin:0;">Mini-Sheet Sự kiện</span>
            <span class="pill ${statusTone(ev.status)}">${esc(ev.status)}</span>
            <span class="pill pill-neutral">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
          </div>
          <h1 class="section-title">${esc(ev.name)}</h1>
          ${ev.phase ? `<p class="section-sub">Giai đoạn: ${esc(ev.phase)}</p>` : ""}
          ${ev.note ? `<div class="timeline-note">📌 ${esc(ev.note)}</div>` : ""}
        </div>
        <div class="section-actions">
          ${
            me.role === "admin"
              ? `<button type="button" id="ev-toggle-lock" class="btn ${ev.lockedForMembers ? "btn-red" : "btn-yellow"} btn-sm">
                  ${ev.lockedForMembers ? "🔒 Đang cấm TV truy cập (Bấm mở)" : "🔓 Đang mở cho TV (Bấm khóa)"}
                </button>`
              : ""
          }
          ${ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-green btn-sm">Mở Google Sheet gốc ↗</a>` : ""}
          ${me.role === "admin" ? `<button type="button" class="btn btn-soft btn-sm js-edit-event" data-event-id="${esc(ev.id)}">Sửa thông tin</button>` : ""}
        </div>
      </section>

      <nav class="subtabs" aria-label="Các trang trong Mini-Sheet sự kiện">
        <a href="#event/${esc(ev.id)}/timeline" class="subtab-btn ${tab === "timeline" ? "is-active" : ""}">📅 Timeline (${wb.timeline.length})</a>
        <a href="#event/${esc(ev.id)}/budget" class="subtab-btn ${tab === "budget" ? "is-active" : ""}">💰 Dự trù tài chính (${formatVnd(totalBudget)})</a>
        <a href="#event/${esc(ev.id)}/risks" class="subtab-btn ${tab === "risks" ? "is-active" : ""}">🛡️ Rủi ro (${wb.risks.length})</a>
        <a href="#event/${esc(ev.id)}/checklist" class="subtab-btn ${tab === "checklist" ? "is-active" : ""}">✅ Checklist (${ckDone}/${ckTotal})</a>
        <a href="#event/${esc(ev.id)}/guests" class="subtab-btn ${tab === "guests" ? "is-active" : ""}">🎤 BGK & Mentor (${eventPartners.length})</a>
      </nav>

      ${tabBodyHtml}
    `;

    // Bind inline sheet edits
    appEl.querySelectorAll(".js-tl-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.timeline[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState();
        showToast("Đã lưu thay đổi Timeline!");
      });
    });
    appEl.querySelectorAll(".js-del-tl").forEach((btn) => {
      btn.addEventListener("click", () => {
        wb.timeline.splice(Number(btn.dataset.idx), 1);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-bg-cell").forEach((el) => {
      el.addEventListener("input", () => {
        const idx = Number(el.dataset.idx);
        const field = el.dataset.field;
        const val = field === "qty" || field === "unitPrice" || field === "actual" ? Number(el.value) || 0 : el.value;
        wb.budget[idx][field] = val;
        saveState();
        const line = (Number(wb.budget[idx].qty) || 0) * (Number(wb.budget[idx].unitPrice) || 0);
        const lineEl = appEl.querySelector(`.js-bg-line-total[data-idx="${idx}"]`);
        if (lineEl) lineEl.textContent = formatVnd(line);
        const tEst = wb.budget.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
        const tAct = wb.budget.reduce((s, r) => s + (Number(r.actual) || 0), 0);
        const estEl = document.getElementById("budget-total-est");
        const actEl = document.getElementById("budget-total-act");
        const diffEl = document.getElementById("budget-total-diff");
        if (estEl) estEl.textContent = formatVnd(tEst);
        if (actEl) actEl.textContent = formatVnd(tAct);
        if (diffEl) diffEl.textContent = formatVnd(tEst - tAct);
      });
    });
    appEl.querySelectorAll(".js-del-bg").forEach((btn) => {
      btn.addEventListener("click", () => {
        wb.budget.splice(Number(btn.dataset.idx), 1);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-rk-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.risks[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState();
        showToast("Đã lưu ma trận rủi ro!");
      });
    });
    appEl.querySelectorAll(".js-del-rk").forEach((btn) => {
      btn.addEventListener("click", () => {
        wb.risks.splice(Number(btn.dataset.idx), 1);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-ck-toggle").forEach((cb) => {
      cb.addEventListener("change", () => {
        wb.checklist[Number(cb.dataset.idx)].done = cb.checked;
        saveState();
        renderApp();
      });
    });
    appEl.querySelectorAll(".js-ck-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.checklist[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState();
        showToast("Đã lưu Checklist!");
      });
    });
    appEl.querySelectorAll(".js-del-ck").forEach((btn) => {
      btn.addEventListener("click", () => {
        wb.checklist.splice(Number(btn.dataset.idx), 1);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-ev-partner-status").forEach((sel) => {
      sel.addEventListener("change", () => {
        const found = state.prPartners.find((p) => p.id === sel.dataset.id);
        if (found) {
          found.status = sel.value;
          saveState();
          showToast("Đã cập nhật trạng thái BGK/Mentor!");
        }
      });
    });

    const addBtn = document.getElementById("ev-add-row");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (tab === "timeline") {
          wb.timeline.push({ id: `tl-${Date.now()}`, time: "Mốc mới", item: "", team: "Event", owner: "", status: "Chưa bắt đầu", note: "" });
        } else if (tab === "budget") {
          wb.budget.push({ id: `bg-${Date.now()}`, item: "Hạng mục mới", category: "Hậu cần", qty: 1, unitPrice: 0, actual: 0, status: "Chờ duyệt", note: "" });
        } else if (tab === "risks") {
          wb.risks.push({ id: `rk-${Date.now()}`, risk: "", level: "Trung bình", prevention: "", planB: "", owner: "", status: "Đang theo dõi" });
        } else if (tab === "checklist") {
          wb.checklist.push({ id: `ck-${Date.now()}`, done: false, title: "Đầu việc mới", team: "Event", owner: "", due: ev.date || "", note: "" });
        }
        saveState();
        renderApp();
      });
    }

    const addGuestBtn = document.getElementById("ev-add-guest");
    if (addGuestBtn) {
      addGuestBtn.addEventListener("click", () => openPrPartnerModal(ctx, null, ev.id));
    }

    const exportBtn = document.getElementById("ev-export-csv");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        if (tab === "timeline") {
          downloadCsv(`${ev.id}-timeline.csv`, [
            ["Thời gian", "Hạng mục", "Mảng", "Phụ trách", "Trạng thái", "Ghi chú"],
            ...wb.timeline.map((r) => [r.time, r.item, r.team, r.owner, r.status, r.note]),
          ]);
        } else if (tab === "budget") {
          downloadCsv(`${ev.id}-tai-chinh.csv`, [
            ["Hạng mục", "Phân loại", "SL", "Đơn giá", "Thành tiền", "Thực chi", "Trạng thái", "Ghi chú"],
            ...wb.budget.map((r) => [r.item, r.category, r.qty, r.unitPrice, (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), r.actual, r.status, r.note]),
          ]);
        } else if (tab === "risks") {
          downloadCsv(`${ev.id}-rui-ro.csv`, [
            ["Rủi ro", "Mức độ", "Phòng ngừa", "Plan B", "Người xử lý", "Trạng thái"],
            ...wb.risks.map((r) => [r.risk, r.level, r.prevention, r.planB, r.owner, r.status]),
          ]);
        } else if (tab === "checklist") {
          downloadCsv(`${ev.id}-checklist.csv`, [
            ["Hoàn thành", "Đầu việc", "Mảng", "Phụ trách", "Deadline", "Ghi chú"],
            ...wb.checklist.map((r) => [r.done ? "TRUE" : "FALSE", r.title, r.team, r.owner, r.due, r.note]),
          ]);
        }
        showToast("Đã tải file CSV — mở trực tiếp trên Google Sheets được ngay!");
      });
    }

    const toggleLockBtn = document.getElementById("ev-toggle-lock");
    if (toggleLockBtn) {
      toggleLockBtn.addEventListener("click", () => {
        ev.lockedForMembers = !ev.lockedForMembers;
        saveState();
        showToast(
          ev.lockedForMembers
            ? `🔒 Đã cấm thành viên truy cập dữ liệu "${ev.name}".`
            : `🔓 Đã mở lại quyền truy cập "${ev.name}" cho thành viên.`
        );
        renderApp();
      });
    }

    ctx.bindActionButtons(me);
  }

  // ---------- 2. HR FULL-CLUB KEEPTRACK SHEET (117 Members) ----------
  const hrFilter = { query: "", ban: "all", gen: "all", onlyMissingCol: "all" };

  function renderHrKeepTrackPanel(ctx, mountEl) {
    const { state, me, esc, normText, saveState, showToast, openModal, renderApp } = ctx;
    const tracker = state.hrTracker;
    const roster = state.clubRoster || [];
    const cols = tracker.columns || [];
    const hrReadOnly =
      me.role !== "admin" &&
      ((state.accessControl && state.accessControl.hrKeepTrackReadOnly) || me.canEditSheets === false);

    mountEl.innerHTML = `
      <div class="sheet-card">
        <div class="sheet-toolbar">
          <div>
            <strong>📊 Sheet KeepTrack Toàn CLB (${roster.length} thành viên)</strong>
            <span class="person-sub" style="margin-left:8px;">
              ${hrReadOnly ? "🔒 Trưởng ban Operation đang đặt bảng ở chế độ Chỉ xem" : "Chỉ cần tick ✓ trực tiếp vào ô để theo dõi tương tác, điểm danh & tiền áo"}
            </span>
          </div>
          <div class="section-actions">
            <button type="button" id="hr-copy-missing" class="btn btn-yellow btn-sm">Copy tên chưa tick</button>
            <button type="button" id="hr-export-csv" class="btn btn-soft btn-sm">Xuất CSV</button>
            ${!hrReadOnly ? `<button type="button" id="hr-add-col" class="btn btn-primary btn-sm">+ Thêm cột theo dõi</button>` : ""}
          </div>
        </div>

        <div style="padding:12px 16px;border-bottom:1.4px solid var(--border-soft);background:#fffdf9;">
          <div class="google-search-row">
            <div class="google-search-box">
              <input id="hr-kt-search" type="search" value="${esc(hrFilter.query)}" placeholder="Tìm theo họ tên, MSSV, Gmail hoặc mảng..." />
              <button id="hr-kt-clear" type="button" class="google-clear-btn ${hrFilter.query ? "" : "hidden"}">✕</button>
              <button type="button" class="google-search-cap" aria-label="Tìm">🔍</button>
            </div>

            <select id="hr-kt-ban" class="select-pill" aria-label="Lọc theo Ban">
              <option value="all" ${hrFilter.ban === "all" ? "selected" : ""}>Tất cả Ban (${roster.length})</option>
              <option value="Operation" ${hrFilter.ban === "Operation" ? "selected" : ""}>Ban Operation</option>
              <option value="Developer" ${hrFilter.ban === "Developer" ? "selected" : ""}>Ban Developer</option>
              <option value="Marcom" ${hrFilter.ban === "Marcom" ? "selected" : ""}>Ban Marcom</option>
              <option value="Inno" ${hrFilter.ban === "Inno" ? "selected" : ""}>Ban Inno / BĐH</option>
            </select>

            <select id="hr-kt-gen" class="select-pill" aria-label="Lọc theo Gen">
              <option value="all" ${hrFilter.gen === "all" ? "selected" : ""}>Mọi Gen</option>
              ${["3", "4", "5", "6"].map((g) => `<option value="${g}" ${hrFilter.gen === g ? "selected" : ""}>Gen ${g}</option>`).join("")}
            </select>

            <select id="hr-kt-missing" class="select-pill" aria-label="Lọc chưa tick">
              <option value="all" ${hrFilter.onlyMissingCol === "all" ? "selected" : ""}>Hiện tất cả</option>
              ${cols.map((c) => `<option value="${esc(c.id)}" ${hrFilter.onlyMissingCol === c.id ? "selected" : ""}>Chưa tick: ${esc(c.label)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div id="hr-kt-summary" class="sheet-summary-strip strip-green"></div>
        <div id="hr-kt-table-wrap" class="sheet-scroll"></div>
      </div>
    `;

    function getFilteredMembers() {
      const q = normText(hrFilter.query.trim());
      return roster.filter((m) => {
        if (hrFilter.ban !== "all" && m.ban !== hrFilter.ban) return false;
        if (hrFilter.gen !== "all" && String(m.gen) !== hrFilter.gen) return false;
        if (hrFilter.onlyMissingCol !== "all") {
          const checked = !!(tracker.checks[m.id] && tracker.checks[m.id][hrFilter.onlyMissingCol]);
          if (checked) return false;
        }
        if (q) {
          const hay = [m.name, m.mssv, m.email, m.ban, m.mang, `gen ${m.gen}`].map(normText).join(" ");
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function renderGrid() {
      const filtered = getFilteredMembers();
      const summaryEl = document.getElementById("hr-kt-summary");
      const wrapEl = document.getElementById("hr-kt-table-wrap");

      summaryEl.innerHTML =
        `<div class="sheet-metric">Đang xem: <strong>${filtered.length}/${roster.length}</strong></div>` +
        cols
          .map((c) => {
            const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
            const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
            return `<div class="sheet-metric">${esc(c.label)}: <strong>${done}/${filtered.length} (${pct}%)</strong></div>`;
          })
          .join("");

      wrapEl.innerHTML = `
        <table class="sheet-table">
          <thead>
            <tr>
              <th class="sheet-sticky-col" style="min-width:210px;">Thành viên</th>
              <th style="width:130px;">Ban / Mảng</th>
              <th style="width:72px;">Gen</th>
              ${cols
                .map((c) => {
                  const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
                  const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
                  const lockUi =
                    me.role === "admin"
                      ? `<button type="button" class="btn btn-ghost btn-xs js-hr-col-lock" data-cid="${esc(c.id)}" title="${c.locked ? "Đang khóa cột với thành viên (Bấm mở)" : "Bấm khóa cột đã hoàn thành"}" style="padding:1px 5px;margin-left:4px;">${c.locked ? "🔒" : "🔓"}</button>`
                      : c.locked
                      ? `<span title="Cột đã khóa bởi Admin"> 🔒</span>`
                      : "";
                  return `<th style="text-align:center;min-width:136px;">
                    <div>${esc(c.label)}${lockUi}</div>
                    <span class="col-pct">${done}/${filtered.length} (${pct}%)</span>
                  </th>`;
                })
                .join("")}
              <th style="min-width:170px;">Ghi chú HR</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((m) => {
                const rowChecks = tracker.checks[m.id] || {};
                const noteVal = (tracker.notes && tracker.notes[m.id]) || "";
                return `
                  <tr>
                    <td class="sheet-sticky-col">
                      <div style="font-weight:700;">${esc(m.name)}</div>
                      <div class="person-sub">${esc(m.mssv || m.id)}${m.email ? " · " + esc(m.email) : ""}</div>
                    </td>
                    <td>
                      <span class="pill pill-neutral">${esc(m.ban || "CLB")}${m.mang ? " · " + esc(m.mang) : ""}</span>
                    </td>
                    <td><strong>Gen ${esc(m.gen)}</strong></td>
                    ${cols
                      .map((c) => {
                        const cellDisabled = hrReadOnly || (me.role !== "admin" && c.locked);
                        return `
                        <td class="tick-cell" style="${c.locked ? "background:#f7f4ec;" : ""}">
                          <input
                            type="checkbox"
                            class="tick-box js-hr-tick"
                            data-mid="${esc(m.id)}"
                            data-cid="${esc(c.id)}"
                            ${rowChecks[c.id] ? "checked" : ""}
                            ${cellDisabled ? "disabled" : ""}
                            aria-label="${esc(m.name)} - ${esc(c.label)}"
                          />
                        </td>`;
                      })
                      .join("")}
                    <td>
                      <input class="cell-input js-hr-note" data-mid="${esc(m.id)}" value="${esc(noteVal)}" placeholder="Ghi chú..." ${hrReadOnly ? "disabled" : ""} />
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      `;

      wrapEl.querySelectorAll(".js-hr-col-lock").forEach((btn) => {
        btn.addEventListener("click", () => {
          const col = cols.find((c) => c.id === btn.dataset.cid);
          if (!col) return;
          col.locked = !col.locked;
          saveState();
          showToast(col.locked ? `🔒 Đã khóa cột "${col.label}" với thành viên.` : `🔓 Đã mở khóa cột "${col.label}".`);
          renderGrid();
        });
      });

      wrapEl.querySelectorAll(".js-hr-tick").forEach((cb) => {
        cb.addEventListener("change", () => {
          const mid = cb.dataset.mid;
          const cid = cb.dataset.cid;
          if (!tracker.checks[mid]) tracker.checks[mid] = {};
          tracker.checks[mid][cid] = cb.checked;
          saveState();
          renderGrid();
        });
      });

      wrapEl.querySelectorAll(".js-hr-note").forEach((inp) => {
        inp.addEventListener("change", () => {
          if (!tracker.notes) tracker.notes = {};
          tracker.notes[inp.dataset.mid] = inp.value;
          saveState();
        });
      });
    }

    const searchInp = document.getElementById("hr-kt-search");
    const clearBtn = document.getElementById("hr-kt-clear");
    searchInp.addEventListener("input", () => {
      hrFilter.query = searchInp.value;
      clearBtn.classList.toggle("hidden", !hrFilter.query);
      renderGrid();
    });
    clearBtn.addEventListener("click", () => {
      hrFilter.query = "";
      searchInp.value = "";
      clearBtn.classList.add("hidden");
      renderGrid();
    });
    document.getElementById("hr-kt-ban").addEventListener("change", (e) => {
      hrFilter.ban = e.target.value;
      renderGrid();
    });
    document.getElementById("hr-kt-gen").addEventListener("change", (e) => {
      hrFilter.gen = e.target.value;
      renderGrid();
    });
    document.getElementById("hr-kt-missing").addEventListener("change", (e) => {
      hrFilter.onlyMissingCol = e.target.value;
      renderGrid();
    });

    const addColBtn = document.getElementById("hr-add-col");
    if (addColBtn) {
      addColBtn.addEventListener("click", () => {
      openModal(
        `
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">+ Thêm cột KeepTrack mới</h2>
            <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
          </div>
          <div class="form-stack">
            <div class="field">
              <label for="f-col-label">Tên cột theo dõi *</label>
              <input id="f-col-label" type="text" required placeholder="VD: Cmt bài Giáng sinh CLB / Điểm danh họp 05/12" />
            </div>
            <div class="form-two-col">
              <div class="field">
                <label for="f-col-type">Loại</label>
                <select id="f-col-type">
                  <option value="Bài đăng">Bài đăng (Cmt / Share)</option>
                  <option value="Điểm danh">Điểm danh họp</option>
                  <option value="Sự kiện">Tham gia sự kiện</option>
                  <option value="Tài chính">Tiền áo / Quỹ</option>
                </select>
              </div>
              <div class="field">
                <label for="f-col-date">Ngày</label>
                <input id="f-col-date" type="date" />
              </div>
            </div>
            <div id="form-error" class="form-alert hidden" role="alert"></div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
            <button type="submit" class="btn btn-primary">Thêm cột</button>
          </div>
        `,
        (modalForm, modal) => {
          modalForm.onsubmit = (e) => {
            e.preventDefault();
            const label = document.getElementById("f-col-label").value.trim();
            if (!label) {
              const err = document.getElementById("form-error");
              err.textContent = "Vui lòng nhập tên cột theo dõi.";
              err.classList.remove("hidden");
              return;
            }
            tracker.columns.push({
              id: `col_${Date.now()}`,
              label,
              type: document.getElementById("f-col-type").value,
              date: document.getElementById("f-col-date").value,
              locked: false,
            });
            saveState();
            modal.close();
            showToast(`Đã thêm cột "${label}" vào HR KeepTrack!`);
            renderApp();
          };
        }
      );
      });
    }

    document.getElementById("hr-copy-missing").addEventListener("click", () => {
      const targetColId = hrFilter.onlyMissingCol !== "all" ? hrFilter.onlyMissingCol : (cols[0] && cols[0].id);
      const colObj = cols.find((c) => c.id === targetColId);
      const list = getFilteredMembers().filter((m) => !(tracker.checks[m.id] && tracker.checks[m.id][targetColId]));
      const text = `[NHẮC NHỞ HR · ${colObj ? colObj.label : "KeepTrack"}]\nCác bạn chưa hoàn thành (${list.length} người):\n` +
        list.map((m, i) => `${i + 1}. ${m.name} (${m.ban}${m.mang ? " - " + m.mang : ""})`).join("\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(`Đã copy danh sách ${list.length} bạn chưa tick!`));
      } else {
        showToast(`Có ${list.length} bạn chưa tick cột ${colObj ? colObj.label : ""}.`);
      }
    });

    document.getElementById("hr-export-csv").addEventListener("click", () => {
      const list = getFilteredMembers();
      downloadCsv("gdg-hust-hr-keeptrack.csv", [
        ["STT", "Họ và tên", "Ban", "Mảng", "Gen", "MSSV", "Email", ...cols.map((c) => c.label), "Ghi chú HR"],
        ...list.map((m) => [
          m.stt,
          m.name,
          m.ban,
          m.mang,
          m.gen,
          m.mssv,
          m.email,
          ...cols.map((c) => (tracker.checks[m.id] && tracker.checks[m.id][c.id] ? "TRUE" : "FALSE")),
          (tracker.notes && tracker.notes[m.id]) || "",
        ]),
      ]);
      showToast("Đã xuất bảng HR KeepTrack ra CSV!");
    });

    renderGrid();
  }

  // ---------- 3. PR PARTNER SHEET (BGK · Mentor · Khách mời · Support) ----------
  const prFilter = { eventId: "all", role: "all", status: "all" };

  function openPrPartnerModal(ctx, partnerId, defaultEventId) {
    const { state, esc, saveState, showToast, openModal, renderApp } = ctx;
    const { PR_ROLES, PR_STATUSES } = window.GDG_DATA;
    const existing = partnerId ? state.prPartners.find((p) => p.id === partnerId) : null;
    const p = existing || {
      eventId: defaultEventId || (state.events[5] && state.events[5].id) || state.events[0].id,
      name: "",
      role: "Mentor",
      org: "",
      contact: "",
      status: "Đã lên list",
      prOwner: "Nguyễn Anh Kiệt",
      note: "",
    };

    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">${existing ? "Cập nhật BGK / Mentor / Khách mời" : "+ Thêm BGK · Mentor · Khách mời"}</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <div class="field">
            <label for="f-pr-ev">Sự kiện *</label>
            <select id="f-pr-ev">
              ${state.events.map((e) => `<option value="${esc(e.id)}" ${p.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-name">Họ tên / Đơn vị *</label>
              <input id="f-pr-name" required value="${esc(p.name)}" placeholder="VD: Anh Nguyễn Minh Hoàng" />
            </div>
            <div class="field">
              <label for="f-pr-role">Vai trò</label>
              <select id="f-pr-role">
                ${PR_ROLES.map((r) => `<option value="${esc(r)}" ${p.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-org">Đơn vị / Công ty</label>
              <input id="f-pr-org" value="${esc(p.org)}" placeholder="VD: GDE / Alumni Gen 3" />
            </div>
            <div class="field">
              <label for="f-pr-contact">Liên hệ (Email / SĐT / FB)</label>
              <input id="f-pr-contact" value="${esc(p.contact)}" placeholder="email@example.com" />
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-status">Trạng thái xác nhận</label>
              <select id="f-pr-status">
                ${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-pr-owner">PR phụ trách</label>
              <input id="f-pr-owner" value="${esc(p.prOwner)}" />
            </div>
          </div>
          <div class="field">
            <label for="f-pr-note">Ghi chú & Support hậu cần</label>
            <textarea id="f-pr-note">${esc(p.note)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu vào Sheet PR</button>
        </div>
      `,
      (modalForm, modal) => {
        modalForm.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("f-pr-name").value.trim();
          if (!name) {
            const err = document.getElementById("form-error");
            err.textContent = "Vui lòng nhập họ tên hoặc đơn vị.";
            err.classList.remove("hidden");
            return;
          }
          const payload = {
            eventId: document.getElementById("f-pr-ev").value,
            name,
            role: document.getElementById("f-pr-role").value,
            org: document.getElementById("f-pr-org").value.trim(),
            contact: document.getElementById("f-pr-contact").value.trim(),
            status: document.getElementById("f-pr-status").value,
            prOwner: document.getElementById("f-pr-owner").value.trim(),
            note: document.getElementById("f-pr-note").value.trim(),
          };
          if (existing) Object.assign(existing, payload);
          else state.prPartners.unshift({ id: `pr-${Date.now()}`, ...payload });
          saveState();
          modal.close();
          showToast("Đã lưu thông tin BGK / Mentor / Khách mời!");
          renderApp();
        };
      }
    );
  }

  function renderPrPartnersPanel(ctx, mountEl) {
    const { state, me, esc, saveState, showToast, renderApp } = ctx;
    const { PR_ROLES, PR_STATUSES } = window.GDG_DATA;
    const prReadOnly =
      me.role !== "admin" &&
      ((state.accessControl && state.accessControl.prSheetReadOnly) || me.canEditSheets === false);

    const filtered = state.prPartners.filter((p) => {
      if (prFilter.eventId !== "all" && p.eventId !== prFilter.eventId) return false;
      if (prFilter.role !== "all" && p.role !== prFilter.role) return false;
      if (prFilter.status !== "all" && p.status !== prFilter.status) return false;
      return true;
    });

    const confirmedCount = filtered.filter((p) => p.status === "Đã xác nhận").length;

    mountEl.innerHTML = `
      <div class="sheet-card">
        <div class="sheet-toolbar">
          <div>
            <strong>🤝 Sheet PR · Quản lý BGK, Mentor, Khách mời & Support theo Sự kiện</strong>
            ${prReadOnly ? `<span class="person-sub" style="margin-left:8px;">🔒 Đang ở chế độ Chỉ xem</span>` : ""}
          </div>
          <div class="section-actions">
            <button type="button" id="pr-export-csv" class="btn btn-soft btn-sm">Xuất CSV</button>
            ${!prReadOnly ? `<button type="button" id="pr-add-partner" class="btn btn-primary btn-sm">+ Thêm BGK / Mentor / Khách mời</button>` : ""}
          </div>
        </div>

        <div class="sheet-summary-strip">
          <div class="sheet-metric">Tổng đối tác / khách mời: <strong>${filtered.length}</strong></div>
          <div class="sheet-metric">Đã xác nhận: <strong>${confirmedCount}</strong></div>
          <select id="pr-ev-filter" class="select-pill" style="padding:5px 10px;font-size:12.5px;">
            <option value="all" ${prFilter.eventId === "all" ? "selected" : ""}>Tất cả sự kiện</option>
            ${state.events.map((e) => `<option value="${esc(e.id)}" ${prFilter.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
          </select>
          <select id="pr-role-filter" class="select-pill" style="padding:5px 10px;font-size:12.5px;">
            <option value="all" ${prFilter.role === "all" ? "selected" : ""}>Mọi vai trò</option>
            ${PR_ROLES.map((r) => `<option value="${esc(r)}" ${prFilter.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
        </div>

        <div class="sheet-scroll">
          <table class="sheet-table">
            <thead>
              <tr>
                <th>Sự kiện</th>
                <th>Họ tên / Đơn vị</th>
                <th>Vai trò</th>
                <th>Tổ chức</th>
                <th>Liên hệ</th>
                <th style="width:155px;">Trạng thái</th>
                <th>PR phụ trách</th>
                <th>Ghi chú / Support</th>
                <th style="width:92px;"></th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((p) => {
                  const ev = state.events.find((e) => e.id === p.eventId);
                  return `
                    <tr>
                      <td>
                        <a href="#event/${esc(p.eventId)}/guests" style="color:var(--g-blue-ink);font-weight:700;text-decoration:underline;">
                          ${esc(ev ? ev.name : p.eventId)}
                        </a>
                      </td>
                      <td><strong>${esc(p.name)}</strong></td>
                      <td><span class="pill pill-red">${esc(p.role)}</span></td>
                      <td>${esc(p.org)}</td>
                      <td>${esc(p.contact)}</td>
                      <td>
                        <select class="cell-select js-pr-st" data-id="${esc(p.id)}" ${prReadOnly ? "disabled" : ""}>
                          ${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                        </select>
                      </td>
                      <td>${esc(p.prOwner)}</td>
                      <td>${esc(p.note)}</td>
                      <td>
                        ${!prReadOnly ? `<button type="button" class="btn btn-soft btn-xs js-pr-edit" data-id="${esc(p.id)}">Sửa</button>
                        <button type="button" class="btn btn-ghost btn-xs js-pr-del" data-id="${esc(p.id)}">✕</button>` : ""}
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("pr-ev-filter").addEventListener("change", (e) => {
      prFilter.eventId = e.target.value;
      renderPrPartnersPanel(ctx, mountEl);
    });
    document.getElementById("pr-role-filter").addEventListener("change", (e) => {
      prFilter.role = e.target.value;
      renderPrPartnersPanel(ctx, mountEl);
    });
    const addPartnerBtn = document.getElementById("pr-add-partner");
    if (addPartnerBtn) {
      addPartnerBtn.addEventListener("click", () => openPrPartnerModal(ctx, null, prFilter.eventId !== "all" ? prFilter.eventId : null));
    }
    mountEl.querySelectorAll(".js-pr-st").forEach((sel) => {
      sel.addEventListener("change", () => {
        const item = state.prPartners.find((p) => p.id === sel.dataset.id);
        if (item) {
          item.status = sel.value;
          saveState();
          showToast("Đã cập nhật trạng thái xác nhận!");
        }
      });
    });
    mountEl.querySelectorAll(".js-pr-edit").forEach((btn) => {
      btn.addEventListener("click", () => openPrPartnerModal(ctx, btn.dataset.id));
    });
    mountEl.querySelectorAll(".js-pr-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.prPartners = state.prPartners.filter((p) => p.id !== btn.dataset.id);
        saveState();
        renderApp();
      });
    });
    document.getElementById("pr-export-csv").addEventListener("click", () => {
      downloadCsv("gdg-hust-pr-partners.csv", [
        ["Sự kiện", "Họ tên", "Vai trò", "Đơn vị", "Liên hệ", "Trạng thái", "PR phụ trách", "Ghi chú"],
        ...filtered.map((p) => {
          const ev = state.events.find((e) => e.id === p.eventId);
          return [ev ? ev.name : p.eventId, p.name, p.role, p.org, p.contact, p.status, p.prOwner, p.note];
        }),
      ]);
      showToast("Đã xuất Sheet PR ra CSV!");
    });
  }

  // ---------- 4. PR CLUB MEETING MINUTES & REPORTS ----------
  function openMeetingModal(ctx, meetingId) {
    const { state, me, esc, saveState, showToast, openModal, renderApp } = ctx;
    const existing = meetingId ? state.meetings.find((m) => m.id === meetingId) : null;
    const mt = existing || {
      date: new Date().toISOString().slice(0, 10),
      title: "",
      scope: "Toàn CLB",
      recorder: `${me.name} (${me.team === "Chung" ? "Operation" : me.team})`,
      attendees: "",
      summary: "",
      decisions: "",
      postReport: "",
      actionItems: [],
    };
    const actionText = (mt.actionItems || []).map((a) => a.text).join("\n");

    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">${existing ? "Sửa biên bản & báo cáo họp" : "+ Ghi biên bản cuộc họp CLB"}</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <div class="field">
            <label for="f-mt-title">Tên cuộc họp *</label>
            <input id="f-mt-title" required value="${esc(mt.title)}" placeholder="VD: Họp Ban Operation chốt timeline Hackathon" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-mt-date">Ngày họp</label>
              <input id="f-mt-date" type="date" value="${esc(mt.date)}" />
            </div>
            <div class="field">
              <label for="f-mt-scope">Phạm vi</label>
              <select id="f-mt-scope">
                ${["Toàn CLB", "Ban Operation", "Liên ban", "Nội bộ mảng"]
                  .map((s) => `<option value="${s}" ${mt.scope === s ? "selected" : ""}>${s}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-mt-recorder">Thư ký PR ghi chép</label>
              <input id="f-mt-recorder" value="${esc(mt.recorder)}" />
            </div>
            <div class="field">
              <label for="f-mt-att">Thành phần tham dự</label>
              <input id="f-mt-att" value="${esc(mt.attendees)}" placeholder="VD: 19/22 thành viên Operation" />
            </div>
          </div>
          <div class="field">
            <label for="f-mt-summary">Tóm tắt nội dung họp</label>
            <textarea id="f-mt-summary">${esc(mt.summary)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-dec">Các quyết định đã chốt</label>
            <textarea id="f-mt-dec">${esc(mt.decisions)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-actions">Action Items sau họp (mỗi dòng 1 đầu việc)</label>
            <textarea id="f-mt-actions" placeholder="Chốt danh sách Mentor Hackathon&#10;Gửi form đăng ký chụp ảnh CLB">${esc(actionText)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-report">Báo cáo tóm tắt sau cuộc họp (để gửi group CLB)</label>
            <textarea id="f-mt-report">${esc(mt.postReport)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu biên bản họp</button>
        </div>
      `,
      (modalForm, modal) => {
        modalForm.onsubmit = (e) => {
          e.preventDefault();
          const title = document.getElementById("f-mt-title").value.trim();
          if (!title) {
            const err = document.getElementById("form-error");
            err.textContent = "Vui lòng nhập tên cuộc họp.";
            err.classList.remove("hidden");
            return;
          }
          const lines = document
            .getElementById("f-mt-actions")
            .value.split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
          const actionItems = lines.map((text, idx) => {
            const prev = (mt.actionItems || [])[idx];
            return prev && prev.text === text
              ? prev
              : { id: `ai-${Date.now()}-${idx}`, text, team: "PR", ownerId: "", due: "", convertedTaskId: "" };
          });
          const payload = {
            title,
            date: document.getElementById("f-mt-date").value,
            scope: document.getElementById("f-mt-scope").value,
            recorder: document.getElementById("f-mt-recorder").value.trim(),
            attendees: document.getElementById("f-mt-att").value.trim(),
            summary: document.getElementById("f-mt-summary").value.trim(),
            decisions: document.getElementById("f-mt-dec").value.trim(),
            postReport: document.getElementById("f-mt-report").value.trim(),
            actionItems,
          };
          if (existing) Object.assign(existing, payload);
          else state.meetings.unshift({ id: `mt-${Date.now()}`, ...payload });
          saveState();
          modal.close();
          showToast("Đã lưu biên bản & báo cáo cuộc họp!");
          renderApp();
        };
      }
    );
  }

  function renderMeetingsPanel(ctx, mountEl) {
    const { state, me, esc, formatDateVN, saveState, showToast, renderApp } = ctx;
    const prReadOnly =
      me.role !== "admin" &&
      ((state.accessControl && state.accessControl.prSheetReadOnly) || me.canEditSheets === false);
    const canRecord = me.role === "admin" || (me.team === "PR" && !prReadOnly);

    mountEl.innerHTML = `
      <div class="section-head" style="margin-bottom:14px;">
        <div>
          <strong>📝 Biên bản & Báo cáo Cuộc họp CLB (Mảng PR phụ trách lưu trữ)</strong>
          <p class="section-sub">Chỉ thuộc phạm vi mảng PR & Trưởng ban Operation. Lưu biên bản các buổi họp, báo cáo gửi group và chuyển Action Items thành việc giao.</p>
        </div>
        ${canRecord ? `<button type="button" id="add-meeting-btn" class="btn btn-primary btn-sm">+ Ghi biên bản họp mới</button>` : ""}
      </div>

      <div class="meetings-stack">
        ${state.meetings
          .map((mt) => {
            const lockedForMember = me.role !== "admin" && mt.lockedForMembers;
            if (lockedForMember) {
              return `
                <article class="meeting-card" style="background:#f6f2e8;border-style:dashed;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <div>
                      <span class="lock-badge">🔒 Biên bản đã khóa lưu trữ</span>
                      <h3 class="section-title" style="font-size:17px;margin-top:6px;">${esc(mt.title)} (${esc(formatDateVN(mt.date))})</h3>
                    </div>
                    <span class="person-sub">Trưởng ban Operation đã khóa quyền xem biên bản này</span>
                  </div>
                </article>`;
            }
            return `
            <article class="meeting-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
                <div>
                  <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:6px;">
                    <span class="pill pill-blue">📅 ${esc(formatDateVN(mt.date))}</span>
                    <span class="pill pill-yellow">${esc(mt.scope)}</span>
                    <span class="pill pill-neutral">✍️ ${esc(mt.recorder)}</span>
                    ${mt.lockedForMembers ? `<span class="lock-badge">🔒 Đang khóa với TV</span>` : ""}
                  </div>
                  <h3 class="section-title" style="font-size:19px;">${esc(mt.title)}</h3>
                  ${mt.attendees ? `<div class="person-sub" style="margin-top:3px;">👥 Tham dự: ${esc(mt.attendees)}</div>` : ""}
                </div>
                <div class="section-actions">
                  ${
                    me.role === "admin"
                      ? `<button type="button" class="btn ${mt.lockedForMembers ? "btn-red" : "btn-soft"} btn-sm js-lock-meeting" data-id="${esc(mt.id)}">${mt.lockedForMembers ? "🔒 Mở khóa" : "🔓 Khóa TV"}</button>`
                      : ""
                  }
                  <button type="button" class="btn btn-yellow btn-sm js-copy-report" data-id="${esc(mt.id)}">Copy báo cáo</button>
                  ${canRecord ? `<button type="button" class="btn btn-soft btn-sm js-edit-meeting" data-id="${esc(mt.id)}">Sửa</button>` : ""}
                </div>
              </div>

              <div class="meeting-grid">
                <div class="meeting-box"><strong>Tóm tắt nội dung</strong>\n${esc(mt.summary)}</div>
                <div class="meeting-box"><strong>Quyết định đã chốt</strong>\n${esc(mt.decisions)}</div>
              </div>

              ${
                mt.actionItems && mt.actionItems.length > 0
                  ? `<div style="display:grid;gap:7px;">
                      <strong style="font-size:13px;">⚡ Action Items sau cuộc họp</strong>
                      ${mt.actionItems
                        .map(
                          (ai) => `
                          <div class="action-item-row">
                            <span>• ${esc(ai.text)} ${ai.due ? `<span class="person-sub">(Hạn ${esc(formatDateVN(ai.due))})</span>` : ""}</span>
                            ${
                              ai.convertedTaskId
                                ? `<span class="pill pill-green">✓ Đã giao việc (${esc(ai.convertedTaskId)})</span>`
                                : me.role === "admin"
                                ? `<button type="button" class="btn btn-primary btn-xs js-convert-action" data-mid="${esc(mt.id)}" data-aid="${esc(ai.id)}">Chuyển thành Task →</button>`
                                : ""
                            }
                          </div>`
                        )
                        .join("")}
                    </div>`
                  : ""
              }

              ${
                mt.postReport
                  ? `<div class="meeting-box" style="background:var(--g-green-soft);border-color:var(--g-green);"><strong>📢 Báo cáo tóm tắt sau cuộc họp</strong>\n${esc(mt.postReport)}</div>`
                  : ""
              }
            </article>
          `;
          })
          .join("")}
      </div>
    `;

    const addBtn = document.getElementById("add-meeting-btn");
    if (addBtn) addBtn.addEventListener("click", () => openMeetingModal(ctx, null));

    mountEl.querySelectorAll(".js-lock-meeting").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.id);
        if (!mt) return;
        mt.lockedForMembers = !mt.lockedForMembers;
        saveState();
        showToast(mt.lockedForMembers ? "🔒 Đã khóa biên bản họp này với thành viên." : "🔓 Đã mở lại biên bản họp.");
        renderApp();
      });
    });

    mountEl.querySelectorAll(".js-edit-meeting").forEach((btn) => {
      btn.addEventListener("click", () => openMeetingModal(ctx, btn.dataset.id));
    });

    mountEl.querySelectorAll(".js-copy-report").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.id);
        if (!mt) return;
        const text = mt.postReport || `[BÁO CÁO HỌP: ${mt.title}]\n${mt.summary}\nQuyết định:\n${mt.decisions}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast("Đã copy báo cáo sau cuộc họp!"));
        } else {
          showToast("Đã chuẩn bị báo cáo cuộc họp.");
        }
      });
    });

    mountEl.querySelectorAll(".js-convert-action").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.mid);
        const ai = mt && mt.actionItems.find((a) => a.id === btn.dataset.aid);
        if (ai && ctx.openTaskModalFromAction) {
          ctx.openTaskModalFromAction(mt, ai);
        }
      });
    });
  }

  window.GDG_SHEETS = {
    renderEventWorkspace,
    renderHrKeepTrackPanel,
    renderPrPartnersPanel,
    renderMeetingsPanel,
    openPrPartnerModal,
    openMeetingModal,
    downloadCsv,
  };
})();
