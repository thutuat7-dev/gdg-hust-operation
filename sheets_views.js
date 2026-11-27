(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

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
    return (Number(num) || 0).toLocaleString("vi-VN") + " đ";
  }

  // ---------- 1. EVENT MINI-SHEET WORKSPACE (#event/<id>) ----------
  function renderEventWorkspace(ctx, eventId, activeTab) {
    const { state, me, esc, formatRangeVN, badgeClass, saveState, showToast, renderApp } = ctx;
    const { PR_ROLES, PR_STATUSES, createDefaultEventWorkbook } = window.GDG_DATA;

    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) {
      window.location.hash = "#events";
      return;
    }

    if (me.role !== "admin" && (ev.lockedForMembers || me.canViewEvents === false)) {
      document.getElementById("app").innerHTML = `
        <div class="lock-panel">
          <div class="metric-icon mi-neutral" style="margin:0 auto 12px;width:40px;height:40px;background:var(--bg-subtle);">${ICONS.lock}</div>
          <h1 class="page-title" style="font-size:19px;margin-bottom:6px;">${esc(ev.name)}</h1>
          <p style="margin:0 0 18px;color:var(--ink-muted);font-size:13.5px;">
            Dữ liệu sự kiện này đã được Trưởng ban Operation khóa quyền xem.
          </p>
          <a href="#events" class="btn">${ICONS.arrowLeft}<span>Quay lại Sự kiện</span></a>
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
    const defaultTab = me.team === "PR" ? "guests" : me.team === "HR" ? "checklist" : "timeline";
    const tab = ["timeline", "budget", "risks", "checklist", "guests"].includes(activeTab) ? activeTab : defaultTab;

    const totalBudget = wb.budget.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
    const totalActual = wb.budget.reduce((sum, r) => sum + (Number(r.actual) || 0), 0);
    const ckDone = wb.checklist.filter((c) => c.done).length;
    const ckTotal = wb.checklist.length;
    const eventPartners = state.prPartners.filter((p) => p.eventId === ev.id);
    const canEdit = me.role === "admin" || (me.canEditSheets !== false && !ev.lockedForMembers);

    let tabBody = "";

    if (tab === "timeline") {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-bar">
            <span style="font-weight:600;font-size:13.5px;">Kịch bản & Mốc thời gian</span>
            <div style="display:flex;gap:8px;">
              <button type="button" id="ev-export-csv" class="btn btn-sm">${ICONS.download}<span>CSV</span></button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm dòng</span></button>` : ""}
            </div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th style="width:135px;">Thời gian</th>
                  <th>Hoạt động</th>
                  <th style="width:105px;">Mảng</th>
                  <th style="width:165px;">Phụ trách</th>
                  <th style="width:140px;">Trạng thái</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:44px;"></th>` : ""}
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
                          ${["Event", "HR", "PR", "Marcom", "Chung"].map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-tl-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" ${canEdit ? "" : "disabled"} /></td>
                      ${canEdit ? `<td><button type="button" class="icon-btn js-del-tl" style="width:28px;height:28px;border:0;" data-idx="${idx}" aria-label="Xóa">${ICONS.trash}</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "budget") {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-bar">
            <span style="font-weight:600;font-size:13.5px;">Dự trù & Quyết toán</span>
            <div style="display:flex;gap:8px;">
              <button type="button" id="ev-export-csv" class="btn btn-sm">${ICONS.download}<span>CSV</span></button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm khoản mục</span></button>` : ""}
            </div>
          </div>
          <div class="sheet-totals">
            <span>Dự trù: <strong id="budget-total-est">${formatVnd(totalBudget)}</strong></span>
            <span>Thực chi: <strong id="budget-total-act">${formatVnd(totalActual)}</strong></span>
            <span>Chênh lệch: <strong id="budget-total-diff">${formatVnd(totalBudget - totalActual)}</strong></span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Khoản mục</th>
                  <th style="width:120px;">Nhóm</th>
                  <th style="width:70px;">SL</th>
                  <th style="width:125px;">Đơn giá</th>
                  <th style="width:130px;">Thành tiền</th>
                  <th style="width:125px;">Thực chi</th>
                  <th style="width:125px;">Trạng thái</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:44px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.budget
                  .map((row, idx) => {
                    const line = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
                    return `
                      <tr>
                        <td><input class="cell-input js-bg-cell" data-idx="${idx}" data-field="item" value="${esc(row.item)}" ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="category" ${canEdit ? "" : "disabled"}>
                            ${["Hậu cần", "In ấn", "Quà tặng", "Giải thưởng", "Truyền thông", "Dự phòng", "Khác"].map((c) => `<option value="${c}" ${row.category === c ? "selected" : ""}>${c}</option>`).join("")}
                          </select>
                        </td>
                        <td><input type="number" min="0" class="cell-input js-bg-cell" data-idx="${idx}" data-field="qty" value="${esc(row.qty)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="unitPrice" value="${esc(row.unitPrice)}" ${canEdit ? "" : "disabled"} /></td>
                        <td style="padding-left:14px;"><strong class="js-bg-line-total" data-idx="${idx}">${formatVnd(line)}</strong></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="actual" value="${esc(row.actual)}" ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                            ${["Chờ duyệt", "Đã duyệt", "Đã tạm ứng", "Đã quyết toán", "Dự phòng"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                          </select>
                        </td>
                        <td><input class="cell-input js-bg-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" ${canEdit ? "" : "disabled"} /></td>
                        ${canEdit ? `<td><button type="button" class="icon-btn js-del-bg" style="width:28px;height:28px;border:0;" data-idx="${idx}" aria-label="Xóa">${ICONS.trash}</button></td>` : ""}
                      </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "risks") {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-bar">
            <span style="font-weight:600;font-size:13.5px;">Rủi ro & Phương án dự phòng</span>
            <div style="display:flex;gap:8px;">
              <button type="button" id="ev-export-csv" class="btn btn-sm">${ICONS.download}<span>CSV</span></button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm rủi ro</span></button>` : ""}
            </div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Rủi ro</th>
                  <th style="width:110px;">Mức độ</th>
                  <th>Phòng ngừa</th>
                  <th>Plan B</th>
                  <th style="width:150px;">Phụ trách</th>
                  <th style="width:130px;">Trạng thái</th>
                  ${canEdit ? `<th style="width:44px;"></th>` : ""}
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
                          ${["Cao", "Trung bình", "Thấp"].map((lv) => `<option value="${lv}" ${row.level === lv ? "selected" : ""}>${lv}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="prevention" value="${esc(row.prevention)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="planB" value="${esc(row.planB)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-rk-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Đang theo dõi", "Đã kiểm soát", "Đang xảy ra"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                        </select>
                      </td>
                      ${canEdit ? `<td><button type="button" class="icon-btn js-del-rk" style="width:28px;height:28px;border:0;" data-idx="${idx}" aria-label="Xóa">${ICONS.trash}</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "checklist") {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-bar">
            <span style="font-weight:600;font-size:13.5px;">Checklist chuẩn bị (${ckDone}/${ckTotal})</span>
            <div style="display:flex;gap:8px;">
              <button type="button" id="ev-export-csv" class="btn btn-sm">${ICONS.download}<span>CSV</span></button>
              ${canEdit ? `<button type="button" id="ev-add-row" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm mục</span></button>` : ""}
            </div>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th style="width:52px;text-align:center;">Xong</th>
                  <th>Hạng mục</th>
                  <th style="width:105px;">Mảng</th>
                  <th style="width:160px;">Phụ trách</th>
                  <th style="width:130px;">Hạn</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:44px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.checklist
                  .map(
                    (row, idx) => `
                    <tr>
                      <td class="tick-cell"><input type="checkbox" class="tick-box js-ck-toggle" data-idx="${idx}" ${row.done ? "checked" : ""} ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="title" value="${esc(row.title)}" style="${row.done ? "text-decoration:line-through;opacity:0.55;" : ""}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-ck-cell" data-idx="${idx}" data-field="team" ${canEdit ? "" : "disabled"}>
                          ${["Event", "HR", "PR", "Marcom"].map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input type="date" class="cell-input js-ck-cell" data-idx="${idx}" data-field="due" value="${esc(row.due)}" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" ${canEdit ? "" : "disabled"} /></td>
                      ${canEdit ? `<td><button type="button" class="icon-btn js-del-ck" style="width:28px;height:28px;border:0;" data-idx="${idx}" aria-label="Xóa">${ICONS.trash}</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-bar">
            <span style="font-weight:600;font-size:13.5px;">BGK · Mentor · Khách mời</span>
            ${canEdit ? `<button type="button" id="ev-add-guest" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm khách mời</span></button>` : ""}
          </div>
          ${
            eventPartners.length === 0
              ? `<div class="empty-box">${window.GDG_ART.emptyStateArt()}<span>Chưa có khách mời hoặc mentor cho sự kiện này</span></div>`
              : `<div class="sheet-scroll">
                  <table class="sheet-table">
                    <thead>
                      <tr>
                        <th>Họ tên / Đơn vị</th>
                        <th>Vai trò</th>
                        <th>Tổ chức</th>
                        <th>Liên hệ</th>
                        <th style="width:150px;">Trạng thái</th>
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
                            <td><span class="badge badge-blue">${esc(p.role)}</span></td>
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
      <div class="page-bar">
        <div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
            <a href="#events" class="btn btn-subtle btn-sm">${ICONS.arrowLeft}<span>Sự kiện</span></a>
            <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
            <span class="date-tag">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
            ${ev.lockedForMembers ? `<span class="badge badge-neutral">${ICONS.lock}<span>Đang khóa TV</span></span>` : ""}
          </div>
          <h1 class="page-title">${esc(ev.name)}</h1>
          ${ev.note ? `<div class="page-meta-inline">${esc(ev.note)}</div>` : ""}
        </div>

        <div style="display:flex;align-items:center;gap:8px;">
          ${ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Sheet gốc ${ICONS.external}</a>` : ""}
          ${
            me.role === "admin"
              ? `<button type="button" id="ev-toggle-lock" class="btn btn-sm ${ev.lockedForMembers ? "btn-danger-soft" : ""}" title="Khóa hoặc mở quyền xem của thành viên">
                  ${ev.lockedForMembers ? ICONS.lock : ICONS.unlock}
                  <span>${ev.lockedForMembers ? "Mở khóa TV" : "Khóa TV"}</span>
                </button>
                <button type="button" class="icon-btn js-edit-event" data-event-id="${esc(ev.id)}" title="Chỉnh sửa sự kiện">${ICONS.edit}</button>`
              : ""
          }
        </div>
      </div>

      <nav class="underline-tabs" aria-label="Sheet sự kiện">
        <a href="#event/${esc(ev.id)}/timeline" class="u-tab ${tab === "timeline" ? "is-active" : ""}">Timeline (${wb.timeline.length})</a>
        <a href="#event/${esc(ev.id)}/budget" class="u-tab ${tab === "budget" ? "is-active" : ""}">Dự trù tài chính (${formatVnd(totalBudget)})</a>
        <a href="#event/${esc(ev.id)}/risks" class="u-tab ${tab === "risks" ? "is-active" : ""}">Rủi ro (${wb.risks.length})</a>
        <a href="#event/${esc(ev.id)}/checklist" class="u-tab ${tab === "checklist" ? "is-active" : ""}">Checklist (${ckDone}/${ckTotal})</a>
        <a href="#event/${esc(ev.id)}/guests" class="u-tab ${tab === "guests" ? "is-active" : ""}">BGK & Mentor (${eventPartners.length})</a>
      </nav>

      ${tabBody}
    `;

    appEl.querySelectorAll(".js-tl-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.timeline[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState();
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
        const f = el.dataset.field;
        wb.budget[idx][f] = f === "qty" || f === "unitPrice" || f === "actual" ? Number(el.value) || 0 : el.value;
        saveState();
        const line = (Number(wb.budget[idx].qty) || 0) * (Number(wb.budget[idx].unitPrice) || 0);
        const lineEl = appEl.querySelector(`.js-bg-line-total[data-idx="${idx}"]`);
        if (lineEl) lineEl.textContent = formatVnd(line);
        const tEst = wb.budget.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
        const tAct = wb.budget.reduce((s, r) => s + (Number(r.actual) || 0), 0);
        document.getElementById("budget-total-est").textContent = formatVnd(tEst);
        document.getElementById("budget-total-act").textContent = formatVnd(tAct);
        document.getElementById("budget-total-diff").textContent = formatVnd(tEst - tAct);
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
          showToast("Đã lưu");
        }
      });
    });

    const addBtn = document.getElementById("ev-add-row");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (tab === "timeline") wb.timeline.push({ id: `tl-${Date.now()}`, time: "", item: "", team: "Event", owner: "", status: "Chưa bắt đầu", note: "" });
        else if (tab === "budget") wb.budget.push({ id: `bg-${Date.now()}`, item: "", category: "Hậu cần", qty: 1, unitPrice: 0, actual: 0, status: "Chờ duyệt", note: "" });
        else if (tab === "risks") wb.risks.push({ id: `rk-${Date.now()}`, risk: "", level: "Trung bình", prevention: "", planB: "", owner: "", status: "Đang theo dõi" });
        else if (tab === "checklist") wb.checklist.push({ id: `ck-${Date.now()}`, done: false, title: "", team: "Event", owner: "", due: ev.date || "", note: "" });
        saveState();
        renderApp();
      });
    }

    const addGuestBtn = document.getElementById("ev-add-guest");
    if (addGuestBtn) addGuestBtn.addEventListener("click", () => openPrPartnerModal(ctx, null, ev.id));

    const exportBtn = document.getElementById("ev-export-csv");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        if (tab === "timeline") downloadCsv(`${ev.id}-timeline.csv`, [["Thời gian", "Hoạt động", "Mảng", "Phụ trách", "Trạng thái", "Ghi chú"], ...wb.timeline.map((r) => [r.time, r.item, r.team, r.owner, r.status, r.note])]);
        else if (tab === "budget") downloadCsv(`${ev.id}-tai-chinh.csv`, [["Khoản mục", "Nhóm", "SL", "Đơn giá", "Thành tiền", "Thực chi", "Trạng thái", "Ghi chú"], ...wb.budget.map((r) => [r.item, r.category, r.qty, r.unitPrice, (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), r.actual, r.status, r.note])]);
        else if (tab === "risks") downloadCsv(`${ev.id}-rui-ro.csv`, [["Rủi ro", "Mức độ", "Phòng ngừa", "Plan B", "Phụ trách", "Trạng thái"], ...wb.risks.map((r) => [r.risk, r.level, r.prevention, r.planB, r.owner, r.status])]);
        else if (tab === "checklist") downloadCsv(`${ev.id}-checklist.csv`, [["Xong", "Hạng mục", "Mảng", "Phụ trách", "Hạn", "Ghi chú"], ...wb.checklist.map((r) => [r.done ? "TRUE" : "FALSE", r.title, r.team, r.owner, r.due, r.note])]);
        showToast("Đã tải file CSV");
      });
    }

    const toggleLockBtn = document.getElementById("ev-toggle-lock");
    if (toggleLockBtn) {
      toggleLockBtn.addEventListener("click", () => {
        ev.lockedForMembers = !ev.lockedForMembers;
        saveState();
        showToast(ev.lockedForMembers ? "Đã khóa quyền xem thành viên" : "Đã mở quyền xem cho thành viên");
        renderApp();
      });
    }

    ctx.bindActionButtons(me);
  }

  // ---------- 2. HR KEEPTRACK SHEET (117 Members) ----------
  const hrFilter = { query: "", ban: "all", gen: "all", onlyMissingCol: "all" };

  function renderHrKeepTrackPanel(ctx, mountEl) {
    const { state, me, esc, normText, saveState, showToast, openModal, renderApp } = ctx;
    const tracker = state.hrTracker;
    const roster = state.clubRoster || [];
    const cols = tracker.columns || [];
    const hrReadOnly =
      me.role !== "admin" && ((state.accessControl && state.accessControl.hrKeepTrackReadOnly) || me.canEditSheets === false);

    mountEl.innerHTML = `
      <div class="filter-bar">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
          <div class="search-field">
            <span class="search-field-icon">${ICONS.search}</span>
            <input id="hr-kt-search" type="search" value="${esc(hrFilter.query)}" placeholder="Tìm tên, MSSV, Gmail..." />
            <button id="hr-kt-clear" type="button" class="search-clear ${hrFilter.query ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
          </div>

          <select id="hr-kt-ban" class="select-clean">
            <option value="all" ${hrFilter.ban === "all" ? "selected" : ""}>Tất cả Ban (${roster.length})</option>
            <option value="Operation" ${hrFilter.ban === "Operation" ? "selected" : ""}>Operation</option>
            <option value="Developer" ${hrFilter.ban === "Developer" ? "selected" : ""}>Developer</option>
            <option value="Marcom" ${hrFilter.ban === "Marcom" ? "selected" : ""}>Marcom</option>
            <option value="Inno" ${hrFilter.ban === "Inno" ? "selected" : ""}>Inno / BĐH</option>
          </select>

          <select id="hr-kt-gen" class="select-clean">
            <option value="all" ${hrFilter.gen === "all" ? "selected" : ""}>Mọi Gen</option>
            ${["3", "4", "5", "6"].map((g) => `<option value="${g}" ${hrFilter.gen === g ? "selected" : ""}>Gen ${g}</option>`).join("")}
          </select>

          <select id="hr-kt-missing" class="select-clean">
            <option value="all" ${hrFilter.onlyMissingCol === "all" ? "selected" : ""}>Mọi trạng thái</option>
            ${cols.map((c) => `<option value="${esc(c.id)}" ${hrFilter.onlyMissingCol === c.id ? "selected" : ""}>Chưa tick: ${esc(c.label)}</option>`).join("")}
          </select>
        </div>

        <div style="display:flex;align-items:center;gap:8px;">
          <button type="button" id="hr-copy-missing" class="btn btn-sm" title="Copy danh sách chưa tick">${ICONS.copy}<span>Copy chưa tick</span></button>
          <button type="button" id="hr-export-csv" class="btn btn-sm">${ICONS.download}<span>CSV</span></button>
          ${!hrReadOnly ? `<button type="button" id="hr-add-col" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm cột</span></button>` : ""}
        </div>
      </div>

      <div class="sheet-card">
        <div id="hr-kt-summary" class="sheet-totals"></div>
        <div id="hr-kt-table-wrap" class="sheet-scroll"></div>
      </div>
    `;

    function getFiltered() {
      const q = normText(hrFilter.query.trim());
      return roster.filter((m) => {
        if (hrFilter.ban !== "all" && m.ban !== hrFilter.ban) return false;
        if (hrFilter.gen !== "all" && String(m.gen) !== hrFilter.gen) return false;
        if (hrFilter.onlyMissingCol !== "all" && tracker.checks[m.id] && tracker.checks[m.id][hrFilter.onlyMissingCol]) return false;
        if (q && ![m.name, m.mssv, m.email, m.ban, m.mang].map(normText).join(" ").includes(q)) return false;
        return true;
      });
    }

    function renderGrid() {
      const filtered = getFiltered();
      document.getElementById("hr-kt-summary").innerHTML =
        `<span>Hiển thị: <strong>${filtered.length}/${roster.length}</strong></span>` +
        cols
          .map((c) => {
            const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
            const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
            return `<span>${esc(c.label)}: <strong>${done}/${filtered.length} (${pct}%)</strong></span>`;
          })
          .join("");

      const wrapEl = document.getElementById("hr-kt-table-wrap");
      wrapEl.innerHTML = `
        <table class="sheet-table">
          <thead>
            <tr>
              <th class="sheet-sticky-col" style="min-width:205px;">Thành viên</th>
              <th style="width:125px;">Ban · Mảng</th>
              <th style="width:65px;">Gen</th>
              ${cols
                .map((c) => {
                  const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
                  const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
                  const lockControl =
                    me.role === "admin"
                      ? `<button type="button" class="text-link-btn js-hr-col-lock" data-cid="${esc(c.id)}" style="margin-left:5px;vertical-align:middle;" title="${c.locked ? "Mở khóa cột" : "Khóa cột"}">${c.locked ? ICONS.lock : ICONS.unlock}</button>`
                      : c.locked
                      ? `<span style="margin-left:4px;vertical-align:middle;opacity:0.65;">${ICONS.lock}</span>`
                      : "";
                  return `<th style="text-align:center;min-width:130px;">
                    <div>${esc(c.label)}${lockControl}</div>
                    <span class="col-pct">${pct}% (${done}/${filtered.length})</span>
                  </th>`;
                })
                .join("")}
              <th style="min-width:160px;">Ghi chú</th>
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
                      <div style="font-weight:600;">${esc(m.name)}</div>
                      <div style="font-size:11.5px;color:var(--ink-muted);">${esc(m.mssv || m.id)}</div>
                    </td>
                    <td><span class="badge badge-neutral">${esc(m.ban || "CLB")}${m.mang ? " · " + esc(m.mang) : ""}</span></td>
                    <td>G${esc(m.gen)}</td>
                    ${cols
                      .map((c) => {
                        const disabled = hrReadOnly || (me.role !== "admin" && c.locked);
                        return `<td class="tick-cell" style="${c.locked ? "background:#faf9f6;" : ""}">
                          <input type="checkbox" class="tick-box js-hr-tick" data-mid="${esc(m.id)}" data-cid="${esc(c.id)}" ${rowChecks[c.id] ? "checked" : ""} ${disabled ? "disabled" : ""} />
                        </td>`;
                      })
                      .join("")}
                    <td><input class="cell-input js-hr-note" data-mid="${esc(m.id)}" value="${esc(noteVal)}" placeholder="—" ${hrReadOnly ? "disabled" : ""} /></td>
                  </tr>`;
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
          showToast(col.locked ? `Đã khóa cột "${col.label}"` : `Đã mở khóa cột "${col.label}"`);
          renderGrid();
        });
      });

      wrapEl.querySelectorAll(".js-hr-tick").forEach((cb) => {
        cb.addEventListener("change", () => {
          if (!tracker.checks[cb.dataset.mid]) tracker.checks[cb.dataset.mid] = {};
          tracker.checks[cb.dataset.mid][cb.dataset.cid] = cb.checked;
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
    document.getElementById("hr-kt-ban").addEventListener("change", (e) => { hrFilter.ban = e.target.value; renderGrid(); });
    document.getElementById("hr-kt-gen").addEventListener("change", (e) => { hrFilter.gen = e.target.value; renderGrid(); });
    document.getElementById("hr-kt-missing").addEventListener("change", (e) => { hrFilter.onlyMissingCol = e.target.value; renderGrid(); });

    const addColBtn = document.getElementById("hr-add-col");
    if (addColBtn) {
      addColBtn.addEventListener("click", () => {
        openModal(
          "Thêm cột theo dõi",
          `
            <div class="form-stack">
              <div class="field">
                <label for="f-col-label">Tên cột *</label>
                <input id="f-col-label" required placeholder="VD: Cmt bài Giáng sinh" />
              </div>
              <div class="form-two-col">
                <div class="field">
                  <label for="f-col-type">Phân loại</label>
                  <select id="f-col-type">
                    <option value="Bài đăng">Bài đăng</option>
                    <option value="Điểm danh">Điểm danh</option>
                    <option value="Sự kiện">Sự kiện</option>
                    <option value="Tài chính">Tài chính</option>
                  </select>
                </div>
                <div class="field">
                  <label for="f-col-date">Ngày</label>
                  <input id="f-col-date" type="date" />
                </div>
              </div>
              <div id="form-error" class="form-alert hidden"></div>
            </div>
          `,
          "Thêm cột",
          (mForm, mDialog) => {
            mForm.onsubmit = (e) => {
              e.preventDefault();
              const label = document.getElementById("f-col-label").value.trim();
              if (!label) {
                const err = document.getElementById("form-error");
                err.textContent = "Nhập tên cột theo dõi.";
                err.classList.remove("hidden");
                return;
              }
              tracker.columns.push({ id: `col_${Date.now()}`, label, type: document.getElementById("f-col-type").value, date: document.getElementById("f-col-date").value, locked: false });
              saveState();
              mDialog.close();
              renderApp();
            };
          }
        );
      });
    }

    document.getElementById("hr-copy-missing").addEventListener("click", () => {
      const cid = hrFilter.onlyMissingCol !== "all" ? hrFilter.onlyMissingCol : cols[0] && cols[0].id;
      const colObj = cols.find((c) => c.id === cid);
      const list = getFiltered().filter((m) => !(tracker.checks[m.id] && tracker.checks[m.id][cid]));
      const text = `[HR · ${colObj ? colObj.label : "KeepTrack"}] Chưa hoàn thành (${list.length}):\n` + list.map((m, i) => `${i + 1}. ${m.name} (${m.ban})`).join("\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(`Đã copy ${list.length} tên`));
      }
    });

    document.getElementById("hr-export-csv").addEventListener("click", () => {
      const list = getFiltered();
      downloadCsv("gdg-hust-hr-keeptrack.csv", [
        ["STT", "Họ và tên", "Ban", "Mảng", "Gen", "MSSV", "Email", ...cols.map((c) => c.label), "Ghi chú"],
        ...list.map((m) => [m.stt, m.name, m.ban, m.mang, m.gen, m.mssv, m.email, ...cols.map((c) => (tracker.checks[m.id] && tracker.checks[m.id][c.id] ? "TRUE" : "FALSE")), (tracker.notes && tracker.notes[m.id]) || ""]),
      ]);
      showToast("Đã tải CSV");
    });

    renderGrid();
  }

  // ---------- 3. PR PARTNERS SHEET ----------
  const prFilter = { eventId: "all", role: "all" };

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
      existing ? "Cập nhật đối tác / khách mời" : "Thêm BGK · Mentor · Khách mời",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-pr-ev">Sự kiện</label>
            <select id="f-pr-ev">${state.events.map((e) => `<option value="${esc(e.id)}" ${p.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-name">Họ tên / Đơn vị *</label>
              <input id="f-pr-name" required value="${esc(p.name)}" />
            </div>
            <div class="field">
              <label for="f-pr-role">Vai trò</label>
              <select id="f-pr-role">${PR_ROLES.map((r) => `<option value="${esc(r)}" ${p.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select>
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-org">Tổ chức / Công ty</label>
              <input id="f-pr-org" value="${esc(p.org)}" />
            </div>
            <div class="field">
              <label for="f-pr-contact">Liên hệ</label>
              <input id="f-pr-contact" value="${esc(p.contact)}" />
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-status">Trạng thái</label>
              <select id="f-pr-status">${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label for="f-pr-owner">PR phụ trách</label>
              <input id="f-pr-owner" value="${esc(p.prOwner)}" />
            </div>
          </div>
          <div class="field">
            <label for="f-pr-note">Ghi chú</label>
            <textarea id="f-pr-note">${esc(p.note)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden"></div>
        </div>
      `,
      "Lưu",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("f-pr-name").value.trim();
          if (!name) {
            const err = document.getElementById("form-error");
            err.textContent = "Nhập họ tên hoặc đơn vị.";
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
          mDialog.close();
          showToast("Đã lưu");
          renderApp();
        };
      }
    );
  }

  function renderPrPartnersPanel(ctx, mountEl) {
    const { state, me, esc, saveState, showToast, renderApp } = ctx;
    const { PR_ROLES, PR_STATUSES } = window.GDG_DATA;
    const prReadOnly =
      me.role !== "admin" && ((state.accessControl && state.accessControl.prSheetReadOnly) || me.canEditSheets === false);

    const filtered = state.prPartners.filter((p) => {
      if (prFilter.eventId !== "all" && p.eventId !== prFilter.eventId) return false;
      if (prFilter.role !== "all" && p.role !== prFilter.role) return false;
      return true;
    });

    mountEl.innerHTML = `
      <div class="filter-bar">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="pr-ev-filter" class="select-clean">
            <option value="all" ${prFilter.eventId === "all" ? "selected" : ""}>Tất cả sự kiện</option>
            ${state.events.map((e) => `<option value="${esc(e.id)}" ${prFilter.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
          </select>
          <select id="pr-role-filter" class="select-clean">
            <option value="all" ${prFilter.role === "all" ? "selected" : ""}>Mọi vai trò</option>
            ${PR_ROLES.map((r) => `<option value="${esc(r)}" ${prFilter.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" id="pr-export-csv" class="btn btn-sm">${ICONS.download}<span>CSV</span></button>
          ${!prReadOnly ? `<button type="button" id="pr-add-partner" class="btn btn-primary btn-sm">${ICONS.plus}<span>Thêm đối tác</span></button>` : ""}
        </div>
      </div>

      <div class="sheet-card">
        <div class="sheet-scroll">
          <table class="sheet-table">
            <thead>
              <tr>
                <th>Sự kiện</th>
                <th>Họ tên / Đơn vị</th>
                <th>Vai trò</th>
                <th>Tổ chức</th>
                <th>Liên hệ</th>
                <th style="width:148px;">Trạng thái</th>
                <th>PR phụ trách</th>
                <th>Ghi chú</th>
                ${!prReadOnly ? `<th style="width:76px;"></th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((p) => {
                  const ev = state.events.find((e) => e.id === p.eventId);
                  return `
                    <tr>
                      <td><a href="#event/${esc(p.eventId)}/guests" style="color:var(--g-blue);font-weight:600;">${esc(ev ? ev.name : p.eventId)}</a></td>
                      <td><strong>${esc(p.name)}</strong></td>
                      <td><span class="badge badge-red">${esc(p.role)}</span></td>
                      <td>${esc(p.org)}</td>
                      <td>${esc(p.contact)}</td>
                      <td>
                        <select class="cell-select js-pr-st" data-id="${esc(p.id)}" ${prReadOnly ? "disabled" : ""}>
                          ${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                        </select>
                      </td>
                      <td>${esc(p.prOwner)}</td>
                      <td>${esc(p.note)}</td>
                      ${
                        !prReadOnly
                          ? `<td>
                              <div style="display:flex;gap:4px;">
                                <button type="button" class="icon-btn js-pr-edit" style="width:28px;height:28px;border:0;" data-id="${esc(p.id)}" title="Sửa">${ICONS.edit}</button>
                                <button type="button" class="icon-btn js-pr-del" style="width:28px;height:28px;border:0;" data-id="${esc(p.id)}" title="Xóa">${ICONS.trash}</button>
                              </div>
                            </td>`
                          : ""
                      }
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("pr-ev-filter").addEventListener("change", (e) => { prFilter.eventId = e.target.value; renderPrPartnersPanel(ctx, mountEl); });
    document.getElementById("pr-role-filter").addEventListener("change", (e) => { prFilter.role = e.target.value; renderPrPartnersPanel(ctx, mountEl); });
    const addBtn = document.getElementById("pr-add-partner");
    if (addBtn) addBtn.addEventListener("click", () => openPrPartnerModal(ctx, null, prFilter.eventId !== "all" ? prFilter.eventId : null));
    mountEl.querySelectorAll(".js-pr-st").forEach((sel) => {
      sel.addEventListener("change", () => {
        const item = state.prPartners.find((p) => p.id === sel.dataset.id);
        if (item) { item.status = sel.value; saveState(); showToast("Đã lưu"); }
      });
    });
    mountEl.querySelectorAll(".js-pr-edit").forEach((btn) => btn.addEventListener("click", () => openPrPartnerModal(ctx, btn.dataset.id)));
    mountEl.querySelectorAll(".js-pr-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.prPartners = state.prPartners.filter((p) => p.id !== btn.dataset.id);
        saveState();
        renderApp();
      });
    });
    document.getElementById("pr-export-csv").addEventListener("click", () => {
      downloadCsv("gdg-hust-pr-partners.csv", [
        ["Sự kiện", "Họ tên", "Vai trò", "Tổ chức", "Liên hệ", "Trạng thái", "PR phụ trách", "Ghi chú"],
        ...filtered.map((p) => { const ev = state.events.find((e) => e.id === p.eventId); return [ev ? ev.name : p.eventId, p.name, p.role, p.org, p.contact, p.status, p.prOwner, p.note]; }),
      ]);
      showToast("Đã tải CSV");
    });
  }

  // ---------- 4. PR MEETING MINUTES ----------
  function openMeetingModal(ctx, meetingId) {
    const { state, me, esc, saveState, showToast, openModal, renderApp } = ctx;
    const existing = meetingId ? state.meetings.find((m) => m.id === meetingId) : null;
    const mt = existing || {
      date: new Date().toISOString().slice(0, 10),
      title: "",
      scope: "Ban Operation",
      recorder: me.name,
      attendees: "",
      summary: "",
      decisions: "",
      postReport: "",
      actionItems: [],
    };
    const actionText = (mt.actionItems || []).map((a) => a.text).join("\n");

    openModal(
      existing ? "Chỉnh sửa biên bản họp" : "Ghi biên bản họp",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-mt-title">Tiêu đề cuộc họp *</label>
            <input id="f-mt-title" required value="${esc(mt.title)}" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-mt-date">Ngày họp</label>
              <input id="f-mt-date" type="date" value="${esc(mt.date)}" />
            </div>
            <div class="field">
              <label for="f-mt-scope">Phạm vi</label>
              <select id="f-mt-scope">
                ${["Ban Operation", "Toàn CLB", "Liên ban", "Nội bộ mảng"].map((s) => `<option value="${s}" ${mt.scope === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-mt-recorder">Thư ký</label>
              <input id="f-mt-recorder" value="${esc(mt.recorder)}" />
            </div>
            <div class="field">
              <label for="f-mt-att">Tham dự</label>
              <input id="f-mt-att" value="${esc(mt.attendees)}" />
            </div>
          </div>
          <div class="field">
            <label for="f-mt-summary">Tóm tắt nội dung</label>
            <textarea id="f-mt-summary">${esc(mt.summary)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-dec">Quyết định đã chốt</label>
            <textarea id="f-mt-dec">${esc(mt.decisions)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-actions">Việc cần làm sau họp (mỗi dòng 1 việc)</label>
            <textarea id="f-mt-actions">${esc(actionText)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-report">Báo cáo sau họp</label>
            <textarea id="f-mt-report">${esc(mt.postReport)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden"></div>
        </div>
      `,
      "Lưu biên bản",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const title = document.getElementById("f-mt-title").value.trim();
          if (!title) {
            const err = document.getElementById("form-error");
            err.textContent = "Nhập tiêu đề cuộc họp.";
            err.classList.remove("hidden");
            return;
          }
          const lines = document.getElementById("f-mt-actions").value.split("\n").map((l) => l.trim()).filter(Boolean);
          const actionItems = lines.map((text, idx) => {
            const prev = (mt.actionItems || [])[idx];
            return prev && prev.text === text ? prev : { id: `ai-${Date.now()}-${idx}`, text, team: "PR", ownerId: "", due: "", convertedTaskId: "" };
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
          mDialog.close();
          showToast("Đã lưu biên bản");
          renderApp();
        };
      }
    );
  }

  function renderMeetingsPanel(ctx, mountEl) {
    const { state, me, esc, formatDateVN, saveState, showToast, renderApp } = ctx;
    const prReadOnly =
      me.role !== "admin" && ((state.accessControl && state.accessControl.prSheetReadOnly) || me.canEditSheets === false);
    const canRecord = me.role === "admin" || (me.team === "PR" && !prReadOnly);

    mountEl.innerHTML = `
      <div class="filter-bar">
        <span style="font-size:13px;color:var(--ink-muted);">${state.meetings.length} biên bản lưu trữ</span>
        ${canRecord ? `<button type="button" id="add-meeting-btn" class="btn btn-primary btn-sm">${ICONS.plus}<span>Ghi biên bản</span></button>` : ""}
      </div>

      <div class="meetings-stack">
        ${state.meetings
          .map((mt) => {
            if (me.role !== "admin" && mt.lockedForMembers) {
              return `
                <article class="meeting-card" style="opacity:0.65;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <strong>${esc(mt.title)} (${esc(formatDateVN(mt.date))})</strong>
                    <span class="badge badge-neutral">${ICONS.lock}<span>Đã khóa</span></span>
                  </div>
                </article>`;
            }
            return `
              <article class="meeting-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                  <div>
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
                      <span class="date-tag">${esc(formatDateVN(mt.date))}</span>
                      <span class="badge badge-neutral">${esc(mt.scope)}</span>
                      <span style="font-size:12px;color:var(--ink-muted);">Thư ký: ${esc(mt.recorder)}</span>
                      ${mt.lockedForMembers ? `<span class="badge badge-neutral">${ICONS.lock}<span>Khóa TV</span></span>` : ""}
                    </div>
                    <h3 style="margin:0;font-size:16.5px;font-weight:700;">${esc(mt.title)}</h3>
                  </div>

                  <div style="display:flex;align-items:center;gap:6px;">
                    <button type="button" class="btn btn-sm js-copy-report" data-id="${esc(mt.id)}">${ICONS.copy}<span>Copy báo cáo</span></button>
                    ${canRecord ? `<button type="button" class="icon-btn js-edit-meeting" data-id="${esc(mt.id)}" title="Chỉnh sửa">${ICONS.edit}</button>` : ""}
                    ${me.role === "admin" ? `<button type="button" class="icon-btn js-lock-meeting" data-id="${esc(mt.id)}" title="${mt.lockedForMembers ? "Mở khóa" : "Khóa biên bản"}">${mt.lockedForMembers ? ICONS.lock : ICONS.unlock}</button>` : ""}
                  </div>
                </div>

                <div class="meeting-cols">
                  <div class="meeting-note-box"><strong style="display:block;margin-bottom:4px;font-size:12px;color:var(--ink-secondary);">Tóm tắt</strong>${esc(mt.summary)}</div>
                  <div class="meeting-note-box"><strong style="display:block;margin-bottom:4px;font-size:12px;color:var(--ink-secondary);">Quyết định chốt</strong>${esc(mt.decisions)}</div>
                </div>

                ${
                  mt.actionItems && mt.actionItems.length > 0
                    ? `<div style="display:grid;gap:6px;">
                        ${mt.actionItems
                          .map(
                            (ai) => `
                            <div class="action-row">
                              <span>${esc(ai.text)}${ai.due ? ` <span style="color:var(--ink-muted);">· ${esc(formatDateVN(ai.due))}</span>` : ""}</span>
                              ${
                                ai.convertedTaskId
                                  ? `<span class="badge badge-green">Đã giao (${esc(ai.convertedTaskId)})</span>`
                                  : me.role === "admin"
                                  ? `<button type="button" class="btn btn-sm js-convert-action" data-mid="${esc(mt.id)}" data-aid="${esc(ai.id)}">Giao việc ${ICONS.arrowRight}</button>`
                                  : ""
                              }
                            </div>`
                          )
                          .join("")}
                      </div>`
                    : ""
                }
              </article>`;
          })
          .join("")}
      </div>
    `;

    const addBtn = document.getElementById("add-meeting-btn");
    if (addBtn) addBtn.addEventListener("click", () => openMeetingModal(ctx, null));
    mountEl.querySelectorAll(".js-edit-meeting").forEach((btn) => btn.addEventListener("click", () => openMeetingModal(ctx, btn.dataset.id)));
    mountEl.querySelectorAll(".js-lock-meeting").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.id);
        if (!mt) return;
        mt.lockedForMembers = !mt.lockedForMembers;
        saveState();
        renderApp();
      });
    });
    mountEl.querySelectorAll(".js-copy-report").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.id);
        if (!mt) return;
        const text = mt.postReport || `[${mt.title}]\n${mt.summary}\n${mt.decisions}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast("Đã copy báo cáo"));
        }
      });
    });
    mountEl.querySelectorAll(".js-convert-action").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.mid);
        const ai = mt && mt.actionItems.find((a) => a.id === btn.dataset.aid);
        if (ai && ctx.openTaskModalFromAction) ctx.openTaskModalFromAction(mt, ai);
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
