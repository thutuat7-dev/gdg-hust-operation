// ============================================================================
// GDG-HUST · Operation — HR KeepTrack, PR Partners, Meeting Minutes & Master Drive Vault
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

  // ---------- 2. HR KEEPTRACK SHEET (117 Members, Auto-Wrapping Notes) ----------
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
        if (hrFilter.onlyMissingCol !== "all") {
          const done = tracker.checks[m.id] && tracker.checks[m.id][hrFilter.onlyMissingCol];
          if (done) return false;
        }
        if (q) {
          const hay = [m.name, m.mssv, m.email, m.ban, m.mang].map(normText).join(" ");
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function renderGrid() {
      const filtered = getFiltered();
      const summaryEl = document.getElementById("hr-kt-summary");
      const wrapEl = document.getElementById("hr-kt-table-wrap");

      const firstCol = cols[0];
      const doneFirst = firstCol
        ? filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][firstCol.id]).length
        : 0;

      summaryEl.innerHTML = `
        <span>Đang hiển thị: <strong>${filtered.length}/${roster.length}</strong> thành viên</span>
        ${firstCol ? `<span>${esc(firstCol.label)}: <strong>${doneFirst}/${filtered.length}</strong> đã tick</span>` : ""}
        ${hrReadOnly ? `<span class="badge badge-neutral">${ICONS.lock}<span>Chỉ xem</span></span>` : ""}
      `;

      wrapEl.innerHTML = `
        <table class="sheet-table sheet-wrap-table">
          <thead>
            <tr>
              <th class="sheet-sticky-col" style="min-width:190px;">Thành viên</th>
              <th style="width:135px;">Ban · Mảng</th>
              <th style="width:62px;">Gen</th>
              ${cols
                .map((c) => {
                  const isTick = !c.dataType || c.dataType === "checkbox";
                  const done = filtered.filter((m) => tracker.checks[m.id] && tracker.checks[m.id][c.id]).length;
                  const pct = filtered.length ? Math.round((done / filtered.length) * 100) : 0;
                  const lockControl =
                    me.role === "admin"
                      ? `<button type="button" class="text-link-btn js-hr-col-lock" data-cid="${esc(c.id)}" style="margin-left:5px;vertical-align:middle;" title="${c.locked ? "Mở khóa cột này" : "Khóa cột không cho sửa"}">${c.locked ? ICONS.lock : ICONS.unlock}</button>`
                      : c.locked
                      ? `<span style="margin-left:4px;vertical-align:middle;opacity:0.65;" title="Cột đã khóa">${ICONS.lock}</span>`
                      : "";
                  const delControl =
                    !hrReadOnly && me.role === "admin"
                      ? `<button type="button" class="cc-del-col-btn js-hr-col-del" data-cid="${esc(c.id)}" style="margin-left:5px;vertical-align:middle;" title="Xóa cột '${esc(c.label)}' (bấm Ctrl+Z nếu xóa nhầm)">×</button>`
                      : "";
                  return `<th style="text-align:${isTick ? "center" : "left"};min-width:${isTick ? "135px" : "155px"};">
                    <div style="white-space:normal;line-height:1.3;">${esc(c.label)}${lockControl}${delControl}</div>
                    ${isTick ? `<span class="col-pct">${done}/${filtered.length} (${pct}%)</span>` : `<span class="col-pct">Đã điền: ${done}/${filtered.length}</span>`}
                  </th>`;
                })
                .join("")}
              <th style="min-width:185px;">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((m) => {
                const rowChecks = tracker.checks[m.id] || {};
                const noteVal = (tracker.notes && tracker.notes[m.id]) || "";
                const banCls =
                  m.ban === "Operation"
                    ? "badge-green"
                    : m.ban === "Developer"
                    ? "badge-blue"
                    : m.ban === "Marcom"
                    ? "badge-red"
                    : "badge-yellow";
                return `
                  <tr>
                    <td class="sheet-sticky-col">
                      <div style="font-weight:700;">${esc(m.name)}</div>
                      <div style="font-size:11.5px;color:var(--ink-muted);">${esc(m.mssv || m.id)}</div>
                    </td>
                    <td><span class="badge ${banCls}">${esc(m.ban || "CLB")}${m.mang ? " · " + esc(m.mang) : ""}</span></td>
                    <td>G${esc(m.gen)}</td>
                    ${cols
                      .map((c) => {
                        const disabled = hrReadOnly || (me.role !== "admin" && c.locked);
                        const isTick = !c.dataType || c.dataType === "checkbox";
                        const rawVal = rowChecks[c.id];
                        if (isTick) {
                          return `<td class="tick-cell" style="${c.locked ? "background:#f6f2e8;" : ""}">
                            <input type="checkbox" class="tick-box js-hr-tick" data-mid="${esc(m.id)}" data-cid="${esc(c.id)}" ${rawVal ? "checked" : ""} ${disabled ? "disabled" : ""} />
                          </td>`;
                        }
                        const strVal = rawVal != null && rawVal !== false ? String(rawVal) : "";
                        if (c.dataType === "number") {
                          return `<td style="${c.locked ? "background:#f6f2e8;" : ""}"><input type="number" class="cell-input js-hr-val" data-mid="${esc(m.id)}" data-cid="${esc(c.id)}" value="${esc(strVal)}" placeholder="0" ${disabled ? "disabled" : ""} /></td>`;
                        }
                        if (c.dataType === "date") {
                          return `<td style="${c.locked ? "background:#f6f2e8;" : ""}"><input type="date" class="cell-input date-pick-inp js-hr-val" data-mid="${esc(m.id)}" data-cid="${esc(c.id)}" value="${esc(strVal)}" ${disabled ? "disabled" : ""} /></td>`;
                        }
                        if (c.dataType === "url") {
                          const lnk = extractFirstHttpUrl(strVal);
                          return `<td style="${c.locked ? "background:#f6f2e8;" : ""}">
                            <input type="url" class="cell-input js-hr-val" data-mid="${esc(m.id)}" data-cid="${esc(c.id)}" value="${esc(strVal)}" placeholder="Dán link..." ${disabled ? "disabled" : ""} />
                            ${lnk ? `<div style="margin-top:3px;"><a href="${esc(lnk)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-link">Mở link ↗</a></div>` : ""}
                          </td>`;
                        }
                        return `<td style="${c.locked ? "background:#f6f2e8;" : ""}"><textarea class="cell-textarea js-hr-val" data-mid="${esc(m.id)}" data-cid="${esc(c.id)}" rows="1" placeholder="—" ${disabled ? "disabled" : ""}>${esc(strVal)}</textarea></td>`;
                      })
                      .join("")}
                    <td><textarea class="cell-textarea js-hr-note" data-mid="${esc(m.id)}" rows="1" placeholder="—" ${hrReadOnly ? "disabled" : ""}>${esc(noteVal)}</textarea></td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      `;

      bindAutoGrowTextareas(wrapEl);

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

      wrapEl.querySelectorAll(".js-hr-col-del").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = cols.findIndex((c) => c.id === btn.dataset.cid);
          if (idx < 0) return;
          const removed = cols[idx];
          pushUndo(`Đã xóa cột "${removed.label}"`);
          cols.splice(idx, 1);
          saveState(`Đã xóa cột "${removed.label}" (nhấn Ctrl+Z nếu xóa nhầm)`);
          renderApp();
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

      wrapEl.querySelectorAll(".js-hr-val").forEach((inp) => {
        inp.addEventListener("change", () => {
          if (!tracker.checks[inp.dataset.mid]) tracker.checks[inp.dataset.mid] = {};
          const colObj = cols.find((c) => c.id === inp.dataset.cid);
          tracker.checks[inp.dataset.mid][inp.dataset.cid] =
            colObj && colObj.dataType === "number" ? (inp.value === "" ? "" : Number(inp.value)) : inp.value;
          saveState("Đã lưu dữ liệu KeepTrack");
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
          "+ Thêm cột mới · HR KeepTrack",
          `
            <div class="form-stack">
              <div class="field">
                <label for="f-col-label">Tên cột theo dõi *</label>
                <input id="f-col-label" required placeholder="VD: Cmt bài Giáng sinh / Size áo CLB / Đóng quỹ đợt 1..." />
              </div>
              <div class="field">
                <label for="f-col-dtype">Kiểu ô dữ liệu</label>
                <select id="f-col-dtype">
                  <option value="checkbox" selected>Ô tích chọn ✓ (Điểm danh / Tương tác / Đã nộp)</option>
                  <option value="text">Chữ &amp; Ghi chú (VD: Size áo S/M/L, Ca trực...)</option>
                  <option value="number">Con số / Tiền (VD: Số tiền đóng quỹ VNĐ)</option>
                  <option value="url">Đường link (VD: Link bài đăng / Link minh chứng)</option>
                  <option value="date">Ngày tháng (Chọn lịch)</option>
                </select>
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
                  <label for="f-col-date">Ngày mốc (Chọn lịch)</label>
                  <input id="f-col-date" type="date" />
                </div>
              </div>
              <div id="form-error" class="form-alert hidden"></div>
            </div>
          `,
          "Tạo cột",
          (mForm, mDialog) => {
            bindAutoGrowTextareas(mForm);
            mForm.onsubmit = (e) => {
              e.preventDefault();
              const label = document.getElementById("f-col-label").value.trim();
              if (!label) {
                const err = document.getElementById("form-error");
                err.textContent = "Chưa có tên cột: Hãy nhập tên hoạt động cần theo dõi.";
                err.classList.remove("hidden");
                document.getElementById("f-col-label").focus();
                return;
              }
              pushUndo(`Đã thêm cột "${label}"`);
              tracker.columns.push({
                id: `col_${Date.now()}`,
                label,
                dataType: document.getElementById("f-col-dtype").value || "checkbox",
                type: document.getElementById("f-col-type").value,
                date: document.getElementById("f-col-date").value,
                locked: false,
              });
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
        ...list.map((m) => [
          m.stt,
          m.name,
          m.ban,
          m.mang,
          m.gen,
          m.mssv,
          m.email,
          ...cols.map((c) => {
            const v = tracker.checks[m.id] && tracker.checks[m.id][c.id];
            if (!c.dataType || c.dataType === "checkbox") return v ? "TRUE" : "FALSE";
            return v != null ? v : "";
          }),
          (tracker.notes && tracker.notes[m.id]) || "",
        ]),
      ]);
      showToast("Đã xuất file CSV KeepTrack");
    });

    renderGrid();
  }

  // ---------- 3. PR PARTNERS SHEET (With PR Multi-Member Picker & Color-Coded Statuses) ----------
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
      docUrl: "",
      status: "Đã lên list",
      prOwner: "Nguyễn Anh Kiệt",
      hospitality: "",
      note: "",
    };

    const prPeople = state.people.filter((m) => m.team === "PR" || m.role === "admin");
    const initOwners = new Set(
      String(p.prOwner || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
    );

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
              <label for="f-pr-org">Chức danh &amp; Tổ chức</label>
              <input id="f-pr-org" value="${esc(p.org)}" placeholder="VD: Google Developer Expert" />
            </div>
            <div class="field">
              <label for="f-pr-contact">Email / SĐT / Link FB liên hệ</label>
              <input id="f-pr-contact" value="${esc(p.contact)}" placeholder="email@domain.com / 09..." />
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-status">Trạng thái mời</label>
              <select id="f-pr-status">${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label for="f-pr-doc">Link thư mời / Proposal (Drive / Docs)</label>
              <input id="f-pr-doc" type="url" value="${esc(p.docUrl || "")}" placeholder="https://docs.google.com/..." />
            </div>
          </div>
          <div class="field">
            <label>PR phụ trách (Bấm chọn nhanh thành viên PR / Trưởng ban — chọn được nhiều người)</label>
            <div class="mp-modal-chips" id="f-pr-owner-chips">
              ${prPeople
                .map((m) => {
                  const picked = initOwners.has(m.name);
                  const tone = m.role === "admin" ? "tone-tm-yellow" : "tone-tm-red";
                  return `<button type="button" class="mp-choice-chip ${tone} ${picked ? "is-picked" : ""} js-pr-pick" data-name="${esc(m.name)}">
                    <span class="mp-check-mark">${picked ? "✓" : "+"}</span>
                    <span>${esc(m.name)}</span>
                  </button>`;
                })
                .join("")}
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-pr-hosp">Đón tiếp / Quà cảm ơn / Hậu cần</label>
              <input id="f-pr-hosp" value="${esc(p.hospitality || "")}" placeholder="VD: Hoa + Quà CLB, Đón sảnh B1..." />
            </div>
            <div class="field">
              <label for="f-pr-note">Ghi chú thêm</label>
              <input id="f-pr-note" value="${esc(p.note || "")}" placeholder="Lưu ý trao đổi..." />
            </div>
          </div>
          <div id="form-error" class="form-alert hidden"></div>
        </div>
      `,
      "Lưu đối tác",
      (mForm, mDialog) => {
        mForm.querySelectorAll(".js-pr-pick").forEach((btn) => {
          btn.addEventListener("click", () => {
            const nm = btn.dataset.name;
            if (initOwners.has(nm)) initOwners.delete(nm);
            else initOwners.add(nm);
            btn.classList.toggle("is-picked", initOwners.has(nm));
            btn.querySelector(".mp-check-mark").textContent = initOwners.has(nm) ? "✓" : "+";
          });
        });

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
            docUrl: document.getElementById("f-pr-doc").value.trim(),
            status: document.getElementById("f-pr-status").value,
            prOwner: Array.from(initOwners).join(", "),
            hospitality: document.getElementById("f-pr-hosp").value.trim(),
            note: document.getElementById("f-pr-note").value.trim(),
          };
          if (existing) Object.assign(existing, payload);
          else state.prPartners.unshift({ id: `pr-${Date.now()}`, ...payload });
          if (typeof ctx.syncEventWorkbook === "function") ctx.syncEventWorkbook(true);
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
    const canEditPr = !prReadOnly;
    const prCustomCols = ensurePrCustomCols(state);

    const filtered = state.prPartners.filter((p) => {
      if (prFilter.eventId !== "all" && p.eventId !== prFilter.eventId) return false;
      if (prFilter.role !== "all" && p.role !== prFilter.role) return false;
      return true;
    });

    mountEl.innerHTML = `
      <div class="filter-bar">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="pr-ev-filter" class="select-clean">
            <option value="all" ${prFilter.eventId === "all" ? "selected" : ""}>Tất cả sự kiện (${state.prPartners.length})</option>
            ${state.events.map((e) => `<option value="${esc(e.id)}" ${prFilter.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
          </select>
          <select id="pr-role-filter" class="select-clean">
            <option value="all" ${prFilter.role === "all" ? "selected" : ""}>Mọi vai trò</option>
            ${PR_ROLES.map((r) => `<option value="${esc(r)}" ${prFilter.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" id="pr-export-csv" class="px-icon-btn" title="Tải CSV" aria-label="Tải CSV">${ICONS.download}</button>
          ${canEditPr ? `<button type="button" id="pr-add-custom-col" class="btn btn-subtle btn-sm">+ Thêm cột</button>` : ""}
          ${canEditPr ? `<button type="button" id="pr-add-partner" class="btn btn-red btn-sm">${ICONS.plus}<span>Thêm đối tác</span></button>` : ""}
        </div>
      </div>

      <div class="sheet-card">
        <div class="sheet-scroll">
          <table class="sheet-table sheet-wrap-table">
            <thead>
              <tr>
                <th style="min-width:155px;">Sự kiện</th>
                <th style="min-width:168px;">Họ tên / Đơn vị</th>
                <th style="width:152px;">Vai trò</th>
                <th style="min-width:155px;">Chức danh &amp; Tổ chức</th>
                <th style="min-width:162px;">Liên hệ (Mail / SĐT / FB)</th>
                <th style="min-width:126px;">Thư mời / Deck</th>
                <th style="width:154px;">Trạng thái mời</th>
                <th style="min-width:175px;">PR phụ trách (Giao)</th>
                <th style="min-width:160px;">Đón tiếp / Quà cảm ơn</th>
                <th style="min-width:155px;">Ghi chú</th>
                ${renderCustomColHeaders(esc, prCustomCols, canEditPr)}
                ${canEditPr ? `<th style="width:68px;"></th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((p) => {
                  const ev = state.events.find((e) => e.id === p.eventId);
                  return `
                    <tr>
                      <td><a href="#event/${esc(p.eventId)}/guests" style="font-weight:700;text-decoration:underline;">${esc(ev ? ev.name : p.eventId)}</a></td>
                      <td><textarea class="cell-textarea js-pr-cell" data-id="${esc(p.id)}" data-field="name" rows="1" placeholder="Tên khách mời..." ${prReadOnly ? "disabled" : ""}>${esc(p.name || "")}</textarea></td>
                      <td>
                        <select class="cell-select tone-tm-red js-pr-cell" data-id="${esc(p.id)}" data-field="role" ${prReadOnly ? "disabled" : ""}>
                          ${PR_ROLES.map((r) => `<option value="${esc(r)}" ${p.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
                        </select>
                      </td>
                      <td><textarea class="cell-textarea js-pr-cell" data-id="${esc(p.id)}" data-field="org" rows="1" placeholder="Đơn vị / Chức danh..." ${prReadOnly ? "disabled" : ""}>${esc(p.org || "")}</textarea></td>
                      <td><textarea class="cell-textarea js-pr-cell" data-id="${esc(p.id)}" data-field="contact" rows="1" placeholder="Email / SĐT..." ${prReadOnly ? "disabled" : ""}>${esc(p.contact || "")}</textarea></td>
                      <td>
                        ${renderRowDocAndOutputCell(esc, "pr", p.id, p.docUrl, p.outputUrl, canEditPr)}
                      </td>
                      <td>
                        <select class="cell-select ${statusSelectTone(p.status)} js-pr-st" data-id="${esc(p.id)}" ${prReadOnly ? "disabled" : ""}>
                          ${PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                        </select>
                      </td>
                      <td>
                        <button type="button" class="mp-trigger-btn js-pr-mp" data-id="${esc(p.id)}" ${prReadOnly ? "disabled" : ""}>
                          ${renderAssigneeTriggerChips(esc, state, p.prOwner, prReadOnly)}
                        </button>
                      </td>
                      <td><textarea class="cell-textarea js-pr-cell" data-id="${esc(p.id)}" data-field="hospitality" rows="1" placeholder="Quà / Hoa / Đón tiếp..." ${prReadOnly ? "disabled" : ""}>${esc(p.hospitality || "")}</textarea></td>
                      <td><textarea class="cell-textarea js-pr-cell" data-id="${esc(p.id)}" data-field="note" rows="1" placeholder="—" ${prReadOnly ? "disabled" : ""}>${esc(p.note || "")}</textarea></td>
                      ${renderCustomColCells(esc, state, prCustomCols, p, p.id, canEditPr)}
                      ${
                        canEditPr
                          ? `<td class="row-del-cell">
                              <div style="display:flex;gap:4px;justify-content:flex-end;">
                                <button type="button" class="row-del-btn js-pr-edit" data-id="${esc(p.id)}" title="Mở form chi tiết">${ICONS.edit}</button>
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

    bindAutoGrowTextareas(mountEl);
    bindCustomColControls(mountEl, ctx, prCustomCols, (k) => state.prPartners.find((p) => p.id === k));

    const addCustomBtn = document.getElementById("pr-add-custom-col");
    if (addCustomBtn) {
      addCustomBtn.addEventListener("click", () => {
        openAddCustomColumnModal(ctx, "Đối ngoại · BGK · Khách mời PR", prCustomCols, () =>
          renderPrPartnersPanel(ctx, mountEl)
        );
      });
    }

    document.getElementById("pr-ev-filter").addEventListener("change", (e) => { prFilter.eventId = e.target.value; renderPrPartnersPanel(ctx, mountEl); });
    document.getElementById("pr-role-filter").addEventListener("change", (e) => { prFilter.role = e.target.value; renderPrPartnersPanel(ctx, mountEl); });
    const addBtn = document.getElementById("pr-add-partner");
    if (addBtn) addBtn.addEventListener("click", () => openPrPartnerModal(ctx, null, prFilter.eventId !== "all" ? prFilter.eventId : null));

    mountEl.querySelectorAll(".js-pr-cell").forEach((el) => {
      el.addEventListener("change", () => {
        const item = state.prPartners.find((p) => p.id === el.dataset.id);
        if (!item) return;
        item[el.dataset.field] = el.value;
        if (typeof ctx.syncEventWorkbook === "function") ctx.syncEventWorkbook(false);
        saveState(`Đã cập nhật thông tin "${item.name || "đối tác"}"`);
      });
    });

    mountEl.querySelectorAll(".js-wb-doc-link").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = state.prPartners.find((p) => p.id === btn.dataset.ref);
        if (!item) return;
        const evObj = state.events.find((ev) => ev.id === item.eventId) || state.events[0];
        const wbObj = (evObj && state.eventWorkbooks && state.eventWorkbooks[evObj.id]) || { docs: [] };
        openInlineDocLinkPopover(btn, evObj || { name: "PR" }, wbObj, state, esc, item.docUrl || "", (nextUrl) => {
          item.docUrl = nextUrl;
          if (typeof ctx.syncEventWorkbook === "function") ctx.syncEventWorkbook(false);
          saveState(nextUrl ? "Đã đính kèm link thư mời / deck!" : "Đã gỡ link thư mời");
          renderPrPartnersPanel(ctx, mountEl);
        });
      });
    });

    mountEl.querySelectorAll(".js-pr-st").forEach((sel) => {
      sel.addEventListener("change", () => {
        const item = state.prPartners.find((p) => p.id === sel.dataset.id);
        if (item) {
          item.status = sel.value;
          applyLiveSelectTone(sel, false);
          if (typeof ctx.syncEventWorkbook === "function") ctx.syncEventWorkbook(false);
          saveState(`Đã lưu trạng thái "${item.name}"`);
        }
      });
    });
    mountEl.querySelectorAll(".js-pr-mp").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = state.prPartners.find((p) => p.id === btn.dataset.id);
        if (!item) return;
        openInlineMemberPopover(btn, state, esc, "PR", item.prOwner, (nextVal) => {
          item.prOwner = nextVal;
          btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
          if (typeof ctx.syncEventWorkbook === "function") ctx.syncEventWorkbook(true);
          saveState(`Đã cập nhật PR phụ trách "${item.name}"`);
        });
      });
    });
    mountEl.querySelectorAll(".js-pr-edit").forEach((btn) => btn.addEventListener("click", () => openPrPartnerModal(ctx, btn.dataset.id)));
    mountEl.querySelectorAll(".js-pr-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.prPartners.find((p) => p.id === btn.dataset.id);
        pushUndo(`Đã xóa "${target ? target.name : "đối tác"}"`);
        state.prPartners = state.prPartners.filter((p) => p.id !== btn.dataset.id);
        if (typeof ctx.syncEventWorkbook === "function") ctx.syncEventWorkbook(false);
        saveState();
        renderApp();
      });
    });
    document.getElementById("pr-export-csv").addEventListener("click", () => {
      downloadCsv("gdg-hust-pr-partners.csv", [
        [
          "Sự kiện",
          "Họ tên",
          "Vai trò",
          "Tổ chức",
          "Liên hệ",
          "Thư mời / Deck",
          "Trạng thái",
          "PR phụ trách",
          "Đón tiếp / Quà cảm ơn",
          "Ghi chú",
          ...prCustomCols.map((c) => c.label),
        ],
        ...filtered.map((p) => {
          const ev = state.events.find((e) => e.id === p.eventId);
          return [
            ev ? ev.name : p.eventId,
            p.name,
            p.role,
            p.org,
            p.contact,
            p.docUrl || "",
            p.status,
            p.prOwner,
            p.hospitality || "",
            p.note,
            ...prCustomCols.map((c) => {
              const v = p.custom && p.custom[c.id];
              return c.type === "checkbox" ? (v ? "TRUE" : "FALSE") : v != null ? v : "";
            }),
          ];
        }),
      ]);
      showToast("Đã xuất file CSV đối tác PR");
    });
  }

  // ---------- 4. PR MEETING MINUTES (With Member Chip Pickers & Calendar Date!) ----------
  function openMeetingModal(ctx, meetingId) {
    const { state, me, esc, saveState, pushUndo, openModal, renderApp } = ctx;
    const existing = meetingId ? state.meetings.find((m) => m.id === meetingId) : null;
    const mt = existing || {
      date: new Date().toISOString().slice(0, 10),
      title: "",
      scope: "Ban Operation",
      recorder: me.name,
      attendees: "Cả Ban Operation Gen 6",
      summary: "",
      decisions: "",
      postReport: "",
      lockedForMembers: false,
      actionItems: [],
    };
    const actionText = (mt.actionItems || []).map((a) => a.text).join("\n");
    const prRecorders = state.people.filter((p) => p.team === "PR" || p.role === "admin");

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
              <label for="f-mt-date">Ngày họp (Chọn lịch)</label>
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
              <label for="f-mt-recorder">Thư ký PR (Chọn tên)</label>
              <select id="f-mt-recorder">
                ${prRecorders.map((p) => `<option value="${esc(p.name)}" ${mt.recorder === p.name ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
              </select>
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
        bindAutoGrowTextareas(mForm);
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
            recorder: document.getElementById("f-mt-recorder").value,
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
                  <div class="meeting-note-box" style="white-space:pre-wrap;word-break:break-word;"><strong style="display:block;margin-bottom:4px;font-size:12px;color:var(--ink-secondary);">Tóm tắt</strong>${esc(mt.summary)}</div>
                  <div class="meeting-note-box" style="white-space:pre-wrap;word-break:break-word;"><strong style="display:block;margin-bottom:4px;font-size:12px;color:var(--ink-secondary);">Quyết định chốt</strong>${esc(mt.decisions)}</div>
                </div>

                ${
                  mt.actionItems && mt.actionItems.length > 0
                    ? `<div style="display:grid;gap:6px;">
                        ${mt.actionItems
                          .map(
                            (ai) => `
                            <div class="action-row">
                              <span style="word-break:break-word;">${esc(ai.text)}${ai.due ? ` <span style="color:var(--ink-muted);">· ${esc(formatDateVN(ai.due))}</span>` : ""}</span>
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

  // ---------- 5. CENTRAL CLUB GOOGLE DRIVE / DOCS / SHEETS VAULT (#events/docs & #docs) ----------
  const vaultFilter = { query: "", kind: "cover", eventId: "all", addDrawerOpen: false };

  function renderClubDocumentVault(ctx, mountEl) {
    const { state, me, esc, normText, saveState, pushUndo, renderApp } = ctx;
    if (!state.adminLinks) state.adminLinks = {};
    if (!Array.isArray(state.adminLinks.sharedVault)) state.adminLinks.sharedVault = [];

    const sortedEvents = (state.events || [])
      .slice()
      .sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999")))
      .filter((ev) => me.role === "admin" || (!ev.lockedForMembers && me.canViewEvents !== false));

    // Build unified catalog of ALL visible files across Shared Vault + Events, strictly separated by Type!
    function collectAllEntries() {
      const entries = [];
      const seenUrlPerEvent = new Set();

      // 1. Club-wide & Historical Shared Vault
      state.adminLinks.sharedVault.forEach((item, origIdx) => {
        if (me.role !== "admin" && item.visibility === "admin") return;
        const meta = detectDocMeta(item.url);
        entries.push({
          sourceType: "shared",
          evObj: null,
          origIdx,
          title: item.title || "Tài liệu CLB",
          url: item.url || "",
          category: item.category || "Kho CLB",
          team: item.team || "Chung",
          visibility: item.visibility || "all",
          note: item.note || "",
          meta,
          canToggleVis: true,
          canAssign: true,
          canDelete: me.role === "admin",
        });
        if (item.url) seenUrlPerEvent.add(`club::${item.url}`);
      });

      // 2. Per-Event Drive Folders & Docs/Sheets
      sortedEvents.forEach((ev) => {
        const wb = (state.eventWorkbooks && state.eventWorkbooks[ev.id]) || { docs: [] };
        const rawDocs = Array.isArray(wb.docs) ? wb.docs : [];
        const hasFolderInDocs = rawDocs.some((d) => d && d.url && d.url === ev.driveFolderUrl);

        if (ev.driveFolderUrl && !hasFolderInDocs) {
          entries.push({
            sourceType: "ev_folder",
            evObj: ev,
            origIdx: -1,
            title: `Folder Drive — ${ev.name}`,
            url: ev.driveFolderUrl,
            category: "Folder sự kiện",
            team: "Chung",
            visibility: "all",
            note: ev.note || "",
            meta: detectDocMeta(ev.driveFolderUrl),
            canToggleVis: false,
            canAssign: false,
            canDelete: false,
          });
        }

        rawDocs.forEach((d, origIdx) => {
          if (me.role !== "admin" && d.visibility === "admin") return;
          entries.push({
            sourceType: "ev_doc",
            evObj: ev,
            origIdx,
            title: d.title || `${ev.name} — Tài liệu`,
            url: d.url || "",
            category: d.category || DOC_CATEGORIES[0],
            team: d.team || "Chung",
            visibility: d.visibility || "all",
            note: d.note || "",
            meta: detectDocMeta(d.url),
            canToggleVis: true,
            canAssign: true,
            canDelete: me.role === "admin" || (!ev.lockedForMembers && me.canEditSheets !== false),
          });
        });
      });

      return entries;
    }

    const allCatalog = collectAllEntries();

    mountEl.innerHTML = `
      <!-- Sleek Minimal Filter & Add Utility Strip Above the Giant "GDG-HUST folder" Binder -->
      <div class="filter-bar fpk-top-control-bar">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
          <select id="vault-ev-select" class="select-clean" aria-label="Lọc theo sự kiện">
            <option value="all" ${vaultFilter.eventId === "all" ? "selected" : ""}>Mọi sự kiện &amp; Kho CLB (${allCatalog.length})</option>
            <option value="__club__" ${vaultFilter.eventId === "__club__" ? "selected" : ""}>Chỉ Kho Gốc CLB</option>
            ${sortedEvents
              .map((ev) => `<option value="${esc(ev.id)}" ${vaultFilter.eventId === ev.id ? "selected" : ""}>${esc(ev.name)}</option>`)
              .join("")}
          </select>

          <div class="search-field">
            <span class="search-field-icon">${ICONS.search}</span>
            <input id="vault-doc-search" type="search" value="${esc(vaultFilter.query)}" placeholder="Tìm Secret Santa, MC, Đề án..." />
          </div>
        </div>

        ${
          me.role === "admin"
            ? `<button type="button" id="vault-toggle-add" class="btn ${vaultFilter.addDrawerOpen ? "btn-subtle" : "btn-yellow"} btn-sm">
                 ${ICONS.plus}<span>${vaultFilter.addDrawerOpen ? "Đóng khung thêm" : "Thêm File / Folder"}</span>
               </button>`
            : ""
        }
      </div>

      <!-- Collapsible Quick-Add Drawer -->
      ${
        me.role === "admin"
          ? `<div id="vault-add-drawer" class="fpk-add-drawer ${vaultFilter.addDrawerOpen ? "" : "hidden"}">
               <input id="vault-sh-title" type="text" class="sheet-inp" placeholder="Tên file / folder (VD: Kịch bản MC Giáng sinh / Folder Hậu cần)..." />
               <input id="vault-sh-url" type="url" class="sheet-inp" placeholder="Dán link Drive Folder, Google Sheet, Google Docs, Slides, Form..." />
               <select id="vault-sh-target" class="sheet-sel" title="Lưu vào Kho CLB hay Sự kiện cụ thể">
                 <option value="__club__">Lưu vào Kho Gốc CLB</option>
                 ${sortedEvents.map((ev) => `<option value="${esc(ev.id)}">Sự kiện: ${esc(ev.name)}</option>`).join("")}
               </select>
               <select id="vault-sh-vis" class="sheet-sel">
                 <option value="all">🌐 Cả ban xem</option>
                 <option value="admin">🔒 Chỉ Admin</option>
               </select>
               <button type="button" id="vault-sh-add" class="btn btn-primary btn-sm" style="white-space:nowrap;">+ Lưu ngay ↵</button>
             </div>`
          : ""
      }

      <!-- ONE GIANT "GDG-HUST folder" MASTER BINDER + 4 PROTRUDING SIDE TAGS! -->
      <div id="vault-shelves-mount" class="fpk-library-canvas"></div>
    `;

    function renderShelves() {
      const q = normText(vaultFilter.query.trim());
      const shelvesEl = document.getElementById("vault-shelves-mount");
      if (!shelvesEl) return;

      const filtered = allCatalog.filter((entry) => {
        if (vaultFilter.eventId === "__club__" && entry.evObj !== null) return false;
        if (vaultFilter.eventId !== "all" && vaultFilter.eventId !== "__club__") {
          if (!entry.evObj || entry.evObj.id !== vaultFilter.eventId) return false;
        }
        if (q) {
          const hay = [
            entry.title,
            entry.category,
            entry.team,
            entry.note,
            entry.evObj ? entry.evObj.name : "Kho Chung CLB",
          ]
            .map(normText)
            .join(" ");
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const folders = filtered.filter((e) => classifyDocBucket(e.meta.kind) === "folder");
      const sheets = filtered.filter((e) => classifyDocBucket(e.meta.kind) === "gsheet");
      const docs = filtered.filter((e) => classifyDocBucket(e.meta.kind) === "gdoc");
      const slides = filtered.filter((e) => classifyDocBucket(e.meta.kind) === "slides_other");

      let effectiveTab = vaultFilter.kind || "cover";
      if (q && effectiveTab === "cover") {
        if (folders.length > 0) effectiveTab = "folder";
        else if (sheets.length > 0) effectiveTab = "gsheet";
        else if (docs.length > 0) effectiveTab = "gdoc";
        else if (slides.length > 0) effectiveTab = "slides_other";
      }

      const selectedEvObj =
        vaultFilter.eventId !== "all" && vaultFilter.eventId !== "__club__"
          ? sortedEvents.find((e) => e.id === vaultFilter.eventId)
          : null;

      shelvesEl.innerHTML = renderMasterGdgFolderBook(esc, {
        activeTab: effectiveTab,
        folders,
        sheets,
        docs,
        slides,
        isAdmin: me.role === "admin",
        canDelete: me.role === "admin",
        coverSubline: selectedEvObj
          ? `Sự kiện: ${selectedEvObj.name} · Sổ Lưu Trữ Drive, Sheets, Docs & Slides`
          : vaultFilter.eventId === "__club__"
          ? "Kho Gốc CLB · Sổ Lưu Trữ Drive, Sheets, Docs & Slides"
          : "Ban Operation · Sổ Lưu Trữ Drive, Sheets, Docs & Slides",
      });

      shelvesEl.querySelectorAll(".js-mbk-tab").forEach((tabBtn) => {
        tabBtn.addEventListener("click", () => {
          vaultFilter.kind = tabBtn.dataset.tab || "cover";
          renderShelves();
        });
      });

      // Bind Visibility Toggle, "+ Giao việc", and Delete across all 4 shelves!
      shelvesEl.querySelectorAll(".js-pocket-vis").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (me.role !== "admin") return;
          const src = btn.dataset.src;
          const idx = Number(btn.dataset.idx);
          if (src === "shared" && state.adminLinks.sharedVault[idx]) {
            const target = state.adminLinks.sharedVault[idx];
            target.visibility = target.visibility === "admin" ? "all" : "admin";
            saveState(target.visibility === "admin" ? "Đã khóa (Chỉ Admin xem)" : "Đã mở cho Cả ban xem");
            renderApp();
          } else if (src === "ev_doc") {
            const wb = state.eventWorkbooks && state.eventWorkbooks[btn.dataset.evId];
            if (wb && wb.docs && wb.docs[idx]) {
              wb.docs[idx].visibility = wb.docs[idx].visibility === "admin" ? "all" : "admin";
              saveState(wb.docs[idx].visibility === "admin" ? "Đã khóa (Chỉ Admin xem)" : "Đã mở cho Cả ban xem");
              renderApp();
            }
          }
        });
      });

      shelvesEl.querySelectorAll(".js-pocket-assign").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          const src = btn.dataset.src;
          const idx = Number(btn.dataset.idx);
          if (src === "shared") {
            const item = state.adminLinks.sharedVault[idx];
            if (item && ctx.openTaskModalFromDoc) ctx.openTaskModalFromDoc(null, item);
          } else if (src === "ev_doc") {
            const evObj = state.events.find((ev) => ev.id === btn.dataset.evId);
            const wb = evObj && state.eventWorkbooks && state.eventWorkbooks[evObj.id];
            const docItem = wb && wb.docs && wb.docs[idx];
            if (evObj && docItem && ctx.openTaskModalFromDoc) ctx.openTaskModalFromDoc(evObj, docItem);
          }
        });
      });

      shelvesEl.querySelectorAll(".js-pocket-del").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          const src = btn.dataset.src;
          const idx = Number(btn.dataset.idx);
          if (src === "shared" && state.adminLinks.sharedVault[idx]) {
            const removed = state.adminLinks.sharedVault[idx];
            pushUndo(`Đã xóa "${removed.title}"`);
            state.adminLinks.sharedVault.splice(idx, 1);
            saveState("Đã xóa khỏi Kho CLB");
            renderApp();
          } else if (src === "ev_doc") {
            const wb = state.eventWorkbooks && state.eventWorkbooks[btn.dataset.evId];
            if (wb && wb.docs && wb.docs[idx]) {
              pushUndo(`Đã xóa "${wb.docs[idx].title}"`);
              wb.docs.splice(idx, 1);
              saveState("Đã xóa tài liệu sự kiện");
              renderApp();
            }
          }
        });
      });
    }

    const toggleAddBtn = document.getElementById("vault-toggle-add");
    if (toggleAddBtn) {
      toggleAddBtn.addEventListener("click", () => {
        vaultFilter.addDrawerOpen = !vaultFilter.addDrawerOpen;
        renderClubDocumentVault(ctx, mountEl);
        const tInp = document.getElementById("vault-sh-title");
        if (vaultFilter.addDrawerOpen && tInp) tInp.focus();
      });
    }

    const addShBtn = document.getElementById("vault-sh-add");
    const submitAddVaultItem = () => {
      const tInp = document.getElementById("vault-sh-title");
      const uInp = document.getElementById("vault-sh-url");
      const targetSel = document.getElementById("vault-sh-target");
      const vSel = document.getElementById("vault-sh-vis");
      const title = tInp ? tInp.value.trim() : "";
      const url = uInp ? uInp.value.trim() : "";
      if (!title && !url) {
        if (tInp) tInp.focus();
        return;
      }
      const meta = detectDocMeta(url);
      const targetVal = targetSel ? targetSel.value : "__club__";
      const visVal = vSel ? vSel.value : "all";

      pushUndo("Đã lưu tài liệu mới vào Kho Drive");
      if (targetVal === "__club__") {
        state.adminLinks.sharedVault.unshift({
          id: `shdoc-${Date.now()}`,
          title: title || `${meta.short} CLB`,
          category: "Kho CLB",
          visibility: visVal,
          url,
          note: "",
        });
      } else {
        if (!state.eventWorkbooks[targetVal]) {
          const evObj = state.events.find((e) => e.id === targetVal);
          state.eventWorkbooks[targetVal] = window.GDG_DATA.createDefaultEventWorkbook(evObj || { id: targetVal });
        }
        if (!Array.isArray(state.eventWorkbooks[targetVal].docs)) {
          state.eventWorkbooks[targetVal].docs = [];
        }
        state.eventWorkbooks[targetVal].docs.unshift({
          id: `doc-${Date.now()}`,
          title: title || `${meta.short} sự kiện`,
          category: DOC_CATEGORIES[0],
          team: "Chung",
          visibility: visVal,
          url,
          note: "",
        });
      }
      vaultFilter.addDrawerOpen = false;
      saveState("Đã lưu tài liệu vào đúng ngăn phân loại!");
      renderApp();
    };

    if (addShBtn) addShBtn.addEventListener("click", submitAddVaultItem);
    ["vault-sh-title", "vault-sh-url"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            submitAddVaultItem();
          }
        });
      }
    });

    const evFilterSel = document.getElementById("vault-ev-select");
    if (evFilterSel) {
      evFilterSel.addEventListener("change", () => {
        vaultFilter.eventId = evFilterSel.value;
        renderShelves();
      });
    }

    const searchInp = document.getElementById("vault-doc-search");
    if (searchInp) {
      searchInp.addEventListener("input", () => {
        vaultFilter.query = searchInp.value;
        renderShelves();
      });
    }

    mountEl.querySelectorAll(".js-vault-kind").forEach((btn) => {
      btn.addEventListener("click", () => {
        vaultFilter.kind = btn.dataset.kind;
        mountEl.querySelectorAll(".js-vault-kind").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderShelves();
      });
    });

    renderShelves();
  }


  window.GDG_SHEETS = Object.assign(window.GDG_SHEETS || {}, {
    renderHrKeepTrackPanel,
    openPrPartnerModal,
    renderPrPartnersPanel,
    openMeetingModal,
    renderMeetingsPanel,
    renderClubDocumentVault,
  });
})();
