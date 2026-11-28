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

  // ---------- 1. OPEN EVENT DOSSIER (#event/<id>/<tab>) — 6 Index Tabs ----------
  function renderEventWorkspace(ctx, eventId, activeTab) {
    const { state, me, esc, formatRangeVN, badgeClass, saveState, pushUndo, showToast, renderApp } = ctx;
    const { EVENT_STATUSES, PR_STATUSES, createDefaultEventWorkbook } = window.GDG_DATA;

    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) {
      window.location.hash = "#events";
      return;
    }

    if (me.role !== "admin" && (ev.lockedForMembers || me.canViewEvents === false)) {
      document.getElementById("app").innerHTML = `
        <div class="lock-panel">
          <img src="assets/club/cat.png" alt="" class="px-art" style="height:56px;margin:0 auto 10px;" />
          <h1 class="page-title" style="font-size:20px;margin-bottom:6px;">${esc(ev.name)}</h1>
          <p style="margin:0 0 18px;color:var(--ink-secondary);font-size:13.5px;">
            Sự kiện đã hoàn tất hoặc đang được Trưởng ban Operation khóa quyền truy cập đối với thành viên.
          </p>
          <a href="#events" class="btn btn-yellow">${ICONS.arrowLeft}<span>← Đóng sổ / Về hộp hồ sơ</span></a>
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
    const validTabs = ["overview", "timeline", "budget", "risks", "checklist", "guests"];
    const tab = validTabs.includes(activeTab) ? activeTab : "overview";

    const totalBudget = wb.budget.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
    const totalActual = wb.budget.reduce((sum, r) => sum + (Number(r.actual) || 0), 0);
    const ckDone = wb.checklist.filter((c) => c.done).length;
    const ckTotal = wb.checklist.length;
    const ckPct = ckTotal ? Math.round((ckDone / ckTotal) * 100) : 0;
    const openRisks = wb.risks.filter((r) => r.status !== "Đã kiểm soát").length;
    const eventPartners = state.prPartners.filter((p) => p.eventId === ev.id);
    const canEdit = me.role === "admin" || (me.canEditSheets !== false && !ev.lockedForMembers);

    // Linked tasks respecting strict RBAC
    const linkedTasks = state.tasks.filter((t) => {
      if (t.eventId !== ev.id) return false;
      if (me.role === "admin") return true;
      return t.owner === me.id || t.support === me.id || (t.audience === "team" && t.team === me.team);
    });

    const addLabelMap = {
      timeline: "Thêm mốc",
      budget: "Thêm khoản chi",
      risks: "Thêm rủi ro",
      checklist: "Thêm đầu việc",
      guests: "Thêm khách mời",
    };
    const addBtnColorMap = {
      timeline: "btn-blue",
      budget: "btn-yellow",
      risks: "btn-red",
      checklist: "btn-green",
      guests: "btn-red",
    };

    let tabBody = "";

    if (tab === "overview") {
      tabBody = `
        <div class="dossier-spread-2page">
          <!-- Left Page: Cover Info, Editable Description & Linked Tasks -->
          <div class="dossier-page dossier-page-left">
            <div class="dossier-clip-tag">TRANG BÌA HỒ SƠ · ${esc(ev.type || "KEY EVENT")}</div>

            <div class="dossier-fields-grid">
              <div class="dossier-field-box">
                <label for="dos-phase">Giai đoạn học kỳ</label>
                <input id="dos-phase" class="cell-input js-dos-meta" data-field="phase" value="${esc(ev.phase || "")}" placeholder="Nhập giai đoạn..." ${me.role === "admin" ? "" : "disabled"} />
              </div>
              <div class="dossier-field-row2">
                <div class="dossier-field-box">
                  <label for="dos-date">Ngày bắt đầu</label>
                  <input id="dos-date" type="date" class="cell-input js-dos-meta" data-field="date" value="${esc(ev.date || "")}" ${me.role === "admin" ? "" : "disabled"} />
                </div>
                <div class="dossier-field-box">
                  <label for="dos-end">Ngày kết thúc</label>
                  <input id="dos-end" type="date" class="cell-input js-dos-meta" data-field="endDate" value="${esc(ev.endDate || "")}" ${me.role === "admin" ? "" : "disabled"} />
                </div>
              </div>
              <div class="dossier-field-box">
                <label for="dos-note">Mô tả & Ghi chú điều phối sự kiện</label>
                <textarea id="dos-note" class="dossier-note-area js-dos-meta" data-field="note" rows="3" placeholder="Ghi chú địa điểm (B1, C7, Hội trường...), mục tiêu và lưu ý vận hành..." ${canEdit ? "" : "disabled"}>${esc(ev.note || "")}</textarea>
              </div>
            </div>

            <div class="dossier-sub-head">ĐẦU VIỆC OPERATION LIÊN QUAN (${linkedTasks.length})</div>
            <div class="dossier-linked-list">
              ${
                linkedTasks.length === 0
                  ? `<div class="dossier-muted-empty">Chưa có đầu việc riêng gắn trực tiếp vào sự kiện này.</div>`
                  : linkedTasks
                      .map(
                        (t) => `
                        <div class="dossier-task-chip">
                          <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                          <span style="flex:1;font-weight:700;">${esc(t.title)}</span>
                          <span class="badge ${badgeClass(t.status)}">${esc(t.status)}</span>
                        </div>`
                      )
                      .join("")
              }
            </div>
          </div>

          <!-- Center Notebook Binding Spine -->
          <div class="dossier-center-spine" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>

          <!-- Right Page: Pixel Sticky Note + 5 Module Summary Cards -->
          <div class="dossier-page dossier-page-right">
            <div class="dossier-pixel-sticky">
              <div class="dossier-sticky-pin" aria-hidden="true"></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div>
                  <div class="dossier-sticky-title">TÓM TẮT TIẾN ĐỘ HỒ SƠ</div>
                  <div style="font-size:13px;font-weight:700;margin-top:3px;">
                    Hoàn thành <strong>${ckDone}/${ckTotal} (${ckPct}%)</strong> mục Checklist · <strong>${openRisks}</strong> rủi ro cần theo dõi
                  </div>
                </div>
                <img src="assets/club/doc.png" alt="" class="px-art" style="height:34px;width:auto;" />
              </div>
              <div class="progress-mini" style="margin-top:8px;background:#ffffff;"><div class="progress-mini-bar" style="width:${ckPct}%;"></div></div>
            </div>

            <div class="dossier-sub-head" style="margin-top:4px;">5 PHÂN HỆ CHI TIẾT TRONG SỔ (BẤM ĐỂ MỞ TAB)</div>
            <div class="dossier-summary-cards">
              <a href="#event/${esc(ev.id)}/timeline" class="dos-mod-card dmc-blue">
                <div class="dmc-num">${wb.timeline.length} mốc</div>
                <div class="dmc-lbl">Timeline kịch bản →</div>
              </a>
              <a href="#event/${esc(ev.id)}/budget" class="dos-mod-card dmc-yellow">
                <div class="dmc-num">${formatVnd(totalBudget)}</div>
                <div class="dmc-lbl">Dự trù (Chi: ${formatVnd(totalActual)}) →</div>
              </a>
              <a href="#event/${esc(ev.id)}/risks" class="dos-mod-card dmc-red">
                <div class="dmc-num">${wb.risks.length} mục</div>
                <div class="dmc-lbl">Phương án Rủi ro & Plan B →</div>
              </a>
              <a href="#event/${esc(ev.id)}/checklist" class="dos-mod-card dmc-green">
                <div class="dmc-num">${ckDone}/${ckTotal}</div>
                <div class="dmc-lbl">Checklist chuẩn bị (${ckPct}%) →</div>
              </a>
              <a href="#event/${esc(ev.id)}/guests" class="dos-mod-card dmc-red" style="grid-column:1 / -1;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <div class="dmc-num">${eventPartners.length} khách mời / đơn vị</div>
                    <div class="dmc-lbl">Danh sách BGK, Diễn giả & Mentor sự kiện →</div>
                  </div>
                  <img src="assets/club/files.png" alt="" class="px-art" style="height:28px;width:auto;" />
                </div>
              </a>
            </div>
          </div>
        </div>
      `;
    } else if (tab === "timeline") {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th style="width:135px;">Khung giờ</th>
                  <th>Hoạt động chính</th>
                  <th style="width:105px;">Mảng</th>
                  <th style="width:165px;">Phụ trách</th>
                  <th style="width:140px;">Trạng thái</th>
                  <th>Ghi chú vận hành</th>
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.timeline
                  .map(
                    (row, idx) => `
                    <tr>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="time" value="${esc(row.time)}" placeholder="08:00 – 08:30" ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="item" value="${esc(row.item)}" placeholder="Nhập hoạt động..." ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-tl-cell" data-idx="${idx}" data-field="team" ${canEdit ? "" : "disabled"}>
                          ${["Event", "HR", "PR", "Marcom", "Chung"].map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" placeholder="Tên người trực" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-tl-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-tl-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" placeholder="—" ${canEdit ? "" : "disabled"} /></td>
                      ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-tl" data-idx="${idx}" title="Xóa dòng" aria-label="Xóa dòng">${ICONS.close}</button></td>` : ""}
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
          <div class="sheet-totals strip-yellow">
            <span>Dự trù: <strong id="budget-total-est">${formatVnd(totalBudget)}</strong></span>
            <span>Thực chi: <strong id="budget-total-act">${formatVnd(totalActual)}</strong></span>
            <span>Còn lại: <strong id="budget-total-diff">${formatVnd(totalBudget - totalActual)}</strong></span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Khoản mục chi</th>
                  <th style="width:120px;">Nhóm</th>
                  <th style="width:68px;">SL</th>
                  <th style="width:125px;">Đơn giá (đ)</th>
                  <th style="width:130px;">Thành tiền</th>
                  <th style="width:125px;">Thực chi (đ)</th>
                  <th style="width:130px;">Trạng thái</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.budget
                  .map((row, idx) => {
                    const line = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
                    return `
                      <tr>
                        <td><input class="cell-input js-bg-cell" data-idx="${idx}" data-field="item" value="${esc(row.item)}" placeholder="Tên khoản mục..." ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="category" ${canEdit ? "" : "disabled"}>
                            ${["Hậu cần", "In ấn", "Quà tặng", "Giải thưởng", "Truyền thông", "Dự phòng", "Khác"].map((c) => `<option value="${c}" ${row.category === c ? "selected" : ""}>${c}</option>`).join("")}
                          </select>
                        </td>
                        <td><input type="number" min="0" class="cell-input js-bg-cell" data-idx="${idx}" data-field="qty" value="${esc(row.qty)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="unitPrice" value="${esc(row.unitPrice)}" ${canEdit ? "" : "disabled"} /></td>
                        <td style="padding-left:12px;"><strong class="js-bg-line-total" data-idx="${idx}">${formatVnd(line)}</strong></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="actual" value="${esc(row.actual)}" ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                            ${["Chờ duyệt", "Đã duyệt", "Đã tạm ứng", "Đã quyết toán", "Dự phòng"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                          </select>
                        </td>
                        <td><input class="cell-input js-bg-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" placeholder="—" ${canEdit ? "" : "disabled"} /></td>
                        ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-bg" data-idx="${idx}" title="Xóa khoản mục" aria-label="Xóa">${ICONS.close}</button></td>` : ""}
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
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Tình huống rủi ro</th>
                  <th style="width:112px;">Mức độ</th>
                  <th>Cách phòng ngừa</th>
                  <th>Phương án dự phòng (Plan B)</th>
                  <th style="width:150px;">Người trực</th>
                  <th style="width:135px;">Trạng thái</th>
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.risks
                  .map(
                    (row, idx) => `
                    <tr>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="risk" value="${esc(row.risk)}" placeholder="Mô tả rủi ro..." ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-rk-cell" data-idx="${idx}" data-field="level" ${canEdit ? "" : "disabled"}>
                          ${["Cao", "Trung bình", "Thấp"].map((lv) => `<option value="${lv}" ${row.level === lv ? "selected" : ""}>${lv}</option>`).join("")}
                        </select>
                      </td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="prevention" value="${esc(row.prevention)}" placeholder="Chuẩn bị trước..." ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="planB" value="${esc(row.planB)}" placeholder="Xử lý khi xảy ra..." ${canEdit ? "" : "disabled"} /></td>
                      <td><input class="cell-input js-rk-cell" data-idx="${idx}" data-field="owner" value="${esc(row.owner)}" ${canEdit ? "" : "disabled"} /></td>
                      <td>
                        <select class="cell-select js-rk-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Đang theo dõi", "Đã kiểm soát", "Đang xảy ra"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                        </select>
                      </td>
                      ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-rk" data-idx="${idx}" title="Xóa rủi ro" aria-label="Xóa">${ICONS.close}</button></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "checklist") {
      const ckPct = ckTotal ? Math.round((ckDone / ckTotal) * 100) : 0;
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-totals strip-green">
            <span>Tiến độ chuẩn bị: <strong>${ckDone}/${ckTotal} (${ckPct}%)</strong></span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th style="width:52px;text-align:center;">Xong</th>
                  <th>Đầu việc chuẩn bị</th>
                  <th style="width:105px;">Mảng</th>
                  <th style="width:160px;">Phụ trách</th>
                  <th style="width:132px;">Hạn chót</th>
                  <th>Ghi chú</th>
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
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
                      <td><input class="cell-input js-ck-cell" data-idx="${idx}" data-field="note" value="${esc(row.note)}" placeholder="—" ${canEdit ? "" : "disabled"} /></td>
                      ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-ck" data-idx="${idx}" title="Xóa mục" aria-label="Xóa">${ICONS.close}</button></td>` : ""}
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
          ${
            eventPartners.length === 0
              ? `<div class="empty-box">${window.GDG_ART.emptyStateArt()}<span>Chưa có BGK hoặc Mentor cho sự kiện này</span></div>`
              : `<div class="sheet-scroll">
                  <table class="sheet-table">
                    <thead>
                      <tr>
                        <th>Họ tên / Đơn vị</th>
                        <th>Vai trò</th>
                        <th>Tổ chức</th>
                        <th>Liên hệ</th>
                        <th style="width:152px;">Trạng thái mời</th>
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
                            <td><span class="badge badge-red">${esc(p.role)}</span></td>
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
      <section class="open-dossier-shell" aria-label="Sổ Hồ Sơ Sự Kiện">
        <!-- Dossier Top Header -->
        <div class="open-dossier-header">
          <div class="dossier-head-left">
            <a href="#events" class="btn btn-subtle btn-sm">
              <span>← Đóng sổ / Về hộp hồ sơ</span>
            </a>
            <div class="dossier-title-block">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h1 class="page-title" style="margin:0;">${esc(ev.name)}</h1>
                <span class="date-tag">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                ${ev.lockedForMembers ? `<span class="badge badge-neutral">${ICONS.lock}<span>Đang khóa TV</span></span>` : ""}
              </div>
            </div>
          </div>

          <div class="dossier-head-right">
            ${
              canEdit
                ? `<select id="dossier-status-select" class="select-clean" aria-label="Đổi trạng thái sự kiện">
                     ${EVENT_STATUSES.map((st) => `<option value="${esc(st)}" ${ev.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
                   </select>`
                : `<span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>`
            }
            ${ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm">Sheet gốc ${ICONS.external}</a>` : ""}
            ${
              me.role === "admin"
                ? `<button type="button" class="btn btn-sm js-edit-event" data-event-id="${esc(ev.id)}">${ICONS.settings}<span>Sửa & Phân quyền</span></button>`
                : ""
            }
          </div>
        </div>

        <!-- 6 Horizontal Index Tabs inside the Open Event Dossier -->
        <div class="dossier-index-bar">
          <nav class="folder-tab-strip" style="margin-top:0;" aria-label="6 phân hệ trong Sổ Hồ Sơ">
            <a href="#event/${esc(ev.id)}/overview" class="diecut-tab tab-c-yellow ${tab === "overview" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">1. Tổng quan</a>
            <a href="#event/${esc(ev.id)}/timeline" class="diecut-tab tab-c-blue ${tab === "timeline" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">2. Timeline (${wb.timeline.length})</a>
            <a href="#event/${esc(ev.id)}/budget" class="diecut-tab tab-c-yellow ${tab === "budget" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">3. Dự trù / Thu chi</a>
            <a href="#event/${esc(ev.id)}/risks" class="diecut-tab tab-c-red ${tab === "risks" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">4. Rủi ro (${wb.risks.length})</a>
            <a href="#event/${esc(ev.id)}/checklist" class="diecut-tab tab-c-green ${tab === "checklist" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">5. Checklist (${ckDone}/${ckTotal})</a>
            <a href="#event/${esc(ev.id)}/guests" class="diecut-tab tab-c-red ${tab === "guests" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">6. Khách mời (${eventPartners.length})</a>
          </nav>

          ${
            tab !== "overview"
              ? `<div style="display:flex;align-items:center;gap:8px;padding-bottom:6px;">
                   ${tab !== "guests" ? `<button type="button" id="ev-export-csv" class="px-icon-btn" title="Tải xuống file CSV" aria-label="Tải CSV">${ICONS.download}</button>` : ""}
                   ${canEdit ? `<button type="button" id="ev-primary-add" class="btn ${addBtnColorMap[tab]} btn-sm">${ICONS.plus}<span>${addLabelMap[tab]}</span></button>` : ""}
                 </div>`
              : ""
          }
        </div>

        <div class="folder-stage-box dossier-open-stage">
          ${tabBody}
        </div>
      </section>
    `;

    const statusSel = document.getElementById("dossier-status-select");
    if (statusSel) {
      statusSel.addEventListener("change", () => {
        pushUndo(`Đổi trạng thái "${ev.name}" → ${statusSel.value}`);
        ev.status = statusSel.value;
        saveState();
        renderApp();
      });
    }

    appEl.querySelectorAll(".js-dos-meta").forEach((el) => {
      el.addEventListener("change", () => {
        ev[el.dataset.field] = el.value;
        saveState("Đã lưu thông tin Tổng quan sự kiện");
      });
    });

    appEl.querySelectorAll(".js-tl-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.timeline[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState("Đã lưu mốc Timeline");
      });
    });
    appEl.querySelectorAll(".js-del-tl").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa mốc Timeline");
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
        pushUndo("Đã xóa khoản mục chi");
        wb.budget.splice(Number(btn.dataset.idx), 1);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-rk-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.risks[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState("Đã lưu bảng rủi ro");
      });
    });
    appEl.querySelectorAll(".js-del-rk").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa dòng rủi ro");
        wb.risks.splice(Number(btn.dataset.idx), 1);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-ck-toggle").forEach((cb) => {
      cb.addEventListener("change", () => {
        pushUndo(cb.checked ? "Đã đánh dấu hoàn thành" : "Đã bỏ đánh dấu");
        wb.checklist[Number(cb.dataset.idx)].done = cb.checked;
        saveState();
        renderApp();
      });
    });
    appEl.querySelectorAll(".js-ck-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.checklist[Number(el.dataset.idx)][el.dataset.field] = el.value;
        saveState("Đã lưu Checklist");
      });
    });
    appEl.querySelectorAll(".js-del-ck").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa đầu việc Checklist");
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
          saveState("Đã cập nhật trạng thái khách mời");
        }
      });
    });

    const addBtn = document.getElementById("ev-primary-add");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (tab === "guests") {
          openPrPartnerModal(ctx, null, ev.id);
          return;
        }
        if (tab === "timeline") wb.timeline.push({ id: `tl-${Date.now()}`, time: "", item: "", team: "Event", owner: "", status: "Chưa bắt đầu", note: "" });
        else if (tab === "budget") wb.budget.push({ id: `bg-${Date.now()}`, item: "", category: "Hậu cần", qty: 1, unitPrice: 0, actual: 0, status: "Chờ duyệt", note: "" });
        else if (tab === "risks") wb.risks.push({ id: `rk-${Date.now()}`, risk: "", level: "Trung bình", prevention: "", planB: "", owner: "", status: "Đang theo dõi" });
        else if (tab === "checklist") wb.checklist.push({ id: `ck-${Date.now()}`, done: false, title: "", team: "Event", owner: "", due: ev.date || "", note: "" });
        saveState("Đã thêm dòng mới");
        renderApp();
        const inputs = document.querySelectorAll("#app tbody tr:last-child input.cell-input");
        if (inputs[0]) inputs[0].focus();
      });
    }

    const exportBtn = document.getElementById("ev-export-csv");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        if (tab === "timeline") downloadCsv(`${ev.id}-timeline.csv`, [["Khung giờ", "Hoạt động", "Mảng", "Phụ trách", "Trạng thái", "Ghi chú"], ...wb.timeline.map((r) => [r.time, r.item, r.team, r.owner, r.status, r.note])]);
        else if (tab === "budget") downloadCsv(`${ev.id}-thu-chi.csv`, [["Khoản mục", "Nhóm", "SL", "Đơn giá", "Thành tiền", "Thực chi", "Trạng thái", "Ghi chú"], ...wb.budget.map((r) => [r.item, r.category, r.qty, r.unitPrice, (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), r.actual, r.status, r.note])]);
        else if (tab === "risks") downloadCsv(`${ev.id}-rui-ro.csv`, [["Rủi ro", "Mức độ", "Phòng ngừa", "Plan B", "Người trực", "Trạng thái"], ...wb.risks.map((r) => [r.risk, r.level, r.prevention, r.planB, r.owner, r.status])]);
        else if (tab === "checklist") downloadCsv(`${ev.id}-checklist.csv`, [["Xong", "Đầu việc", "Mảng", "Phụ trách", "Hạn", "Ghi chú"], ...wb.checklist.map((r) => [r.done ? "TRUE" : "FALSE", r.title, r.team, r.owner, r.due, r.note])]);
        showToast("Đã xuất file CSV thành công");
      });
    }

    ctx.bindActionButtons(me);
  }

  // ---------- 2. HR KEEPTRACK SHEET (117 Members) ----------
  const hrFilter = { query: "", ban: "all", gen: "all", onlyMissingCol: "all" };

  function renderHrKeepTrackPanel(ctx, mountEl) {
    const { state, me, esc, normText, saveState, pushUndo, showToast, openModal, renderApp } = ctx;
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
            <input id="hr-kt-search" type="search" value="${esc(hrFilter.query)}" placeholder="Tìm tên, MSSV (/)" />
            <button id="hr-kt-clear" type="button" class="search-clear ${hrFilter.query ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
          </div>

          <select id="hr-kt-ban" class="select-clean" aria-label="Lọc theo Ban">
            <option value="all" ${hrFilter.ban === "all" ? "selected" : ""}>Tất cả Ban (${roster.length})</option>
            <option value="Operation" ${hrFilter.ban === "Operation" ? "selected" : ""}>Operation</option>
            <option value="Developer" ${hrFilter.ban === "Developer" ? "selected" : ""}>Developer</option>
            <option value="Marcom" ${hrFilter.ban === "Marcom" ? "selected" : ""}>Marcom</option>
            <option value="Inno" ${hrFilter.ban === "Inno" ? "selected" : ""}>Inno / BĐH</option>
          </select>

          <select id="hr-kt-gen" class="select-clean" aria-label="Lọc theo Gen">
            <option value="all" ${hrFilter.gen === "all" ? "selected" : ""}>Mọi Gen</option>
            ${["3", "4", "5", "6"].map((g) => `<option value="${g}" ${hrFilter.gen === g ? "selected" : ""}>Gen ${g}</option>`).join("")}
          </select>

          <select id="hr-kt-missing" class="select-clean" aria-label="Lọc chưa hoàn thành">
            <option value="all" ${hrFilter.onlyMissingCol === "all" ? "selected" : ""}>Mọi trạng thái</option>
            ${cols.map((c) => `<option value="${esc(c.id)}" ${hrFilter.onlyMissingCol === c.id ? "selected" : ""}>Chưa tick: ${esc(c.label)}</option>`).join("")}
          </select>
        </div>

        <div style="display:flex;align-items:center;gap:8px;">
          <button type="button" id="hr-copy-missing" class="btn btn-sm" title="Sao chép danh sách bạn chưa hoàn thành để nhắn nhắc">${ICONS.copy}<span>Copy chưa tick</span></button>
          <button type="button" id="hr-export-csv" class="px-icon-btn" title="Tải bảng CSV" aria-label="Tải CSV">${ICONS.download}</button>
          ${!hrReadOnly ? `<button type="button" id="hr-add-col" class="btn btn-green btn-sm">${ICONS.plus}<span>Thêm cột</span></button>` : ""}
        </div>
      </div>

      <div class="sheet-card">
        <div id="hr-kt-summary" class="sheet-totals strip-green"></div>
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
      const hasActiveFilter = hrFilter.query || hrFilter.ban !== "all" || hrFilter.gen !== "all" || hrFilter.onlyMissingCol !== "all";
      document.getElementById("hr-kt-summary").innerHTML =
        `<span>Đang hiện: <strong>${filtered.length}/${roster.length}</strong></span>` +
        cols
          .map((c) => {
            const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
            const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
            return `<span>${esc(c.label)}: <strong>${pct}%</strong></span>`;
          })
          .join("") +
        (hasActiveFilter ? `<button type="button" id="hr-reset-filters" class="text-link-btn" style="margin-left:auto;">Xóa bộ lọc</button>` : "");

      const resetFilterBtn = document.getElementById("hr-reset-filters");
      if (resetFilterBtn) {
        resetFilterBtn.addEventListener("click", () => {
          hrFilter.query = "";
          hrFilter.ban = "all";
          hrFilter.gen = "all";
          hrFilter.onlyMissingCol = "all";
          renderHrKeepTrackPanel(ctx, mountEl);
        });
      }

      const wrapEl = document.getElementById("hr-kt-table-wrap");
      wrapEl.innerHTML = `
        <table class="sheet-table">
          <thead>
            <tr>
              <th class="sheet-sticky-col" style="min-width:205px;">Thành viên</th>
              <th style="width:125px;">Ban · Mảng</th>
              <th style="width:60px;">Gen</th>
              ${cols
                .map((c) => {
                  const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
                  const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
                  const lockControl =
                    me.role === "admin"
                      ? `<button type="button" class="text-link-btn js-hr-col-lock" data-cid="${esc(c.id)}" style="margin-left:5px;vertical-align:middle;" title="${c.locked ? "Mở khóa cột này" : "Khóa cột không cho sửa"}">${c.locked ? ICONS.lock : ICONS.unlock}</button>`
                      : c.locked
                      ? `<span style="margin-left:4px;vertical-align:middle;opacity:0.65;" title="Cột đã khóa">${ICONS.lock}</span>`
                      : "";
                  return `<th style="text-align:center;min-width:130px;">
                    <div>${esc(c.label)}${lockControl}</div>
                    <span class="col-pct">${done}/${filtered.length} (${pct}%)</span>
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
                      <div style="font-weight:700;">${esc(m.name)}</div>
                      <div style="font-size:11.5px;color:var(--ink-muted);">${esc(m.mssv || m.id)}</div>
                    </td>
                    <td><span class="badge badge-neutral">${esc(m.ban || "CLB")}${m.mang ? " · " + esc(m.mang) : ""}</span></td>
                    <td>G${esc(m.gen)}</td>
                    ${cols
                      .map((c) => {
                        const disabled = hrReadOnly || (me.role !== "admin" && c.locked);
                        return `<td class="tick-cell" style="${c.locked ? "background:#f6f2e8;" : ""}">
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
          pushUndo(col.locked ? `Đã mở khóa cột "${col.label}"` : `Đã khóa cột "${col.label}"`);
          col.locked = !col.locked;
          saveState();
          renderGrid();
        });
      });

      wrapEl.querySelectorAll(".js-hr-tick").forEach((cb) => {
        cb.addEventListener("change", () => {
          const memberObj = roster.find((x) => x.id === cb.dataset.mid);
          pushUndo(`Đã cập nhật tick của ${memberObj ? memberObj.name : cb.dataset.mid}`);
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
          saveState("Đã lưu ghi chú KeepTrack");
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
          "Thêm cột theo dõi mới",
          `
            <div class="form-stack">
              <div class="field">
                <label for="f-col-label">Tên cột theo dõi *</label>
                <input id="f-col-label" required placeholder="VD: Cmt bài Giáng sinh CLB" />
              </div>
              <div class="form-two-col">
                <div class="field">
                  <label for="f-col-type">Nhóm hoạt động</label>
                  <select id="f-col-type">
                    <option value="Bài đăng">Bài đăng truyền thông</option>
                    <option value="Điểm danh">Điểm danh họp</option>
                    <option value="Sự kiện">Tham gia sự kiện</option>
                    <option value="Tài chính">Đóng quỹ / Tiền áo</option>
                  </select>
                </div>
                <div class="field">
                  <label for="f-col-date">Ngày mốc</label>
                  <input id="f-col-date" type="date" />
                </div>
              </div>
              <div id="form-error" class="form-alert hidden"></div>
            </div>
          `,
          "Tạo cột",
          (mForm, mDialog) => {
            mForm.onsubmit = (e) => {
              e.preventDefault();
              const label = document.getElementById("f-col-label").value.trim();
              if (!label) {
                const err = document.getElementById("form-error");
                err.textContent = "Chưa có tên cột: Hãy nhập tên hoạt động cần theo dõi (VD: Cmt bài Hackathon).";
                err.classList.remove("hidden");
                document.getElementById("f-col-label").focus();
                return;
              }
              pushUndo(`Đã thêm cột "${label}"`);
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
      const text = `[HR · ${colObj ? colObj.label : "KeepTrack"}] Danh sách chưa tick (${list.length}):\n` + list.map((m, i) => `${i + 1}. ${m.name} (${m.ban})`).join("\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(`Đã copy ${list.length} thành viên chưa tick (${colObj ? colObj.label : ""})`));
      }
    });

    document.getElementById("hr-export-csv").addEventListener("click", () => {
      const list = getFiltered();
      downloadCsv("gdg-hust-hr-keeptrack.csv", [
        ["STT", "Họ và tên", "Ban", "Mảng", "Gen", "MSSV", "Email", ...cols.map((c) => c.label), "Ghi chú"],
        ...list.map((m) => [m.stt, m.name, m.ban, m.mang, m.gen, m.mssv, m.email, ...cols.map((c) => (tracker.checks[m.id] && tracker.checks[m.id][c.id] ? "TRUE" : "FALSE")), (tracker.notes && tracker.notes[m.id]) || ""]),
      ]);
      showToast("Đã xuất file CSV KeepTrack");
    });

    renderGrid();
  }

  // ---------- 3. PR PARTNERS SHEET ----------
  const prFilter = { eventId: "all", role: "all" };

  function openPrPartnerModal(ctx, partnerId, defaultEventId) {
    const { state, esc, formatDateVN, saveState, pushUndo, openModal, renderApp } = ctx;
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
      existing ? "Cập nhật khách mời / đối tác" : "Thêm BGK · Mentor · Khách mời",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-pr-ev">Sự kiện</label>
            <select id="f-pr-ev">${state.events.map((e) => `<option value="${esc(e.id)}" ${p.eventId === e.id ? "selected" : ""}>${esc(e.name)} (${esc(formatDateVN(e.date))})</option>`).join("")}</select>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-name">Họ tên / Đơn vị *</label>
              <input id="f-pr-name" required value="${esc(p.name)}" placeholder="VD: Anh Nguyễn Minh Hoàng" />
            </div>
            <div class="field">
              <label for="f-pr-role">Vai trò</label>
              <select id="f-pr-role">${PR_ROLES.map((r) => `<option value="${esc(r)}" ${p.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select>
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-org">Tổ chức / Công ty</label>
              <input id="f-pr-org" value="${esc(p.org)}" placeholder="VD: Google Developer Expert" />
            </div>
            <div class="field">
              <label for="f-pr-contact">Email / SĐT liên hệ</label>
              <input id="f-pr-contact" value="${esc(p.contact)}" placeholder="email@domain.com" />
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-status">Trạng thái mời</label>
              <select id="f-pr-status">${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label for="f-pr-owner">PR phụ trách</label>
              <input id="f-pr-owner" value="${esc(p.prOwner)}" />
            </div>
          </div>
          <div class="field">
            <label for="f-pr-note">Ghi chú đón tiếp</label>
            <textarea id="f-pr-note">${esc(p.note)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden"></div>
        </div>
      `,
      "Lưu đối tác",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("f-pr-name").value.trim();
          if (!name) {
            const err = document.getElementById("form-error");
            err.textContent = "Thiếu họ tên/đơn vị: Vui lòng nhập tên khách mời hoặc đối tác.";
            err.classList.remove("hidden");
            document.getElementById("f-pr-name").focus();
            return;
          }
          pushUndo(existing ? `Đã cập nhật "${name}"` : `Đã thêm "${name}"`);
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
          renderApp();
        };
      }
    );
  }

  function renderPrPartnersPanel(ctx, mountEl) {
    const { state, me, esc, saveState, pushUndo, showToast, renderApp } = ctx;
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
        <div style="display:flex;align-items:center;gap:8px;">
          <button type="button" id="pr-export-csv" class="px-icon-btn" title="Tải CSV" aria-label="Tải CSV">${ICONS.download}</button>
          ${!prReadOnly ? `<button type="button" id="pr-add-partner" class="btn btn-red btn-sm">${ICONS.plus}<span>Thêm đối tác</span></button>` : ""}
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
                <th style="width:152px;">Trạng thái mời</th>
                <th>PR phụ trách</th>
                <th>Ghi chú</th>
                ${!prReadOnly ? `<th style="width:68px;"></th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((p) => {
                  const ev = state.events.find((e) => e.id === p.eventId);
                  return `
                    <tr>
                      <td><a href="#event/${esc(p.eventId)}/guests" style="font-weight:700;text-decoration:underline;">${esc(ev ? ev.name : p.eventId)}</a></td>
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
                          ? `<td class="row-del-cell">
                              <div style="display:flex;gap:4px;justify-content:flex-end;">
                                <button type="button" class="row-del-btn js-pr-edit" data-id="${esc(p.id)}" title="Chỉnh sửa">${ICONS.edit}</button>
                                <button type="button" class="row-del-btn js-pr-del" data-id="${esc(p.id)}" title="Xóa">${ICONS.close}</button>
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
        if (item) {
          item.status = sel.value;
          saveState(`Đã lưu trạng thái "${item.name}"`);
        }
      });
    });
    mountEl.querySelectorAll(".js-pr-edit").forEach((btn) => btn.addEventListener("click", () => openPrPartnerModal(ctx, btn.dataset.id)));
    mountEl.querySelectorAll(".js-pr-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.prPartners.find((p) => p.id === btn.dataset.id);
        pushUndo(`Đã xóa "${target ? target.name : "đối tác"}"`);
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
      showToast("Đã xuất file CSV đối tác PR");
    });
  }

  // ---------- 4. PR MEETING MINUTES (Consolidated Controls: Lock Inside Edit Modal!) ----------
  function openMeetingModal(ctx, meetingId) {
    const { state, me, esc, saveState, pushUndo, openModal, renderApp } = ctx;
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
      lockedForMembers: false,
      actionItems: [],
    };
    const actionText = (mt.actionItems || []).map((a) => a.text).join("\n");

    openModal(
      existing ? "Biên bản họp CLB" : "Ghi biên bản họp mới",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-mt-title">Tiêu đề cuộc họp *</label>
            <input id="f-mt-title" required value="${esc(mt.title)}" placeholder="VD: Họp Ban Operation tổng duyệt Onboarding" />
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
              <label for="f-mt-recorder">Thư ký PR</label>
              <input id="f-mt-recorder" value="${esc(mt.recorder)}" />
            </div>
            <div class="field">
              <label for="f-mt-att">Thành phần tham dự</label>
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
            <label for="f-mt-actions">Đầu việc sau họp (mỗi dòng 1 đầu việc)</label>
            <textarea id="f-mt-actions">${esc(actionText)}</textarea>
          </div>
          <div class="field">
            <label for="f-mt-report">Bản tin báo cáo sau họp</label>
            <textarea id="f-mt-report">${esc(mt.postReport)}</textarea>
          </div>
          ${
            me.role === "admin"
              ? `<label class="check-line">
                  <input id="f-mt-lock" type="checkbox" ${mt.lockedForMembers ? "checked" : ""} />
                  <span>Khóa biên bản này đối với thành viên</span>
                </label>`
              : ""
          }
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
            err.textContent = "Chưa có tiêu đề: Vui lòng nhập tên cuộc họp.";
            err.classList.remove("hidden");
            document.getElementById("f-mt-title").focus();
            return;
          }
          pushUndo(existing ? "Đã cập nhật biên bản họp" : "Đã thêm biên bản họp");
          const lines = document.getElementById("f-mt-actions").value.split("\n").map((l) => l.trim()).filter(Boolean);
          const actionItems = lines.map((text, idx) => {
            const prev = (mt.actionItems || [])[idx];
            return prev && prev.text === text ? prev : { id: `ai-${Date.now()}-${idx}`, text, team: "PR", ownerId: "", due: "", convertedTaskId: "" };
          });
          const lockEl = document.getElementById("f-mt-lock");
          const payload = {
            title,
            date: document.getElementById("f-mt-date").value,
            scope: document.getElementById("f-mt-scope").value,
            recorder: document.getElementById("f-mt-recorder").value.trim(),
            attendees: document.getElementById("f-mt-att").value.trim(),
            summary: document.getElementById("f-mt-summary").value.trim(),
            decisions: document.getElementById("f-mt-dec").value.trim(),
            postReport: document.getElementById("f-mt-report").value.trim(),
            lockedForMembers: lockEl ? lockEl.checked : !!mt.lockedForMembers,
            actionItems,
          };
          if (existing) Object.assign(existing, payload);
          else state.meetings.unshift({ id: `mt-${Date.now()}`, ...payload });
          saveState();
          mDialog.close();
          renderApp();
        };
      }
    );
  }

  function renderMeetingsPanel(ctx, mountEl) {
    const { state, me, esc, formatDateVN, showToast } = ctx;
    const prReadOnly =
      me.role !== "admin" && ((state.accessControl && state.accessControl.prSheetReadOnly) || me.canEditSheets === false);
    const canRecord = me.role === "admin" || (me.team === "PR" && !prReadOnly);

    mountEl.innerHTML = `
      <div class="filter-bar">
        <span style="font-size:13px;font-weight:700;">Lưu trữ ${state.meetings.length} biên bản họp CLB</span>
        ${canRecord ? `<button type="button" id="add-meeting-btn" class="btn btn-red btn-sm">${ICONS.plus}<span>Ghi biên bản mới</span></button>` : ""}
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
                  <div class="${canRecord ? "js-edit-meeting" : ""}" data-id="${esc(mt.id)}" style="${canRecord ? "cursor:pointer;" : ""}">
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
                      <span class="date-tag date-yellow">${esc(formatDateVN(mt.date))}</span>
                      <span class="badge badge-neutral">${esc(mt.scope)}</span>
                      <span style="font-size:12px;color:var(--ink-muted);">Thư ký: ${esc(mt.recorder)}</span>
                      ${mt.lockedForMembers ? `<span class="badge badge-neutral">${ICONS.lock}<span>Khóa TV</span></span>` : ""}
                    </div>
                    <h3 style="margin:0;font-size:17px;font-weight:700;">${esc(mt.title)}</h3>
                  </div>

                  <div style="display:flex;align-items:center;gap:6px;">
                    <button type="button" class="btn btn-sm js-copy-report" data-id="${esc(mt.id)}">${ICONS.copy}<span>Copy báo cáo</span></button>
                    ${canRecord ? `<button type="button" class="px-icon-btn js-edit-meeting" data-id="${esc(mt.id)}" title="Chỉnh sửa biên bản">${ICONS.edit}</button>` : ""}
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
                                  ? `<button type="button" class="btn btn-yellow btn-sm js-convert-action" data-mid="${esc(mt.id)}" data-aid="${esc(ai.id)}">Giao việc ${ICONS.arrowRight}</button>`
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
    mountEl.querySelectorAll(".js-edit-meeting").forEach((el) => el.addEventListener("click", () => openMeetingModal(ctx, el.dataset.id)));
    mountEl.querySelectorAll(".js-copy-report").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mt = state.meetings.find((m) => m.id === btn.dataset.id);
        if (!mt) return;
        const text = mt.postReport || `[${mt.title}]\n${mt.summary}\n${mt.decisions}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast("Đã copy bản tin báo cáo sau họp"));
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
