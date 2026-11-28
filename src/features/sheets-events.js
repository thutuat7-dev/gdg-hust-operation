// ============================================================================
// GDG-HUST · Operation — Event Dossier Workbooks (Timeline, Budget, Risks, Checklist, Guests, Docs)
// ============================================================================
(function () {
  "use strict";

  const {
    ICONS,
    DOC_CATEGORIES,
    downloadCsv,
    formatVnd,
    statusSelectTone,
    teamSelectTone,
    applyLiveSelectTone,
    bindAutoGrowTextareas,
    parseTimeSlotRange,
    shortPersonName,
    renderAssigneeTriggerChips,
    openInlineMemberPopover,
    ensureWorkbookCustomCols,
    ensurePrCustomCols,
    extractFirstHttpUrl,
    renderCustomColHeaders,
    renderCustomColCells,
    openAddCustomColumnModal,
    bindCustomColControls,
    renderRowDocAndOutputCell,
    openInlineDocLinkPopover,
    classifyDocBucket,
    renderMasterGdgFolderBook,
    detectDocMeta,
  } = window.GDG_SHEETS_CORE;

  let evDocsTableOpen = false;
  const evBinderTabs = {};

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
    if (!Array.isArray(wb.docs)) wb.docs = [];
    const wbCustomCols = ensureWorkbookCustomCols(wb);
    const prCustomCols = ensurePrCustomCols(state);

    const visibleDocs = wb.docs
      .map((doc, origIdx) => ({ doc, origIdx }))
      .filter(({ doc }) => me.role === "admin" || doc.visibility !== "admin");

    const validTabs = ["overview", "docs", "timeline", "budget", "risks", "checklist", "guests"];
    const tab = validTabs.includes(activeTab) ? activeTab : "overview";

    const totalBudget = wb.budget.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
    const totalActual = wb.budget.reduce((sum, r) => sum + (Number(r.actual) || 0), 0);
    const ckDone = wb.checklist.filter((c) => c.done).length;
    const ckTotal = wb.checklist.length;
    const ckPct = ckTotal ? Math.round((ckDone / ckTotal) * 100) : 0;
    const openRisks = wb.risks.filter((r) => r.status !== "Đã kiểm soát").length;
    const eventPartners = state.prPartners.filter((p) => p.eventId === ev.id);
    const canEdit = me.role === "admin" || (me.canEditSheets !== false && !ev.lockedForMembers);

    const linkedTasks = state.tasks.filter((t) => {
      if (t.eventId !== ev.id) return false;
      if (me.role === "admin") return true;
      const inMulti = Array.isArray(t.assignees) && t.assignees.includes(me.id);
      return inMulti || t.owner === me.id || t.support === me.id || (t.audience === "team" && t.team === me.team);
    });

    const addLabelMap = {
      docs: "Thêm link Drive",
      timeline: "Thêm mốc",
      budget: "Thêm khoản chi",
      risks: "Thêm rủi ro",
      checklist: "Thêm đầu việc",
      guests: "Thêm khách mời",
    };
    const addBtnColorMap = {
      docs: "btn-green",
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
          <div class="dossier-page dossier-page-left">
            <div class="dossier-clip-tag">TRANG BÌA HỒ SƠ · ${esc(ev.type || "KEY EVENT")}</div>

            <div class="dossier-fields-grid">
              <div class="dossier-field-box">
                <label for="dos-phase">Giai đoạn học kỳ</label>
                <textarea id="dos-phase" class="cell-textarea js-dos-meta" data-field="phase" rows="1" placeholder="Nhập giai đoạn..." ${me.role === "admin" ? "" : "disabled"}>${esc(ev.phase || "")}</textarea>
              </div>
              <div class="dossier-field-row2">
                <div class="dossier-field-box">
                  <label for="dos-date">Ngày bắt đầu (Chọn lịch)</label>
                  <input id="dos-date" type="date" class="cell-input date-pick-inp js-dos-meta" data-field="date" value="${esc(ev.date || "")}" ${me.role === "admin" ? "" : "disabled"} />
                </div>
                <div class="dossier-field-box">
                  <label for="dos-end">Ngày kết thúc (Chọn lịch)</label>
                  <input id="dos-end" type="date" class="cell-input date-pick-inp js-dos-meta" data-field="endDate" value="${esc(ev.endDate || "")}" ${me.role === "admin" ? "" : "disabled"} />
                </div>
              </div>
              <div class="dossier-field-box">
                <label for="dos-note">Mô tả & Ghi chú điều phối sự kiện ${me.role !== "admin" ? "(Do Trưởng ban thiết lập)" : ""}</label>
                <textarea id="dos-note" class="cell-textarea dossier-note-area js-dos-meta" data-field="note" rows="3" placeholder="Ghi chú địa điểm (B1, C7, Hội trường...), mục tiêu và lưu ý vận hành..." ${me.role === "admin" ? "" : "disabled"}>${esc(ev.note || "")}</textarea>
              </div>
            </div>

            <div class="dossier-sub-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span>KHO TÀI LIỆU DRIVE · DOCS & SHEETS (${visibleDocs.length})</span>
              <a href="#event/${esc(ev.id)}/docs" class="text-link-btn" style="font-size:11.5px;">+ Quản lý / Thêm link →</a>
            </div>
            <div class="dossier-docs-mini-list">
              ${
                ev.driveFolderUrl
                  ? `<a href="${esc(ev.driveFolderUrl)}" target="_blank" rel="noopener noreferrer" class="gw-doc-mini-row is-folder">
                       <span class="gw-badge gw-badge-folder">Drive Folder</span>
                       <strong style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Thư mục Google Drive gốc của sự kiện</strong>
                       <span class="gw-open-cta">Mở Folder ↗</span>
                     </a>`
                  : ""
              }
              ${
                visibleDocs.length === 0 && !ev.driveFolderUrl
                  ? `<div class="dossier-muted-empty">Chưa gắn link Google Docs / Sheets — bấm <a href="#event/${esc(ev.id)}/docs"><strong>vào Tab 2. Tài liệu Drive</strong></a> để lưu Master Sheet, Kịch bản MC, Đề án hoặc Folder.</div>`
                  : visibleDocs
                      .slice(0, 6)
                      .map(({ doc }) => {
                        const meta = detectDocMeta(doc.url);
                        return `
                          <a href="${esc(doc.url || `#event/${ev.id}/docs`)}" ${doc.url ? 'target="_blank" rel="noopener noreferrer"' : ""} class="gw-doc-mini-row">
                            <span class="gw-badge ${meta.cls}">${esc(meta.short)}</span>
                            <span class="gw-doc-mini-title">${esc(doc.title || "Tài liệu chưa đặt tên")}</span>
                            ${doc.visibility === "admin" ? `<span class="badge badge-yellow" style="font-size:10px;">Chỉ Admin</span>` : ""}
                            <span class="gw-open-cta">${doc.url ? "Mở ↗" : "Chưa có link"}</span>
                          </a>
                        `;
                      })
                      .join("")
              }
            </div>

            <div class="dossier-sub-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span>ĐẦU VIỆC ĐÃ PHÂN CÔNG TRONG SỰ KIỆN (${linkedTasks.length})</span>
              <span style="font-size:11px;color:var(--ink-secondary);font-weight:700;">Chọn tên Phụ trách ở các tab Timeline, Dự trù, Rủi ro, Checklist, Khách mời để giao việc trực tiếp</span>
            </div>
            <div class="dossier-linked-list">
              ${
                linkedTasks.length === 0
                  ? `<div class="dossier-muted-empty">Chưa phân công ai — hãy mở tab <a href="#event/${esc(ev.id)}/timeline"><strong>Timeline</strong></a>, <a href="#event/${esc(ev.id)}/budget"><strong>Dự trù</strong></a> hoặc <a href="#event/${esc(ev.id)}/checklist"><strong>Checklist</strong></a> và chọn tên ở cột <strong>Phụ trách</strong> để giao việc ngay!</div>`
                  : linkedTasks
                      .map((t) => {
                        const tDoc = t.docUrl ? detectDocMeta(t.docUrl) : null;
                        const srcHref = `#event/${ev.id}/${t.sourceTab || "checklist"}`;
                        return `
                          <div class="dossier-task-chip">
                            <a href="${esc(srcHref)}" class="badge badge-neutral" style="text-decoration:none;" title="Mở đúng tab nguồn của công việc này">${esc(t.sourceLabel || "Checklist")} ↗</a>
                            <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : t.team === "Inno" ? "badge-yellow" : "badge-blue"}">${esc(t.team)}</span>
                            <span style="flex:1;font-weight:700;word-break:break-word;">${esc(t.title)}</span>
                            ${
                              t.docUrl
                                ? `<a href="${esc(t.docUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge ${tDoc.cls}" title="Mở file làm việc">${esc(tDoc.short)} ↗</a>`
                                : ""
                            }
                            ${
                              t.outputUrl
                                ? `<a href="${esc(t.outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet" title="Mở file kết quả thành viên nộp">KQ nộp ↗</a>`
                                : ""
                            }
                            <span class="badge ${badgeClass(t.status)}">${esc(t.status)}</span>
                          </div>`;
                      })
                      .join("")
              }
            </div>
          </div>

          <div class="dossier-center-spine" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>

          <div class="dossier-page dossier-page-right">
            <div class="dossier-pixel-sticky">
              <div class="dossier-sticky-pin" aria-hidden="true"></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div>
                  <div class="dossier-sticky-title">TÓM TẮT TIẾN ĐỘ HỒ SƠ</div>
                  <div style="font-size:13px;font-weight:700;margin-top:3px;">
                    Hoàn thành <strong>${ckDone}/${ckTotal} (${ckPct}%)</strong> mục Checklist · <strong>${visibleDocs.length}</strong> file Google Docs/Sheets
                  </div>
                </div>
                <img src="assets/club/doc.png" alt="" class="px-art" style="height:34px;width:auto;" />
              </div>
              <div class="progress-mini" style="margin-top:8px;background:#ffffff;"><div class="progress-mini-bar" style="width:${ckPct}%;"></div></div>
            </div>

            <div class="dossier-sub-head" style="margin-top:4px;">6 PHÂN HỆ CHI TIẾT TRONG SỔ (BẤM ĐỂ MỞ TAB)</div>
            <div class="dossier-summary-cards">
              <a href="#event/${esc(ev.id)}/docs" class="dos-mod-card dmc-green" style="grid-column:1 / -1;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <div class="dmc-num">${visibleDocs.length} tài liệu Google Drive · Docs · Sheets</div>
                    <div class="dmc-lbl">Mở kho lưu trữ Masterplan, Đề án, Kịch bản MC, Slide & Form sự kiện →</div>
                  </div>
                  <img src="assets/club/docs.png" alt="" class="px-art" style="height:28px;width:auto;" />
                </div>
              </a>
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
    } else if (tab === "docs") {
      const pocketEntries = [];
      if (ev.driveFolderUrl) {
        pocketEntries.push({
          sourceType: "ev_folder",
          evObj: ev,
          origIdx: -1,
          title: `Folder Drive Gốc — ${ev.name}`,
          url: ev.driveFolderUrl,
          category: "Kế hoạch & Hành chính",
          team: "Chung",
          visibility: "all",
          note: "Thư mục lưu trữ gốc trên Google Drive của sự kiện",
          meta: detectDocMeta(ev.driveFolderUrl),
          canToggleVis: false,
          canAssign: false,
          canDelete: false,
        });
      }
      visibleDocs.forEach(({ doc, origIdx }) => {
        pocketEntries.push({
          sourceType: "ev_doc",
          evObj: ev,
          origIdx,
          title: doc.title || "Tài liệu sự kiện",
          url: doc.url || "",
          category: doc.category || DOC_CATEGORIES[0],
          team: doc.team || "Chung",
          owner: doc.owner || "",
          visibility: doc.visibility || "all",
          note: doc.note || "",
          meta: detectDocMeta(doc.url),
          canToggleVis: true,
          canAssign: true,
          canDelete: true,
        });
      });

      const evFolders = pocketEntries.filter((e) => classifyDocBucket(e.meta.kind) === "folder");
      const evSheets = pocketEntries.filter((e) => classifyDocBucket(e.meta.kind) === "gsheet");
      const evDocs = pocketEntries.filter((e) => classifyDocBucket(e.meta.kind) === "gdoc");
      const evSlides = pocketEntries.filter((e) => classifyDocBucket(e.meta.kind) === "slides_other");

      const curEvTab = evBinderTabs[ev.id] || "cover";

      tabBody = `
        <div class="sheet-card" style="overflow:visible;">
          <div class="sheet-totals strip-green" style="justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span>Sổ lưu trữ sự kiện: <strong>${pocketEntries.length} mục</strong> — bấm 4 mác bên mép sổ để mở ngăn tài liệu</span>
              ${
                canEdit
                  ? `<button type="button" id="toggle-ev-docs-table" class="btn btn-subtle btn-sm" style="padding:3px 9px;font-size:11.5px;">
                       ${evDocsTableOpen ? "Ẩn bảng chỉnh sửa chi tiết" : "Mở bảng chỉnh sửa chi tiết"}
                     </button>`
                  : ""
              }
            </div>
            ${
              me.role === "admin"
                ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                     <input id="ev-drive-folder-inp" type="url" class="cell-input" style="width:255px;height:30px;font-size:12px;" value="${esc(ev.driveFolderUrl || "")}" placeholder="Dán link Folder Drive gốc sự kiện..." />
                     ${
                       ev.driveFolderUrl
                         ? `<a href="${esc(ev.driveFolderUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-yellow btn-sm">Mở Folder Gốc ↗</a>`
                         : ""
                     }
                   </div>`
                : ev.driveFolderUrl
                ? `<a href="${esc(ev.driveFolderUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-yellow btn-sm">Mở Folder Drive Sự Kiện ↗</a>`
                : ""
            }
          </div>

          ${
            canEdit
              ? `<div class="gw-quick-add-bar">
                   <input id="gw-new-title" type="text" class="sheet-inp" placeholder="+ Tên tài liệu (VD: Script MC / Đề án mượn phòng / MSP Tổng)..." />
                   <input id="gw-new-url" type="url" class="sheet-inp" placeholder="Dán link Google Docs, Google Sheets, Drive Folder, Canva..." />
                   <select id="gw-new-cat" class="sheet-sel">
                     ${DOC_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
                   </select>
                   <select id="gw-new-team" class="sheet-sel">
                     ${["Chung", "Event", "HR", "PR", "Inno"].map((tm) => `<option value="${tm}">${tm === "Chung" ? "Cả ban" : tm}</option>`).join("")}
                   </select>
                   ${
                     me.role === "admin"
                       ? `<select id="gw-new-vis" class="sheet-sel" title="Phân quyền ai nhìn thấy link này">
                            <option value="all">Cả ban xem</option>
                            <option value="admin">Chỉ Admin</option>
                          </select>`
                       : ""
                   }
                   <button type="button" id="gw-new-add-btn" class="btn btn-green btn-sm" style="white-space:nowrap;">+ Lưu Link ↵</button>
                 </div>`
              : ""
          }

          <div style="padding:18px 20px 26px;">
            ${renderMasterGdgFolderBook(esc, {
              activeTab: curEvTab,
              folders: evFolders,
              sheets: evSheets,
              docs: evDocs,
              slides: evSlides,
              isAdmin: me.role === "admin",
              canDelete: canEdit,
              coverSubline: `Sự kiện: ${ev.name} · Sổ Lưu Trữ Drive, Sheets, Docs & Slides`,
            })}
          </div>

          <!-- Optional Detailed Spreadsheet Table for Bulk Text Editing -->
          <div class="sheet-scroll ${evDocsTableOpen ? "" : "hidden"}" id="ev-docs-raw-table" style="border-top:2px solid var(--ink);">
            <table class="sheet-table sheet-wrap-table">
              <thead>
                <tr>
                  <th style="width:118px;">Loại file</th>
                  <th style="min-width:190px;">Tên tài liệu</th>
                  <th style="width:155px;">Nhóm tài liệu</th>
                  <th style="width:98px;">Mảng</th>
                  <th style="min-width:165px;">Phụ trách (Giao việc)</th>
                  <th style="width:136px;">Hạn hoàn thiện</th>
                  ${me.role === "admin" ? `<th style="width:116px;">Quyền xem</th>` : ""}
                  <th style="min-width:210px;">Link Google Docs / Sheets / Drive</th>
                  <th style="min-width:140px;">Ghi chú</th>
                  ${renderCustomColHeaders(esc, wbCustomCols.docs, canEdit)}
                  <th style="width:112px;text-align:right;">Mở / KQ</th>
                </tr>
              </thead>
              <tbody>
                ${visibleDocs
                  .map(({ doc, origIdx }) => {
                    const meta = detectDocMeta(doc.url);
                    const deptDefault = ["Event", "HR", "PR", "Inno"].includes(doc.team) ? doc.team : "Event";
                    return `
                      <tr>
                        <td><span class="gw-badge ${meta.cls}">${esc(meta.short)}</span></td>
                        <td><textarea class="cell-textarea js-doc-cell" data-idx="${origIdx}" data-field="title" rows="1" ${canEdit ? "" : "disabled"}>${esc(doc.title || "")}</textarea></td>
                        <td>
                          <select class="cell-select js-doc-cell" data-idx="${origIdx}" data-field="category" ${canEdit ? "" : "disabled"}>
                            ${DOC_CATEGORIES.map((c) => `<option value="${esc(c)}" ${doc.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <select class="cell-select ${teamSelectTone(doc.team)} js-doc-cell" data-idx="${origIdx}" data-field="team" ${canEdit ? "" : "disabled"}>
                            ${["Chung", "Event", "HR", "PR", "Inno"].map((tm) => `<option value="${tm}" ${(doc.team || "Chung") === tm ? "selected" : ""}>${tm}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="doc" data-idx="${origIdx}" data-dept="${esc(deptDefault)}" ${canEdit ? "" : "disabled"}>
                            ${renderAssigneeTriggerChips(esc, state, doc.owner, !canEdit)}
                          </button>
                        </td>
                        <td>
                          <input type="date" class="cell-input date-pick-inp js-doc-cell" data-idx="${origIdx}" data-field="due" value="${esc(doc.due || ev.date || "")}" ${canEdit ? "" : "disabled"} />
                        </td>
                        ${
                          me.role === "admin"
                            ? `<td>
                                 <select class="cell-select ${doc.visibility === "admin" ? "tone-st-wait" : "tone-st-done"} js-doc-cell" data-idx="${origIdx}" data-field="visibility">
                                   <option value="all" ${doc.visibility !== "admin" ? "selected" : ""}>Cả ban xem</option>
                                   <option value="admin" ${doc.visibility === "admin" ? "selected" : ""}>Chỉ Admin</option>
                                 </select>
                               </td>`
                            : ""
                        }
                        <td><input type="url" class="cell-input js-doc-cell" data-idx="${origIdx}" data-field="url" value="${esc(doc.url || "")}" ${canEdit ? "" : "disabled"} /></td>
                        <td><textarea class="cell-textarea js-doc-cell" data-idx="${origIdx}" data-field="note" rows="1" ${canEdit ? "" : "disabled"}>${esc(doc.note || "")}</textarea></td>
                        ${renderCustomColCells(esc, state, wbCustomCols.docs, doc, origIdx, canEdit)}
                        <td style="text-align:right;white-space:nowrap;">
                          <div style="display:inline-flex;align-items:center;gap:5px;">
                            ${doc.url ? `<a href="${esc(doc.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm" style="padding:4px 8px;font-size:11.5px;">Mở ↗</a>` : ""}
                            ${doc.outputUrl ? `<a href="${esc(doc.outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet" title="Mở file kết quả thành viên nộp">KQ nộp ↗</a>` : ""}
                            ${canEdit ? `<button type="button" class="row-del-btn js-del-doc" data-idx="${origIdx}" title="Xóa">${ICONS.close}</button>` : ""}
                          </div>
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
    } else if (tab === "timeline") {
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-totals strip-blue" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span>Timeline &amp; Run-of-Show: <strong>${wb.timeline.length} mốc chương trình</strong></span>
            <span class="ev-assign-inline-hint">Chọn tên ở cột <strong>Phụ trách / Hỗ trợ</strong> là mốc đó tự thành công việc giao cho thành viên · Bấm <strong>+ Thêm cột</strong> góc phải nếu cần mở rộng!</span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table sheet-wrap-table">
              <thead>
                <tr>
                  <th style="width:136px;">Ngày diễn ra</th>
                  <th style="width:192px;">Khung giờ</th>
                  <th style="min-width:140px;">Địa điểm / Khu vực</th>
                  <th style="min-width:205px;">Hoạt động chính</th>
                  <th style="min-width:165px;">Đạo cụ / Kỹ thuật</th>
                  <th style="width:104px;">Mảng</th>
                  <th style="min-width:170px;">Phụ trách chính (Giao)</th>
                  <th style="min-width:160px;">Nhân sự hỗ trợ</th>
                  <th style="min-width:128px;">File kịch bản / KQ</th>
                  <th style="width:142px;">Trạng thái</th>
                  <th style="min-width:155px;">Ghi chú vận hành</th>
                  ${renderCustomColHeaders(esc, wbCustomCols.timeline, canEdit)}
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.timeline
                  .map((row, idx) => {
                    const tr = parseTimeSlotRange(row.time);
                    const deptDefault = ["Event", "HR", "PR", "Inno"].includes(row.team) ? row.team : "Event";
                    return `
                      <tr>
                        <td>
                          <input type="date" class="cell-input date-pick-inp js-tl-cell" data-idx="${idx}" data-field="date" value="${esc(row.date || ev.date || "")}" ${canEdit ? "" : "disabled"} />
                        </td>
                        <td>
                          <div class="time-slot-widget">
                            <input type="time" class="time-pick-inp js-tl-time" data-idx="${idx}" data-part="start" value="${esc(tr.start)}" title="Giờ bắt đầu" ${canEdit ? "" : "disabled"} />
                            <span class="time-sep">–</span>
                            <input type="time" class="time-pick-inp js-tl-time" data-idx="${idx}" data-part="end" value="${esc(tr.end)}" title="Giờ kết thúc" ${canEdit ? "" : "disabled"} />
                          </div>
                        </td>
                        <td><textarea class="cell-textarea js-tl-cell" data-idx="${idx}" data-field="location" rows="1" placeholder="VD: Hội trường / Sảnh..." ${canEdit ? "" : "disabled"}>${esc(row.location || "")}</textarea></td>
                        <td><textarea class="cell-textarea js-tl-cell" data-idx="${idx}" data-field="item" rows="1" placeholder="Nhập hoạt động..." ${canEdit ? "" : "disabled"}>${esc(row.item)}</textarea></td>
                        <td><textarea class="cell-textarea js-tl-cell" data-idx="${idx}" data-field="props" rows="1" placeholder="VD: 2 Mic, Slide, Nhạc..." ${canEdit ? "" : "disabled"}>${esc(row.props || "")}</textarea></td>
                        <td>
                          <select class="cell-select ${teamSelectTone(row.team)} js-tl-cell" data-idx="${idx}" data-field="team" ${canEdit ? "" : "disabled"}>
                            ${["Event", "HR", "PR", "Inno", "Marcom", "Developer", "Chung"].map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="tl" data-idx="${idx}" data-dept="${esc(deptDefault)}" ${canEdit ? "" : "disabled"}>
                            ${renderAssigneeTriggerChips(esc, state, row.owner, !canEdit)}
                          </button>
                        </td>
                        <td>
                          <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="tl_sup" data-idx="${idx}" data-dept="${esc(deptDefault)}" ${canEdit ? "" : "disabled"}>
                            ${renderAssigneeTriggerChips(esc, state, row.supportOwner, !canEdit, "+ Chọn hỗ trợ")}
                          </button>
                        </td>
                        <td>
                          ${renderRowDocAndOutputCell(esc, "tl", idx, row.docUrl, row.outputUrl, canEdit)}
                        </td>
                        <td>
                          <select class="cell-select ${statusSelectTone(row.status)} js-tl-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                            ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                          </select>
                        </td>
                        <td><textarea class="cell-textarea js-tl-cell" data-idx="${idx}" data-field="note" rows="1" placeholder="—" ${canEdit ? "" : "disabled"}>${esc(row.note)}</textarea></td>
                        ${renderCustomColCells(esc, state, wbCustomCols.timeline, row, idx, canEdit)}
                        ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-tl" data-idx="${idx}" title="Xóa dòng" aria-label="Xóa dòng">${ICONS.close}</button></td>` : ""}
                      </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "budget") {
      const BUDGET_STATUSES = [
        "Chờ duyệt",
        "Đã duyệt",
        "Đã mua / Chờ hoàn ứng",
        "Đã tạm ứng",
        "Đã quyết toán",
        "Dự phòng",
      ];
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-totals strip-yellow" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
              <span>Dự trù: <strong id="budget-total-est">${formatVnd(totalBudget)}</strong></span>
              <span>Thực chi: <strong id="budget-total-act">${formatVnd(totalActual)}</strong></span>
              <span>Còn lại: <strong id="budget-total-diff">${formatVnd(totalBudget - totalActual)}</strong></span>
            </div>
            <span class="ev-assign-inline-hint">Đầy đủ <strong>Nguồn hàng</strong>, <strong>Phụ trách đi mua</strong> &amp; <strong>Người trả / Ứng tiền</strong> · Bấm <strong>+ Thêm cột</strong> nếu cần thêm cột riêng!</span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table sheet-wrap-table">
              <thead>
                <tr>
                  <th style="min-width:185px;">Khoản mục chi</th>
                  <th style="width:122px;">Nhóm</th>
                  <th style="width:74px;">ĐVT</th>
                  <th style="width:64px;">SL</th>
                  <th style="width:116px;">Đơn giá (đ)</th>
                  <th style="width:122px;">Thành tiền</th>
                  <th style="width:116px;">Thực chi (đ)</th>
                  <th style="min-width:185px;">Nguồn hàng / Nơi mua</th>
                  <th style="min-width:170px;">Phụ trách đi mua (Giao)</th>
                  <th style="min-width:168px;">Người trả / Ứng tiền</th>
                  <th style="width:136px;">Hạn mua</th>
                  <th style="min-width:124px;">Hóa đơn / KQ</th>
                  <th style="width:156px;">Trạng thái</th>
                  <th style="min-width:155px;">Ghi chú (STK hoàn ứng...)</th>
                  ${renderCustomColHeaders(esc, wbCustomCols.budget, canEdit)}
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.budget
                  .map((row, idx) => {
                    const line = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
                    const vendorLink = extractFirstHttpUrl(row.vendor);
                    return `
                      <tr>
                        <td><textarea class="cell-textarea js-bg-cell" data-idx="${idx}" data-field="item" rows="1" placeholder="Tên khoản mục..." ${canEdit ? "" : "disabled"}>${esc(row.item)}</textarea></td>
                        <td>
                          <select class="cell-select js-bg-cell" data-idx="${idx}" data-field="category" ${canEdit ? "" : "disabled"}>
                            ${["Hậu cần", "In ấn", "Quà tặng", "Giải thưởng", "Truyền thông", "Thiết bị / Thuê mượn", "Dự phòng", "Khác"].map((c) => `<option value="${c}" ${row.category === c ? "selected" : ""}>${c}</option>`).join("")}
                          </select>
                        </td>
                        <td><input type="text" class="cell-input js-bg-cell" data-idx="${idx}" data-field="unit" value="${esc(row.unit || "")}" placeholder="Cái/Bộ" ${canEdit ? "" : "disabled"} /></td>
                        <td><input type="number" min="0" class="cell-input js-bg-cell" data-idx="${idx}" data-field="qty" value="${esc(row.qty)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="unitPrice" value="${esc(row.unitPrice)}" ${canEdit ? "" : "disabled"} /></td>
                        <td style="padding-left:10px;"><strong class="js-bg-line-total" data-idx="${idx}">${formatVnd(line)}</strong></td>
                        <td><input type="number" min="0" step="1000" class="cell-input js-bg-cell" data-idx="${idx}" data-field="actual" value="${esc(row.actual)}" ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <textarea class="cell-textarea js-bg-cell" data-idx="${idx}" data-field="vendor" rows="1" placeholder="Shopee / Nhà in / Siêu thị..." ${canEdit ? "" : "disabled"}>${esc(row.vendor || "")}</textarea>
                          ${vendorLink ? `<div style="margin-top:3px;"><a href="${esc(vendorLink)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-link">Mở nguồn hàng ↗</a></div>` : ""}
                        </td>
                        <td>
                          <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="bg" data-idx="${idx}" data-dept="Event" ${canEdit ? "" : "disabled"}>
                            ${renderAssigneeTriggerChips(esc, state, row.owner, !canEdit, "+ Người đi mua")}
                          </button>
                        </td>
                        <td>
                          <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="bg_payer" data-idx="${idx}" data-dept="Inno" ${canEdit ? "" : "disabled"}>
                            ${renderAssigneeTriggerChips(esc, state, row.payer, !canEdit, "+ Người trả / Quỹ")}
                          </button>
                        </td>
                        <td>
                          <input type="date" class="cell-input date-pick-inp js-bg-cell" data-idx="${idx}" data-field="due" value="${esc(row.due || ev.date || "")}" ${canEdit ? "" : "disabled"} />
                        </td>
                        <td>
                          ${renderRowDocAndOutputCell(esc, "bg", idx, row.docUrl, row.outputUrl, canEdit)}
                        </td>
                        <td>
                          <select class="cell-select ${statusSelectTone(row.status === "Đã mua / Chờ hoàn ứng" ? "Chờ duyệt" : row.status)} js-bg-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                            ${BUDGET_STATUSES.map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                          </select>
                        </td>
                        <td><textarea class="cell-textarea js-bg-cell" data-idx="${idx}" data-field="note" rows="1" placeholder="STK / Lưu ý..." ${canEdit ? "" : "disabled"}>${esc(row.note)}</textarea></td>
                        ${renderCustomColCells(esc, state, wbCustomCols.budget, row, idx, canEdit)}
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
      const RISK_AREAS = [
        "Kỹ thuật & Thiết bị",
        "Nhân sự & Diễn giả",
        "Địa điểm & Thời tiết",
        "Tài chính & Hậu cần",
        "Truyền thông",
        "Khác",
      ];
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-totals strip-red" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span>Quản trị rủi ro: <strong>${wb.risks.length} tình huống</strong></span>
            <span class="ev-assign-inline-hint">Chọn tên ở cột <strong>Người trực</strong> để phân công trực tiếp thành viên · Bấm <strong>+ Thêm cột</strong> để mở rộng bảng!</span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table sheet-wrap-table">
              <thead>
                <tr>
                  <th style="width:152px;">Khâu / Hạng mục</th>
                  <th style="min-width:185px;">Tình huống rủi ro</th>
                  <th style="width:114px;">Khả năng</th>
                  <th style="width:114px;">Mức ảnh hưởng</th>
                  <th style="min-width:185px;">Cách phòng ngừa</th>
                  <th style="min-width:190px;">Phương án dự phòng (Plan B)</th>
                  <th style="min-width:172px;">Người trực (Giao việc)</th>
                  <th style="width:136px;">Hạn rà soát</th>
                  <th style="width:146px;">Trạng thái</th>
                  <th style="min-width:145px;">Ghi chú</th>
                  ${renderCustomColHeaders(esc, wbCustomCols.risks, canEdit)}
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.risks
                  .map(
                    (row, idx) => `
                    <tr>
                      <td>
                        <select class="cell-select js-rk-cell" data-idx="${idx}" data-field="area" ${canEdit ? "" : "disabled"}>
                          ${RISK_AREAS.map((a) => `<option value="${a}" ${(row.area || RISK_AREAS[0]) === a ? "selected" : ""}>${a}</option>`).join("")}
                        </select>
                      </td>
                      <td><textarea class="cell-textarea js-rk-cell" data-idx="${idx}" data-field="risk" rows="1" placeholder="Mô tả rủi ro..." ${canEdit ? "" : "disabled"}>${esc(row.risk)}</textarea></td>
                      <td>
                        <select class="cell-select ${statusSelectTone(row.likelihood || "Trung bình")} js-rk-cell" data-idx="${idx}" data-field="likelihood" ${canEdit ? "" : "disabled"}>
                          ${["Cao", "Trung bình", "Thấp"].map((lv) => `<option value="${lv}" ${(row.likelihood || "Trung bình") === lv ? "selected" : ""}>${lv}</option>`).join("")}
                        </select>
                      </td>
                      <td>
                        <select class="cell-select ${statusSelectTone(row.level)} js-rk-cell" data-idx="${idx}" data-field="level" ${canEdit ? "" : "disabled"}>
                          ${["Cao", "Trung bình", "Thấp"].map((lv) => `<option value="${lv}" ${row.level === lv ? "selected" : ""}>${lv}</option>`).join("")}
                        </select>
                      </td>
                      <td><textarea class="cell-textarea js-rk-cell" data-idx="${idx}" data-field="prevention" rows="1" placeholder="Chuẩn bị trước..." ${canEdit ? "" : "disabled"}>${esc(row.prevention)}</textarea></td>
                      <td><textarea class="cell-textarea js-rk-cell" data-idx="${idx}" data-field="planB" rows="1" placeholder="Xử lý khi xảy ra..." ${canEdit ? "" : "disabled"}>${esc(row.planB)}</textarea></td>
                      <td>
                        <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="rk" data-idx="${idx}" data-dept="Event" ${canEdit ? "" : "disabled"}>
                          ${renderAssigneeTriggerChips(esc, state, row.owner, !canEdit)}
                        </button>
                        ${row.outputUrl ? `<div style="margin-top:4px;"><a href="${esc(row.outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet">KQ nộp ↗</a></div>` : ""}
                      </td>
                      <td>
                        <input type="date" class="cell-input date-pick-inp js-rk-cell" data-idx="${idx}" data-field="due" value="${esc(row.due || ev.date || "")}" ${canEdit ? "" : "disabled"} />
                      </td>
                      <td>
                        <select class="cell-select ${statusSelectTone(row.status)} js-rk-cell" data-idx="${idx}" data-field="status" ${canEdit ? "" : "disabled"}>
                          ${["Đang theo dõi", "Đã kiểm soát", "Đang xảy ra"].map((s) => `<option value="${s}" ${row.status === s ? "selected" : ""}>${s}</option>`).join("")}
                        </select>
                      </td>
                      <td><textarea class="cell-textarea js-rk-cell" data-idx="${idx}" data-field="note" rows="1" placeholder="—" ${canEdit ? "" : "disabled"}>${esc(row.note || "")}</textarea></td>
                      ${renderCustomColCells(esc, state, wbCustomCols.risks, row, idx, canEdit)}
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
      const CK_PHASES = ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện"];
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-totals strip-green" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span>Tiến độ chuẩn bị: <strong>${ckDone}/${ckTotal} (${ckPct}%)</strong></span>
            <span class="ev-assign-inline-hint">Chọn tên ở cột <strong>Phụ trách</strong> để giao trực tiếp đầu việc chuẩn bị · Bấm <strong>+ Thêm cột</strong> để tạo thêm cột riêng!</span>
          </div>
          <div class="sheet-scroll">
            <table class="sheet-table sheet-wrap-table">
              <thead>
                <tr>
                  <th style="width:50px;text-align:center;">Xong</th>
                  <th style="width:138px;">Giai đoạn</th>
                  <th style="min-width:210px;">Đầu việc chuẩn bị</th>
                  <th style="min-width:148px;">Số lượng / Quy cách</th>
                  <th style="width:108px;">Ưu tiên</th>
                  <th style="width:106px;">Mảng</th>
                  <th style="min-width:172px;">Phụ trách (Giao việc)</th>
                  <th style="min-width:126px;">File làm / KQ</th>
                  <th style="width:138px;">Hạn chót</th>
                  <th style="min-width:150px;">Ghi chú</th>
                  ${renderCustomColHeaders(esc, wbCustomCols.checklist, canEdit)}
                  ${canEdit ? `<th style="width:38px;"></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${wb.checklist
                  .map((row, idx) => {
                    const deptDefault = ["Event", "HR", "PR", "Inno"].includes(row.team) ? row.team : "Event";
                    const curPrio = row.priority || "Trung bình";
                    return `
                      <tr class="${row.done ? "row-is-done" : ""}">
                        <td class="tick-cell"><input type="checkbox" class="tick-box js-ck-toggle" data-idx="${idx}" ${row.done ? "checked" : ""} ${canEdit ? "" : "disabled"} /></td>
                        <td>
                          <select class="cell-select js-ck-cell" data-idx="${idx}" data-field="phase" ${canEdit ? "" : "disabled"}>
                            ${CK_PHASES.map((ph) => `<option value="${ph}" ${(row.phase || CK_PHASES[0]) === ph ? "selected" : ""}>${ph}</option>`).join("")}
                          </select>
                        </td>
                        <td><textarea class="cell-textarea js-ck-cell" data-idx="${idx}" data-field="title" rows="1" style="${row.done ? "text-decoration:line-through;opacity:0.6;" : ""}" ${canEdit ? "" : "disabled"}>${esc(row.title)}</textarea></td>
                        <td><textarea class="cell-textarea js-ck-cell" data-idx="${idx}" data-field="spec" rows="1" placeholder="SL / Kích thước..." ${canEdit ? "" : "disabled"}>${esc(row.spec || "")}</textarea></td>
                        <td>
                          <select class="cell-select ${statusSelectTone(curPrio)} js-ck-cell" data-idx="${idx}" data-field="priority" ${canEdit ? "" : "disabled"}>
                            ${["Cao", "Trung bình", "Thấp"].map((pr) => `<option value="${pr}" ${curPrio === pr ? "selected" : ""}>${pr}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <select class="cell-select ${teamSelectTone(row.team)} js-ck-cell" data-idx="${idx}" data-field="team" ${canEdit ? "" : "disabled"}>
                            ${["Event", "HR", "PR", "Inno", "Marcom", "Developer"].map((t) => `<option value="${t}" ${row.team === t ? "selected" : ""}>${t}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="ck" data-idx="${idx}" data-dept="${esc(deptDefault)}" ${canEdit ? "" : "disabled"}>
                            ${renderAssigneeTriggerChips(esc, state, row.owner, !canEdit)}
                          </button>
                        </td>
                        <td>
                          ${renderRowDocAndOutputCell(esc, "ck", idx, row.docUrl, row.outputUrl, canEdit)}
                        </td>
                        <td><input type="date" class="cell-input date-pick-inp js-ck-cell" data-idx="${idx}" data-field="due" value="${esc(row.due)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><textarea class="cell-textarea js-ck-cell" data-idx="${idx}" data-field="note" rows="1" placeholder="—" ${canEdit ? "" : "disabled"}>${esc(row.note)}</textarea></td>
                        ${renderCustomColCells(esc, state, wbCustomCols.checklist, row, idx, canEdit)}
                        ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-ck" data-idx="${idx}" title="Xóa mục" aria-label="Xóa">${ICONS.close}</button></td>` : ""}
                      </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      const { PR_ROLES } = window.GDG_DATA;
      tabBody = `
        <div class="sheet-card">
          <div class="sheet-totals strip-red" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span>Khách mời · Diễn giả · BGK · Đối tác: <strong>${eventPartners.length} đơn vị / cá nhân</strong></span>
            <span class="ev-assign-inline-hint">Sửa trực tiếp mọi ô như Sheet · Chọn tên ở cột <strong>PR phụ trách</strong> để giao việc mời khách!</span>
          </div>
          ${
            eventPartners.length === 0
              ? `<div class="empty-box">${window.GDG_ART.emptyStateArt()}<span>Chưa có BGK, Diễn giả hoặc Nhà tài trợ cho sự kiện này — bấm <strong>+ Thêm khách mời</strong> ở góc phải trên cùng!</span></div>`
              : `<div class="sheet-scroll">
                  <table class="sheet-table sheet-wrap-table">
                    <thead>
                      <tr>
                        <th style="min-width:170px;">Họ tên / Đơn vị</th>
                        <th style="width:152px;">Vai trò</th>
                        <th style="min-width:155px;">Chức danh &amp; Tổ chức</th>
                        <th style="min-width:165px;">Liên hệ (Mail / SĐT / FB)</th>
                        <th style="min-width:128px;">Thư mời / Deck</th>
                        <th style="width:152px;">Trạng thái mời</th>
                        <th style="min-width:172px;">PR phụ trách (Giao)</th>
                        <th style="min-width:165px;">Đón tiếp / Quà cảm ơn</th>
                        <th style="min-width:150px;">Ghi chú</th>
                        ${renderCustomColHeaders(esc, prCustomCols, canEdit)}
                        ${canEdit ? `<th style="width:38px;"></th>` : ""}
                      </tr>
                    </thead>
                    <tbody>
                      ${eventPartners
                        .map(
                          (p) => `
                          <tr>
                            <td><textarea class="cell-textarea js-ev-pr-cell" data-id="${esc(p.id)}" data-field="name" rows="1" placeholder="Tên khách mời..." ${canEdit ? "" : "disabled"}>${esc(p.name || "")}</textarea></td>
                            <td>
                              <select class="cell-select tone-tm-red js-ev-pr-cell" data-id="${esc(p.id)}" data-field="role" ${canEdit ? "" : "disabled"}>
                                ${PR_ROLES.map((r) => `<option value="${esc(r)}" ${p.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
                              </select>
                            </td>
                            <td><textarea class="cell-textarea js-ev-pr-cell" data-id="${esc(p.id)}" data-field="org" rows="1" placeholder="Đơn vị / Chức danh..." ${canEdit ? "" : "disabled"}>${esc(p.org || "")}</textarea></td>
                            <td><textarea class="cell-textarea js-ev-pr-cell" data-id="${esc(p.id)}" data-field="contact" rows="1" placeholder="Email / SĐT / Link FB..." ${canEdit ? "" : "disabled"}>${esc(p.contact || "")}</textarea></td>
                            <td>
                              ${renderRowDocAndOutputCell(esc, "pr", p.id, p.docUrl, p.outputUrl, canEdit)}
                            </td>
                            <td>
                              <select class="cell-select ${statusSelectTone(p.status)} js-ev-partner-status" data-id="${esc(p.id)}" ${canEdit ? "" : "disabled"}>
                                ${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${s}</option>`).join("")}
                              </select>
                            </td>
                            <td>
                              <button type="button" class="mp-trigger-btn js-mp-trigger" data-kind="pr" data-pid="${esc(p.id)}" data-dept="PR" ${canEdit ? "" : "disabled"}>
                                ${renderAssigneeTriggerChips(esc, state, p.prOwner, !canEdit)}
                              </button>
                            </td>
                            <td><textarea class="cell-textarea js-ev-pr-cell" data-id="${esc(p.id)}" data-field="hospitality" rows="1" placeholder="Quà / Hoa / Đón tiếp..." ${canEdit ? "" : "disabled"}>${esc(p.hospitality || "")}</textarea></td>
                            <td><textarea class="cell-textarea js-ev-pr-cell" data-id="${esc(p.id)}" data-field="note" rows="1" placeholder="—" ${canEdit ? "" : "disabled"}>${esc(p.note || "")}</textarea></td>
                            ${renderCustomColCells(esc, state, prCustomCols, p, p.id, canEdit)}
                            ${canEdit ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-del-ev-pr" data-id="${esc(p.id)}" title="Xóa khách mời">${ICONS.close}</button></td>` : ""}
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
              me.role === "admin"
                ? `<select id="dossier-status-select" class="select-clean ${statusSelectTone(ev.status)}" aria-label="Đổi trạng thái sự kiện">
                     ${EVENT_STATUSES.map((st) => `<option value="${esc(st)}" ${ev.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
                   </select>`
                : `<span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>`
            }
            ${me.role === "admin" && ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm">Sheet gốc ${ICONS.external}</a>` : ""}
            ${
              me.role === "admin"
                ? `<button type="button" class="btn btn-sm js-edit-event" data-event-id="${esc(ev.id)}">${ICONS.settings}<span>Sửa & Phân quyền</span></button>`
                : ""
            }
          </div>
        </div>

        <div class="dossier-index-bar">
          <nav class="folder-tab-strip" style="margin-top:0;" aria-label="7 phân hệ trong Sổ Hồ Sơ">
            <a href="#event/${esc(ev.id)}/overview" class="diecut-tab tab-c-yellow ${tab === "overview" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">1. Tổng quan</a>
            <a href="#event/${esc(ev.id)}/docs" class="diecut-tab tab-c-green ${tab === "docs" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">2. Tài liệu Drive (${visibleDocs.length})</a>
            <a href="#event/${esc(ev.id)}/timeline" class="diecut-tab tab-c-blue ${tab === "timeline" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">3. Timeline (${wb.timeline.length})</a>
            <a href="#event/${esc(ev.id)}/budget" class="diecut-tab tab-c-yellow ${tab === "budget" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">4. Dự trù / Thu chi</a>
            <a href="#event/${esc(ev.id)}/risks" class="diecut-tab tab-c-red ${tab === "risks" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">5. Rủi ro (${wb.risks.length})</a>
            <a href="#event/${esc(ev.id)}/checklist" class="diecut-tab tab-c-green ${tab === "checklist" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">6. Checklist (${ckDone}/${ckTotal})</a>
            <a href="#event/${esc(ev.id)}/guests" class="diecut-tab tab-c-red ${tab === "guests" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">7. Khách mời (${eventPartners.length})</a>
          </nav>

          ${
            tab !== "overview"
              ? `<div style="display:flex;align-items:center;gap:8px;padding-bottom:6px;flex-wrap:wrap;">
                   <button type="button" id="ev-export-csv" class="px-icon-btn" title="Tải xuống file CSV" aria-label="Tải CSV">${ICONS.download}</button>
                   ${canEdit ? `<button type="button" id="ev-add-custom-col" class="btn btn-subtle btn-sm" title="Thêm cột tùy chỉnh mới vào bảng này">+ Thêm cột</button>` : ""}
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

    bindAutoGrowTextareas(appEl);

    const triggerWorkbookSync = (notifyNewAssignees) => {
      if (typeof ctx.syncEventWorkbook === "function") {
        ctx.syncEventWorkbook(Boolean(notifyNewAssignees));
      }
    };

    // Bind Inline Multi-Member Picker Buttons across Docs, Timeline, Budget, Risks, Checklist & Guests!
    appEl.querySelectorAll(".js-mp-trigger").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const kind = btn.dataset.kind;
        const idx = Number(btn.dataset.idx);
        const dept = btn.dataset.dept || "Event";

        if (kind === "tl") {
          openInlineMemberPopover(btn, state, esc, dept, wb.timeline[idx].owner, (nextVal) => {
            wb.timeline[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã giao việc mốc Timeline cho ${nextVal}` : "Đã gỡ phân công Timeline");
          });
        } else if (kind === "tl_sup") {
          openInlineMemberPopover(
            btn,
            state,
            esc,
            dept,
            wb.timeline[idx].supportOwner || "",
            (nextVal) => {
              wb.timeline[idx].supportOwner = nextVal;
              btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false, "+ Chọn hỗ trợ");
              triggerWorkbookSync(true);
              saveState(nextVal ? `Đã thêm nhân sự hỗ trợ: ${nextVal}` : "Đã gỡ nhân sự hỗ trợ");
            },
            { headTitle: "CHỌN NHÂN SỰ HỖ TRỢ (CHỌN NHIỀU)" }
          );
        } else if (kind === "bg") {
          openInlineMemberPopover(btn, state, esc, dept, wb.budget[idx].owner, (nextVal) => {
            wb.budget[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false, "+ Người đi mua");
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã giao khoản mục Dự trù cho ${nextVal}` : "Đã gỡ phân công Dự trù");
          });
        } else if (kind === "bg_payer") {
          openInlineMemberPopover(
            btn,
            state,
            esc,
            dept,
            wb.budget[idx].payer || "",
            (nextVal) => {
              wb.budget[idx].payer = nextVal;
              btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false, "+ Người trả / Quỹ");
              triggerWorkbookSync(false);
              saveState(nextVal ? `Đã cập nhật người trả / ứng tiền: ${nextVal}` : "Đã gỡ người trả tiền");
            },
            { headTitle: "NGƯỜI TRẢ / ỨNG TIỀN TRƯỚC", quickPresets: ["Quỹ CLB"] }
          );
        } else if (kind === "rk") {
          openInlineMemberPopover(btn, state, esc, dept, wb.risks[idx].owner, (nextVal) => {
            wb.risks[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã giao trực Rủi ro cho ${nextVal}` : "Đã gỡ phân công Rủi ro");
          });
        } else if (kind === "ck") {
          openInlineMemberPopover(btn, state, esc, dept, wb.checklist[idx].owner, (nextVal) => {
            wb.checklist[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã giao đầu việc Checklist cho ${nextVal}` : "Đã gỡ phân công Checklist");
          });
        } else if (kind === "doc") {
          openInlineMemberPopover(btn, state, esc, dept, wb.docs[idx].owner, (nextVal) => {
            wb.docs[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã phân công tài liệu cho ${nextVal}` : "Đã gỡ phân công tài liệu");
          });
        } else if (kind === "pr") {
          const pObj = state.prPartners.find((p) => p.id === btn.dataset.pid);
          if (!pObj) return;
          openInlineMemberPopover(btn, state, esc, "PR", pObj.prOwner, (nextVal) => {
            pObj.prOwner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã giao PR phụ trách cho ${nextVal}` : "Đã gỡ PR phụ trách");
          });
        }
      });
    });

    // Bind Inline Working File Link Attachment (`+ Đính file`) on Timeline, Budget, Checklist & Guests!
    appEl.querySelectorAll(".js-wb-doc-link").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const kind = btn.dataset.kind;
        const ref = btn.dataset.ref;
        const idx = Number(ref);
        const targetRow =
          kind === "tl"
            ? wb.timeline[idx]
            : kind === "bg"
            ? wb.budget[idx]
            : kind === "ck"
            ? wb.checklist[idx]
            : kind === "pr"
            ? state.prPartners.find((p) => p.id === ref)
            : null;
        if (!targetRow) return;
        openInlineDocLinkPopover(btn, ev, wb, state, esc, targetRow.docUrl || "", (nextUrl) => {
          targetRow.docUrl = nextUrl;
          triggerWorkbookSync(false);
          saveState(nextUrl ? "Đã đính kèm link file làm việc!" : "Đã gỡ link file làm việc");
          renderApp();
        });
      });
    });

    // Bind Dual Time-Slot Pickers (`Khung giờ`) in Timeline!
    appEl.querySelectorAll(".js-tl-time").forEach((inp) => {
      inp.addEventListener("change", () => {
        const idx = Number(inp.dataset.idx);
        const rowTr = inp.closest(".time-slot-widget");
        const sVal = rowTr.querySelector('[data-part="start"]').value;
        const eVal = rowTr.querySelector('[data-part="end"]').value;
        wb.timeline[idx].time = sVal && eVal ? `${sVal} – ${eVal}` : sVal || eVal || "";
        triggerWorkbookSync(false);
        saveState("Đã lưu khung giờ Timeline");
      });
    });

    const statusSel = document.getElementById("dossier-status-select");
    if (statusSel) {
      statusSel.addEventListener("change", () => {
        pushUndo(`Đổi trạng thái "${ev.name}" → ${statusSel.value}`);
        ev.status = statusSel.value;
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    }

    appEl.querySelectorAll(".js-dos-meta").forEach((el) => {
      el.addEventListener("change", () => {
        if (me.role !== "admin") return;
        ev[el.dataset.field] = el.value;
        triggerWorkbookSync(false);
        saveState("Đã lưu thông tin Tổng quan sự kiện");
      });
    });

    appEl.querySelectorAll(".js-tl-cell").forEach((el) => {
      el.addEventListener("change", () => {
        const idx = Number(el.dataset.idx);
        const f = el.dataset.field;
        wb.timeline[idx][f] = el.value;
        if (el.tagName === "SELECT") {
          applyLiveSelectTone(el, f === "team");
          if (f === "team") {
            el.closest("tr")
              .querySelectorAll(".js-mp-trigger")
              .forEach((mpBtn) => {
                mpBtn.dataset.dept = ["Event", "HR", "PR", "Inno"].includes(el.value) ? el.value : "Event";
              });
          }
        }
        triggerWorkbookSync(false);
        saveState("Đã lưu mốc Timeline");
      });
    });
    appEl.querySelectorAll(".js-del-tl").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa mốc Timeline");
        wb.timeline.splice(Number(btn.dataset.idx), 1);
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-bg-cell").forEach((el) => {
      let lastRenderedVendorUrl =
        el.dataset.field === "vendor" ? extractFirstHttpUrl(wb.budget[Number(el.dataset.idx)] && wb.budget[Number(el.dataset.idx)].vendor) : "";
      const handler = (evObj) => {
        const idx = Number(el.dataset.idx);
        const f = el.dataset.field;
        wb.budget[idx][f] = f === "qty" || f === "unitPrice" || f === "actual" ? Number(el.value) || 0 : el.value;
        if (el.tagName === "SELECT" && f === "status") applyLiveSelectTone(el, false);
        if (evObj && evObj.type === "change") {
          triggerWorkbookSync(false);
          if (f === "vendor") {
            const nextVendorUrl = extractFirstHttpUrl(wb.budget[idx].vendor);
            if (nextVendorUrl !== lastRenderedVendorUrl) {
              lastRenderedVendorUrl = nextVendorUrl;
              saveState("Đã lưu nguồn hàng");
              renderApp();
              return;
            }
          }
        }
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
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });
    appEl.querySelectorAll(".js-del-bg").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa khoản mục chi");
        wb.budget.splice(Number(btn.dataset.idx), 1);
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-rk-cell").forEach((el) => {
      el.addEventListener("change", () => {
        wb.risks[Number(el.dataset.idx)][el.dataset.field] = el.value;
        if (el.tagName === "SELECT" && el.dataset.field !== "area") applyLiveSelectTone(el, false);
        triggerWorkbookSync(false);
        saveState("Đã lưu bảng rủi ro");
      });
    });
    appEl.querySelectorAll(".js-del-rk").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa dòng rủi ro");
        wb.risks.splice(Number(btn.dataset.idx), 1);
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-ck-toggle").forEach((cb) => {
      cb.addEventListener("change", () => {
        pushUndo(cb.checked ? "Đã đánh dấu hoàn thành" : "Đã bỏ đánh dấu");
        wb.checklist[Number(cb.dataset.idx)].done = cb.checked;
        wb.checklist[Number(cb.dataset.idx)].taskStatus = cb.checked ? "Hoàn thành" : "Đang làm";
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    });
    appEl.querySelectorAll(".js-ck-cell").forEach((el) => {
      el.addEventListener("change", () => {
        const idx = Number(el.dataset.idx);
        const f = el.dataset.field;
        wb.checklist[idx][f] = el.value;
        if (el.tagName === "SELECT") {
          if (f === "team") {
            applyLiveSelectTone(el, true);
            const mpBtn = el.closest("tr").querySelector(".js-mp-trigger");
            if (mpBtn) {
              mpBtn.dataset.dept = ["Event", "HR", "PR", "Inno"].includes(el.value) ? el.value : "Event";
            }
          } else if (f === "priority") {
            applyLiveSelectTone(el, false);
          }
        }
        triggerWorkbookSync(false);
        saveState("Đã lưu Checklist");
      });
    });
    appEl.querySelectorAll(".js-del-ck").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndo("Đã xóa đầu việc Checklist");
        wb.checklist.splice(Number(btn.dataset.idx), 1);
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-ev-partner-status").forEach((sel) => {
      sel.addEventListener("change", () => {
        const found = state.prPartners.find((p) => p.id === sel.dataset.id);
        if (found) {
          found.status = sel.value;
          applyLiveSelectTone(sel, false);
          triggerWorkbookSync(false);
          saveState("Đã cập nhật trạng thái khách mời");
        }
      });
    });
    appEl.querySelectorAll(".js-ev-pr-cell").forEach((el) => {
      el.addEventListener("change", () => {
        const found = state.prPartners.find((p) => p.id === el.dataset.id);
        if (!found) return;
        found[el.dataset.field] = el.value;
        triggerWorkbookSync(false);
        saveState("Đã lưu thông tin khách mời");
      });
    });
    appEl.querySelectorAll(".js-del-ev-pr").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.prPartners.find((p) => p.id === btn.dataset.id);
        pushUndo(`Đã xóa khách mời "${found ? found.name : ""}"`);
        state.prPartners = state.prPartners.filter((p) => p.id !== btn.dataset.id);
        triggerWorkbookSync(false);
        saveState();
        renderApp();
      });
    });

    // Bind Universal Custom Columns (`+ Thêm cột`) for the active Event tab!
    const tabCustomMap = {
      docs: { title: "Tài liệu Drive", cols: wbCustomCols.docs, getRow: (k) => wb.docs[Number(k)] },
      timeline: { title: "Timeline kịch bản", cols: wbCustomCols.timeline, getRow: (k) => wb.timeline[Number(k)] },
      budget: { title: "Dự trù / Thu chi", cols: wbCustomCols.budget, getRow: (k) => wb.budget[Number(k)] },
      risks: { title: "Quản trị Rủi ro", cols: wbCustomCols.risks, getRow: (k) => wb.risks[Number(k)] },
      checklist: { title: "Checklist chuẩn bị", cols: wbCustomCols.checklist, getRow: (k) => wb.checklist[Number(k)] },
      guests: {
        title: "Khách mời / BGK",
        cols: prCustomCols,
        getRow: (k) => state.prPartners.find((p) => p.id === k),
      },
    };
    const activeCustomSpec = tabCustomMap[tab];
    if (activeCustomSpec) {
      bindCustomColControls(appEl, ctx, activeCustomSpec.cols, activeCustomSpec.getRow);
      const addCustomColBtn = document.getElementById("ev-add-custom-col");
      if (addCustomColBtn) {
        addCustomColBtn.addEventListener("click", () => {
          openAddCustomColumnModal(ctx, `${ev.name} · ${activeCustomSpec.title}`, activeCustomSpec.cols, () => {
            if (tab === "docs") evDocsTableOpen = true;
            renderApp();
          });
        });
      }
    }

    // Bind Kho Tài Liệu Drive (Google Docs / Sheets / Folder) in Event Dossier
    appEl.querySelectorAll(".js-mbk-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        evBinderTabs[ev.id] = tabBtn.dataset.tab || "cover";
        renderApp();
      });
    });

    const toggleRawTblBtn = document.getElementById("toggle-ev-docs-table");
    if (toggleRawTblBtn) {
      toggleRawTblBtn.addEventListener("click", () => {
        evDocsTableOpen = !evDocsTableOpen;
        renderApp();
      });
    }

    appEl.querySelectorAll(".js-pocket-vis").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (me.role !== "admin") return;
        const idx = Number(btn.dataset.idx);
        if (!wb.docs[idx]) return;
        wb.docs[idx].visibility = wb.docs[idx].visibility === "admin" ? "all" : "admin";
        saveState(wb.docs[idx].visibility === "admin" ? "Đã đổi sang Chỉ Admin" : "Đã mở cho Cả ban xem");
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-pocket-assign").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const idx = Number(btn.dataset.idx);
        const docItem = wb.docs[idx];
        if (!docItem) return;
        const dept = ["Event", "HR", "PR", "Inno"].includes(docItem.team) ? docItem.team : "Event";
        openInlineMemberPopover(btn, state, esc, dept, docItem.owner || "", (nextVal) => {
          docItem.owner = nextVal;
          btn.textContent = nextVal ? `Phụ trách: ${shortPersonName(nextVal.split(",")[0])}` : "+ Phân công";
          triggerWorkbookSync(true);
          saveState(nextVal ? `Đã phân công tài liệu cho ${nextVal}` : "Đã gỡ phân công tài liệu");
        });
      });
    });

    appEl.querySelectorAll(".js-pocket-del").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const idx = Number(btn.dataset.idx);
        if (!wb.docs[idx]) return;
        pushUndo(`Đã xóa tài liệu "${wb.docs[idx].title || ""}"`);
        wb.docs.splice(idx, 1);
        triggerWorkbookSync(false);
        saveState("Đã xóa tài liệu");
        renderApp();
      });
    });

    const folderUrlInp = document.getElementById("ev-drive-folder-inp");
    if (folderUrlInp) {
      folderUrlInp.addEventListener("change", () => {
        if (me.role !== "admin") return;
        ev.driveFolderUrl = folderUrlInp.value.trim();
        saveState("Đã cập nhật link Folder Drive gốc của sự kiện");
        renderApp();
      });
    }

    const gwAddBtn = document.getElementById("gw-new-add-btn");
    const gwTitleInp = document.getElementById("gw-new-title");
    const gwUrlInp = document.getElementById("gw-new-url");
    const submitNewEventDoc = () => {
      const titleVal = gwTitleInp ? gwTitleInp.value.trim() : "";
      const urlVal = gwUrlInp ? gwUrlInp.value.trim() : "";
      if (!titleVal && !urlVal) {
        if (gwTitleInp) gwTitleInp.focus();
        return;
      }
      const catEl = document.getElementById("gw-new-cat");
      const teamEl = document.getElementById("gw-new-team");
      const visEl = document.getElementById("gw-new-vis");
      const guessed = detectDocMeta(urlVal);
      pushUndo("Đã thêm tài liệu Drive");
      wb.docs.unshift({
        id: `doc-${Date.now()}`,
        title: titleVal || `${guessed.short} — ${ev.name}`,
        category: catEl ? catEl.value : DOC_CATEGORIES[0],
        team: teamEl ? teamEl.value : "Chung",
        owner: "",
        due: ev.date || "",
        visibility: visEl ? visEl.value : "all",
        url: urlVal,
        note: "",
      });
      saveState("Đã lưu link tài liệu vào Sổ sự kiện!");
      renderApp();
    };
    if (gwAddBtn) gwAddBtn.addEventListener("click", submitNewEventDoc);
    [gwTitleInp, gwUrlInp].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submitNewEventDoc();
        }
      });
    });

    appEl.querySelectorAll(".js-doc-cell").forEach((el) => {
      el.addEventListener("change", () => {
        const idx = Number(el.dataset.idx);
        const f = el.dataset.field;
        if (!wb.docs[idx]) return;
        wb.docs[idx][f] = el.value;
        triggerWorkbookSync(false);
        saveState("Đã lưu cập nhật tài liệu");
        if (f === "url" || f === "visibility") renderApp();
      });
    });

    appEl.querySelectorAll(".js-del-doc").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        if (!wb.docs[idx]) return;
        pushUndo(`Đã xóa tài liệu "${wb.docs[idx].title || ""}"`);
        wb.docs.splice(idx, 1);
        triggerWorkbookSync(false);
        saveState("Đã xóa link tài liệu");
        renderApp();
      });
    });

    appEl.querySelectorAll(".js-assign-from-doc").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const docItem = wb.docs[idx];
        if (!docItem || !ctx.openTaskModalFromDoc) return;
        ctx.openTaskModalFromDoc(ev, docItem);
      });
    });

    const addBtn = document.getElementById("ev-primary-add");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (tab === "guests") {
          openPrPartnerModal(ctx, null, ev.id);
          return;
        }
        if (tab === "docs") {
          const tInp = document.getElementById("gw-new-title");
          if (tInp) {
            tInp.focus();
            return;
          }
          wb.docs.push({
            id: `doc-${Date.now()}`,
            title: "",
            category: DOC_CATEGORIES[0],
            team: "Chung",
            owner: "",
            due: ev.date || "",
            visibility: "all",
            url: "",
            note: "",
          });
        } else if (tab === "timeline") {
          wb.timeline.push({
            id: `tl-${Date.now()}`,
            date: ev.date || "",
            time: "08:00 – 08:30",
            location: "",
            item: "",
            props: "",
            team: "Event",
            owner: "",
            supportOwner: "",
            docUrl: "",
            status: "Chưa bắt đầu",
            note: "",
          });
        } else if (tab === "budget") {
          wb.budget.push({
            id: `bg-${Date.now()}`,
            item: "",
            category: "Hậu cần",
            unit: "Cái",
            qty: 1,
            unitPrice: 0,
            actual: 0,
            vendor: "",
            owner: "",
            payer: "Quỹ CLB",
            due: ev.date || "",
            docUrl: "",
            status: "Chờ duyệt",
            note: "",
          });
        } else if (tab === "risks") {
          wb.risks.push({
            id: `rk-${Date.now()}`,
            area: "Kỹ thuật & Thiết bị",
            risk: "",
            likelihood: "Trung bình",
            level: "Trung bình",
            prevention: "",
            planB: "",
            owner: "",
            due: ev.date || "",
            status: "Đang theo dõi",
            note: "",
          });
        } else if (tab === "checklist") {
          wb.checklist.push({
            id: `ck-${Date.now()}`,
            done: false,
            phase: "Trước sự kiện",
            title: "",
            spec: "",
            priority: "Trung bình",
            team: "Event",
            owner: "",
            docUrl: "",
            due: ev.date || "",
            note: "",
          });
        }
        saveState("Đã thêm dòng mới");
        renderApp();
        const textareas = document.querySelectorAll("#app tbody tr:last-child textarea.cell-textarea");
        if (textareas[0]) textareas[0].focus();
      });
    }

    const exportBtn = document.getElementById("ev-export-csv");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const ccHeaders = (cols) => (cols || []).map((c) => c.label);
        const ccVals = (cols, r) =>
          (cols || []).map((c) => {
            const v = r && r.custom && r.custom[c.id];
            return c.type === "checkbox" ? (v ? "TRUE" : "FALSE") : v != null ? v : "";
          });
        if (tab === "docs") {
          downloadCsv(`${ev.id}-tai-lieu-drive.csv`, [
            ["Tên tài liệu", "Nhóm", "Mảng", "Phụ trách", "Hạn", "Quyền xem", "URL", "Ghi chú", ...ccHeaders(wbCustomCols.docs)],
            ...visibleDocs.map(({ doc }) => [
              doc.title,
              doc.category,
              doc.team,
              doc.owner || "",
              doc.due || "",
              doc.visibility || "all",
              doc.url,
              doc.note,
              ...ccVals(wbCustomCols.docs, doc),
            ]),
          ]);
        } else if (tab === "timeline") {
          downloadCsv(`${ev.id}-timeline.csv`, [
            [
              "Ngày diễn ra",
              "Khung giờ",
              "Địa điểm / Khu vực",
              "Hoạt động",
              "Đạo cụ / Kỹ thuật",
              "Mảng",
              "Phụ trách chính",
              "Nhân sự hỗ trợ",
              "File kịch bản",
              "Trạng thái",
              "Ghi chú",
              ...ccHeaders(wbCustomCols.timeline),
            ],
            ...wb.timeline.map((r) => [
              r.date || ev.date || "",
              r.time,
              r.location || "",
              r.item,
              r.props || "",
              r.team,
              r.owner,
              r.supportOwner || "",
              r.docUrl || "",
              r.status,
              r.note,
              ...ccVals(wbCustomCols.timeline, r),
            ]),
          ]);
        } else if (tab === "budget") {
          downloadCsv(`${ev.id}-thu-chi.csv`, [
            [
              "Khoản mục",
              "Nhóm",
              "ĐVT",
              "SL",
              "Đơn giá",
              "Thành tiền",
              "Thực chi",
              "Nguồn hàng / Nơi mua",
              "Phụ trách đi mua",
              "Người trả / Ứng tiền",
              "Hạn mua",
              "Hóa đơn / KQ",
              "Trạng thái",
              "Ghi chú",
              ...ccHeaders(wbCustomCols.budget),
            ],
            ...wb.budget.map((r) => [
              r.item,
              r.category,
              r.unit || "",
              r.qty,
              r.unitPrice,
              (Number(r.qty) || 0) * (Number(r.unitPrice) || 0),
              r.actual,
              r.vendor || "",
              r.owner || "",
              r.payer || "",
              r.due || "",
              r.outputUrl || r.docUrl || "",
              r.status,
              r.note,
              ...ccVals(wbCustomCols.budget, r),
            ]),
          ]);
        } else if (tab === "risks") {
          downloadCsv(`${ev.id}-rui-ro.csv`, [
            [
              "Khâu / Hạng mục",
              "Rủi ro",
              "Khả năng",
              "Mức ảnh hưởng",
              "Phòng ngừa",
              "Plan B",
              "Người trực",
              "Hạn rà soát",
              "Trạng thái",
              "Ghi chú",
              ...ccHeaders(wbCustomCols.risks),
            ],
            ...wb.risks.map((r) => [
              r.area || "",
              r.risk,
              r.likelihood || "Trung bình",
              r.level,
              r.prevention,
              r.planB,
              r.owner,
              r.due || "",
              r.status,
              r.note || "",
              ...ccVals(wbCustomCols.risks, r),
            ]),
          ]);
        } else if (tab === "checklist") {
          downloadCsv(`${ev.id}-checklist.csv`, [
            [
              "Xong",
              "Giai đoạn",
              "Đầu việc",
              "Số lượng / Quy cách",
              "Ưu tiên",
              "Mảng",
              "Phụ trách",
              "Hạn",
              "Ghi chú",
              ...ccHeaders(wbCustomCols.checklist),
            ],
            ...wb.checklist.map((r) => [
              r.done ? "TRUE" : "FALSE",
              r.phase || "Trước sự kiện",
              r.title,
              r.spec || "",
              r.priority || "Trung bình",
              r.team,
              r.owner,
              r.due,
              r.note,
              ...ccVals(wbCustomCols.checklist, r),
            ]),
          ]);
        } else if (tab === "guests") {
          downloadCsv(`${ev.id}-khach-moi.csv`, [
            [
              "Họ tên / Đơn vị",
              "Vai trò",
              "Tổ chức",
              "Liên hệ",
              "Thư mời / Deck",
              "Trạng thái mời",
              "PR phụ trách",
              "Đón tiếp / Quà cảm ơn",
              "Ghi chú",
              ...ccHeaders(prCustomCols),
            ],
            ...eventPartners.map((p) => [
              p.name,
              p.role,
              p.org,
              p.contact,
              p.docUrl || "",
              p.status,
              p.prOwner,
              p.hospitality || "",
              p.note,
              ...ccVals(prCustomCols, p),
            ]),
          ]);
        }
        showToast("Đã xuất file CSV thành công");
      });
    }

    ctx.bindActionButtons(me);
  }


  const openPrPartnerModal = function () {
    if (window.GDG_SHEETS && window.GDG_SHEETS.openPrPartnerModal) {
      return window.GDG_SHEETS.openPrPartnerModal.apply(null, arguments);
    }
  };

  window.GDG_SHEETS = Object.assign(window.GDG_SHEETS || {}, {
    renderEventWorkspace,
  });
})();
