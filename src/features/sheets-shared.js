// ============================================================================
// GDG-HUST · Operation — Shared Spreadsheet & Custom Columns Engine
// ============================================================================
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

  // ---------- Distinct Status & Department Tone Helpers ----------
  function statusSelectTone(status) {
    switch (status) {
      case "Hoàn thành":
      case "Đã kiểm soát":
      case "Đã xác nhận":
      case "Đã duyệt":
      case "Đã quyết toán":
      case "Thấp":
        return "tone-st-done";
      case "Đang làm":
      case "Đang chuẩn bị":
      case "Theo kế hoạch":
      case "Đã gửi thư mời":
      case "Đã tạm ứng":
      case "Đang liên hệ":
        return "tone-st-doing";
      case "Bị chặn":
      case "Đang xảy ra":
      case "Từ chối":
      case "Hủy":
      case "Cao":
        return "tone-st-blocked";
      case "Chờ chốt ngày":
      case "Dự kiến":
      case "Chờ duyệt":
      case "Đang theo dõi":
      case "Đang trao đổi":
      case "Tạm dừng":
      case "Trung bình":
        return "tone-st-wait";
      default:
        return "tone-st-todo";
    }
  }

  function teamSelectTone(team) {
    if (team === "Event") return "tone-tm-blue";
    if (team === "HR") return "tone-tm-green";
    if (team === "PR") return "tone-tm-red";
    if (team === "Inno") return "tone-tm-yellow";
    return "tone-tm-yellow";
  }

  function applyLiveSelectTone(sel, isTeam) {
    const allTones = [
      "tone-st-done",
      "tone-st-doing",
      "tone-st-blocked",
      "tone-st-wait",
      "tone-st-todo",
      "tone-tm-blue",
      "tone-tm-green",
      "tone-tm-red",
      "tone-tm-yellow",
    ];
    allTones.forEach((c) => sel.classList.remove(c));
    sel.classList.add(isTeam ? teamSelectTone(sel.value) : statusSelectTone(sel.value));
  }

  // ---------- Auto-Growing Multi-Line Textarea Helper & Date/Time Picker Opener ----------
  function bindAutoGrowTextareas(rootEl) {
    if (!rootEl) return;
    const adjust = (ta) => {
      ta.style.height = "auto";
      ta.style.height = Math.max(30, ta.scrollHeight) + "px";
    };
    rootEl.querySelectorAll("textarea.cell-textarea").forEach((ta) => {
      adjust(ta);
      ta.addEventListener("input", () => adjust(ta));
    });
    rootEl.querySelectorAll('input[type="date"], input[type="time"]').forEach((inp) => {
      inp.addEventListener("click", () => {
        if (!inp.disabled && inp.showPicker) {
          try {
            inp.showPicker();
          } catch (_e) {}
        }
      });
    });
  }

  function parseTimeSlotRange(raw) {
    const str = String(raw || "").trim();
    const m = str.match(/(\d{1,2}:\d{2})\s*[-–—~]\s*(\d{1,2}:\d{2})/);
    if (m) {
      const pad = (t) => (t.length === 4 ? "0" + t : t);
      return { start: pad(m[1]), end: pad(m[2]) };
    }
    const single = str.match(/(\d{1,2}:\d{2})/);
    if (single) {
      const s = single[1].length === 4 ? "0" + single[1] : single[1];
      return { start: s, end: "" };
    }
    return { start: "", end: "" };
  }

  function shortPersonName(fullName) {
    const w = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    return w.length <= 2 ? w.join(" ") : w.slice(-2).join(" ");
  }

  // ---------- Reusable Department-Filtered Multi-Member Picker Popover ----------
  let activeMemberPopover = null;
  function closeMemberPopover() {
    if (activeMemberPopover) {
      activeMemberPopover.remove();
      activeMemberPopover = null;
    }
  }
  document.addEventListener("click", (e) => {
    if (
      activeMemberPopover &&
      !activeMemberPopover.contains(e.target) &&
      !e.target.closest(".js-mp-trigger")
    ) {
      closeMemberPopover();
    }
  });

  function renderAssigneeTriggerChips(esc, state, rawOwnerStr, disabled, customPlaceholder) {
    const names = String(rawOwnerStr || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (names.length === 0) {
      return `<span class="mp-placeholder">${disabled ? "—" : esc(customPlaceholder || "+ Chọn thành viên")}</span>`;
    }

    return names
      .map((nm) => {
        if (nm === "Quỹ CLB") {
          return `<span class="mp-person-pill tone-tm-green">Quỹ CLB</span>`;
        }
        const matched = state.people.find(
          (p) => p.name === nm || shortPersonName(p.name) === nm
        );
        const cls = !matched
          ? "tone-tm-yellow"
          : matched.role === "admin" || matched.team === "Inno"
          ? "tone-tm-yellow"
          : teamSelectTone(matched.team);
        return `<span class="mp-person-pill ${cls}">${esc(shortPersonName(nm))}</span>`;
      })
      .join("");
  }

  function openInlineMemberPopover(anchorBtn, state, esc, defaultDept, currentStr, onChangeNames, popOpts) {
    closeMemberPopover();
    const opts = popOpts || {};
    const quickPresets = Array.isArray(opts.quickPresets) ? opts.quickPresets : [];
    const validDepts = ["Event", "HR", "PR", "Inno", "all"];
    let activeDept = validDepts.includes(defaultDept) ? defaultDept : "Event";

    const selectedSet = new Set(
      String(currentStr || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    );

    // Normalize short names to full names if matched
    state.people.forEach((p) => {
      if (selectedSet.has(shortPersonName(p.name))) {
        selectedSet.delete(shortPersonName(p.name));
        selectedSet.add(p.name);
      }
    });

    const pop = document.createElement("div");
    pop.className = "mp-floating-popover";
    document.body.appendChild(pop);
    activeMemberPopover = pop;

    function positionPopover() {
      const rect = anchorBtn.getBoundingClientRect();
      const top = rect.bottom + window.scrollY + 6;
      const left = Math.min(
        window.scrollX + window.innerWidth - 332,
        Math.max(12, rect.left + window.scrollX)
      );
      pop.style.top = `${top}px`;
      pop.style.left = `${left}px`;
    }

    function getDeptPeople(dept) {
      const basePool = state.people.filter(
        (p) => p.active && !p.isTester && !p.isClubAccount && p.id !== "CLB-01"
      );
      if (dept === "all") return basePool;
      if (dept === "Inno") {
        return basePool.filter((p) => p.team === "Inno" || p.id === "NS-01" || p.id === "NS-02");
      }
      return basePool.filter((p) => p.team === dept);
    }

    function draw() {
      const list = getDeptPeople(activeDept);
      const innoCnt = getDeptPeople("Inno").length;
      const deptTabs = [
        { id: "Event", label: `Event (${getDeptPeople("Event").length})`, dot: "dot-blue" },
        { id: "HR", label: `HR (${getDeptPeople("HR").length})`, dot: "dot-green" },
        { id: "PR", label: `PR (${getDeptPeople("PR").length})`, dot: "dot-red" },
        { id: "Inno", label: `Inno (${innoCnt})`, dot: "dot-yellow" },
        { id: "all", label: "Tất cả", dot: "" },
      ];

      pop.innerHTML = `
        <div class="mp-pop-head">
          <span>${esc(opts.headTitle || "CHỌN THÀNH VIÊN (CHỌN ĐƯỢC NHIỀU NGƯỜI)")}</span>
          <button type="button" class="mp-close-x" aria-label="Đóng">✕</button>
        </div>
        ${
          quickPresets.length > 0
            ? `<div style="padding:8px 10px 4px;display:flex;flex-wrap:wrap;gap:6px;border-bottom:1px dashed rgba(30,41,59,0.16);">
                 ${quickPresets
                   .map((pr) => {
                     const picked = selectedSet.has(pr);
                     return `<button type="button" class="mp-choice-chip tone-tm-green ${picked ? "is-picked" : ""}" data-name="${esc(pr)}">
                       <span class="mp-check-mark">${picked ? "✓" : "+"}</span>
                       <span>${esc(pr)}</span>
                     </button>`;
                   })
                   .join("")}
               </div>`
            : ""
        }
        <div class="mp-dept-tabs">
          ${deptTabs
            .map(
              (t) => `
              <button type="button" class="mp-dept-tab ${activeDept === t.id ? "is-active" : ""}" data-dept="${t.id}">
                ${t.dot ? `<span class="nav-dot ${t.dot}"></span>` : ""}
                <span>${esc(t.label)}</span>
              </button>`
            )
            .join("")}
        </div>
        <div class="mp-people-grid">
          ${list
            .map((p) => {
              const checked = selectedSet.has(p.name);
              const tone = p.role === "admin" || p.team === "Inno" ? "tone-tm-yellow" : teamSelectTone(p.team);
              return `
                <button type="button" class="mp-choice-chip ${tone} ${checked ? "is-picked" : ""}" data-name="${esc(p.name)}">
                  <span class="mp-check-mark">${checked ? "✓" : "+"}</span>
                  <span>${esc(p.name)}</span>
                </button>
              `;
            })
            .join("")}
        </div>
        <div class="mp-pop-foot">
          <button type="button" class="text-link-btn js-mp-pick-dept">+ Chọn cả mảng này</button>
          <button type="button" class="text-link-btn js-mp-clear">Xóa chọn</button>
        </div>
      `;

      pop.querySelector(".mp-close-x").addEventListener("click", closeMemberPopover);
      pop.querySelectorAll(".mp-dept-tab").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          activeDept = btn.dataset.dept;
          draw();
        });
      });

      pop.querySelectorAll(".mp-choice-chip").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const nm = btn.dataset.name;
          if (selectedSet.has(nm)) selectedSet.delete(nm);
          else selectedSet.add(nm);
          onChangeNames(Array.from(selectedSet).join(", "));
          draw();
        });
      });

      pop.querySelector(".js-mp-pick-dept").addEventListener("click", (e) => {
        e.stopPropagation();
        list.forEach((p) => selectedSet.add(p.name));
        onChangeNames(Array.from(selectedSet).join(", "));
        draw();
      });

      pop.querySelector(".js-mp-clear").addEventListener("click", (e) => {
        e.stopPropagation();
        selectedSet.clear();
        onChangeNames("");
        draw();
      });
    }

    draw();
    positionPopover();
  }

  // ---------- Universal Custom Columns Engine (`+ Thêm cột` cho mọi bảng Sheet!) ----------
  function ensureWorkbookCustomCols(wb) {
    if (!wb.customCols || typeof wb.customCols !== "object") {
      wb.customCols = {};
    }
    ["docs", "timeline", "budget", "risks", "checklist"].forEach((k) => {
      if (!Array.isArray(wb.customCols[k])) wb.customCols[k] = [];
    });
    return wb.customCols;
  }

  function ensurePrCustomCols(state) {
    if (!state.adminLinks || typeof state.adminLinks !== "object") {
      state.adminLinks = {};
    }
    if (!Array.isArray(state.adminLinks.prCustomCols)) {
      state.adminLinks.prCustomCols = [];
    }
    return state.adminLinks.prCustomCols;
  }

  function extractFirstHttpUrl(str) {
    const m = String(str || "").match(/https?:\/\/[^\s"'<>]+/i);
    return m ? m[0] : "";
  }

  function renderCustomColHeaders(esc, customCols, canEdit) {
    if (!Array.isArray(customCols) || customCols.length === 0) return "";
    return customCols
      .map((col) => {
        const minW = col.type === "checkbox" ? "92px" : col.type === "number" ? "118px" : "162px";
        return `
          <th class="cc-custom-th" style="min-width:${minW};">
            <div class="cc-th-inner">
              <span>${esc(col.label)}</span>
              ${
                canEdit
                  ? `<button type="button" class="cc-del-col-btn js-del-custom-col" data-col-id="${esc(col.id)}" title="Xóa cột '${esc(col.label)}' (bấm Ctrl+Z nếu xóa nhầm)">×</button>`
                  : ""
              }
            </div>
          </th>
        `;
      })
      .join("");
  }

  function renderCustomColCells(esc, state, customCols, rowObj, rowKey, canEdit) {
    if (!Array.isArray(customCols) || customCols.length === 0) return "";
    const bag = (rowObj && rowObj.custom) || {};
    return customCols
      .map((col) => {
        const val = bag[col.id] != null ? bag[col.id] : "";
        if (col.type === "checkbox") {
          return `<td class="tick-cell"><input type="checkbox" class="tick-box js-cc-check" data-row-key="${esc(String(rowKey))}" data-col-id="${esc(col.id)}" ${val ? "checked" : ""} ${canEdit ? "" : "disabled"} /></td>`;
        }
        if (col.type === "number") {
          return `<td><input type="number" class="cell-input js-cc-cell" data-row-key="${esc(String(rowKey))}" data-col-id="${esc(col.id)}" value="${esc(val)}" placeholder="0" ${canEdit ? "" : "disabled"} /></td>`;
        }
        if (col.type === "date") {
          return `<td><input type="date" class="cell-input date-pick-inp js-cc-cell" data-row-key="${esc(String(rowKey))}" data-col-id="${esc(col.id)}" value="${esc(val)}" ${canEdit ? "" : "disabled"} /></td>`;
        }
        if (col.type === "person") {
          return `
            <td>
              <button type="button" class="mp-trigger-btn js-cc-person" data-row-key="${esc(String(rowKey))}" data-col-id="${esc(col.id)}" ${canEdit ? "" : "disabled"}>
                ${renderAssigneeTriggerChips(esc, state, String(val || ""), !canEdit, "+ Chọn người")}
              </button>
            </td>
          `;
        }
        if (col.type === "url") {
          const linkUrl = extractFirstHttpUrl(val) || (String(val).startsWith("http") ? String(val) : "");
          return `
            <td>
              <input type="url" class="cell-input js-cc-cell" data-row-key="${esc(String(rowKey))}" data-col-id="${esc(col.id)}" value="${esc(val)}" placeholder="Dán link..." ${canEdit ? "" : "disabled"} />
              ${linkUrl ? `<div style="margin-top:3px;"><a href="${esc(linkUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-link">Mở link ↗</a></div>` : ""}
            </td>
          `;
        }
        const autoUrl = extractFirstHttpUrl(val);
        return `
          <td>
            <textarea class="cell-textarea js-cc-cell" data-row-key="${esc(String(rowKey))}" data-col-id="${esc(col.id)}" rows="1" placeholder="—" ${canEdit ? "" : "disabled"}>${esc(val)}</textarea>
            ${autoUrl ? `<div style="margin-top:3px;"><a href="${esc(autoUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-link">Mở link ↗</a></div>` : ""}
          </td>
        `;
      })
      .join("");
  }

  function openAddCustomColumnModal(ctx, sheetTitle, customCols, onAdded) {
    const { esc, openModal, pushUndo, saveState, renderApp } = ctx;
    openModal(
      `+ Thêm cột mới · ${sheetTitle}`,
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-cc-label">Tên cột mới *</label>
            <input id="f-cc-label" required placeholder="VD: Link Shopee / STK nhận hoàn ứng / SĐT nhà in / Quà kèm..." />
          </div>
          <div class="field">
            <label for="f-cc-type">Kiểu ô dữ liệu</label>
            <select id="f-cc-type">
              <option value="text" selected>Chữ &amp; Ghi chú (Tự xuống dòng, tự nhận diện link)</option>
              <option value="person">Chọn thành viên CLB (Chọn 1 hoặc nhiều người)</option>
              <option value="url">Đường link (URL + nút Mở ↗)</option>
              <option value="number">Con số / Tiền (VNĐ, Số lượng)</option>
              <option value="date">Ngày tháng (Chọn lịch)</option>
              <option value="checkbox">Ô tích chọn ✓ (Đã xong / Chưa)</option>
            </select>
          </div>
          <div id="f-cc-err" class="form-alert hidden"></div>
        </div>
      `,
      "Thêm cột vào bảng",
      (mForm, mDialog) => {
        const inp = document.getElementById("f-cc-label");
        if (inp) inp.focus();
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const label = (inp ? inp.value : "").trim();
          const type = document.getElementById("f-cc-type").value || "text";
          if (!label) {
            const err = document.getElementById("f-cc-err");
            err.textContent = "Vui lòng nhập tên cột cần thêm.";
            err.classList.remove("hidden");
            if (inp) inp.focus();
            return;
          }
          pushUndo(`Đã thêm cột "${label}"`);
          customCols.push({
            id: `cc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            label,
            type,
          });
          saveState(`Đã thêm cột "${label}" vào bảng!`);
          mDialog.close();
          if (typeof onAdded === "function") onAdded();
          else renderApp();
        };
      }
    );
  }

  function bindCustomColControls(rootEl, ctx, customCols, getRowByKey) {
    if (!rootEl || !Array.isArray(customCols)) return;
    const { state, esc, pushUndo, saveState, renderApp } = ctx;

    rootEl.querySelectorAll(".js-del-custom-col").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const cid = btn.dataset.colId;
        const idx = customCols.findIndex((c) => c.id === cid);
        if (idx < 0) return;
        const removed = customCols[idx];
        pushUndo(`Đã xóa cột "${removed.label}"`);
        customCols.splice(idx, 1);
        saveState(`Đã xóa cột "${removed.label}" (nhấn Ctrl+Z để hoàn tác nếu nhầm)`);
        renderApp();
      });
    });

    rootEl.querySelectorAll(".js-cc-cell").forEach((el) => {
      el.addEventListener("change", () => {
        const row = getRowByKey(el.dataset.rowKey);
        if (!row) return;
        if (!row.custom) row.custom = {};
        const colObj = customCols.find((c) => c.id === el.dataset.colId);
        row.custom[el.dataset.colId] =
          colObj && colObj.type === "number" ? (el.value === "" ? "" : Number(el.value)) : el.value;
        saveState();
        if (colObj && (colObj.type === "url" || extractFirstHttpUrl(el.value))) {
          renderApp();
        }
      });
    });

    rootEl.querySelectorAll(".js-cc-check").forEach((cb) => {
      cb.addEventListener("change", () => {
        const row = getRowByKey(cb.dataset.rowKey);
        if (!row) return;
        if (!row.custom) row.custom = {};
        row.custom[cb.dataset.colId] = cb.checked;
        saveState();
      });
    });

    rootEl.querySelectorAll(".js-cc-person").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const row = getRowByKey(btn.dataset.rowKey);
        if (!row) return;
        if (!row.custom) row.custom = {};
        const cur = row.custom[btn.dataset.colId] || "";
        openInlineMemberPopover(
          btn,
          state,
          esc,
          "all",
          cur,
          (nextVal) => {
            row.custom[btn.dataset.colId] = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false, "+ Chọn người");
            saveState();
          },
          { quickPresets: ["Quỹ CLB"] }
        );
      });
    });
  }

  function renderRowDocAndOutputCell(esc, kind, idxOrId, docUrl, outputUrl, canEdit) {
    const docMeta = docUrl ? detectDocMeta(docUrl) : null;
    return `
      <div class="ts-doc-badges-col">
        ${
          docUrl && docMeta
            ? `<a href="${esc(docUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge ${docMeta.cls} ts-doc-wrap-badge" title="Tài liệu làm việc đính kèm">${esc(docMeta.short)} ↗</a>`
            : ""
        }
        ${
          outputUrl
            ? `<a href="${esc(outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet ts-doc-wrap-badge" title="Mở file kết quả / chứng từ thành viên đã nộp">KQ nộp ↗</a>`
            : ""
        }
        ${
          canEdit
            ? `<button type="button" class="ts-doc-edit-btn js-wb-doc-link" data-kind="${esc(kind)}" data-ref="${esc(String(idxOrId))}">
                 ${docUrl ? "Sửa file" : "+ Đính file"}
               </button>`
            : !docUrl && !outputUrl
            ? `<span style="font-size:11.5px;color:#94A3B8;">—</span>`
            : ""
        }
      </div>
    `;
  }

  function openInlineDocLinkPopover(anchorBtn, ev, wb, state, esc, currentUrl, onSaveUrl) {
    closeMemberPopover();
    const pop = document.createElement("div");
    pop.className = "mp-floating-popover";
    document.body.appendChild(pop);
    activeMemberPopover = pop;

    const rect = anchorBtn.getBoundingClientRect();
    const top = rect.bottom + window.scrollY + 6;
    const left = Math.min(window.scrollX + window.innerWidth - 332, Math.max(12, rect.left + window.scrollX));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;

    const evDocs = (wb && Array.isArray(wb.docs) ? wb.docs : []).filter((d) => d && d.url);
    const sharedDocs =
      state.adminLinks && Array.isArray(state.adminLinks.sharedVault)
        ? state.adminLinks.sharedVault.filter((d) => d && d.url).slice(0, 6)
        : [];

    pop.innerHTML = `
      <div class="mp-pop-head">
        <span>ĐÍNH KÈM FILE LÀM VIỆC (DOCS / SHEETS)</span>
        <button type="button" class="mp-close-x" aria-label="Đóng">✕</button>
      </div>
      <div style="padding:10px;display:flex;flex-direction:column;gap:8px;">
        <input id="wb-pop-doc-inp" type="url" class="sheet-inp" value="${esc(currentUrl || "")}" placeholder="Dán link Google Docs / Sheets / Canva..." />
        ${
          evDocs.length > 0 || sharedDocs.length > 0
            ? `<div style="font-size:10.5px;font-weight:800;color:#475569;">CHỌN NHANH TỪ KHO DRIVE SỰ KIỆN:</div>
               <div style="max-height:150px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
                 ${evDocs
                   .map(
                     (d) =>
                       `<button type="button" class="ts-ev-pop-opt js-pick-ev-doc" data-url="${esc(d.url)}"><strong>${esc(d.title || "Tài liệu")}</strong><span>Sự kiện</span></button>`
                   )
                   .join("")}
                 ${sharedDocs
                   .map(
                     (d) =>
                       `<button type="button" class="ts-ev-pop-opt js-pick-ev-doc" data-url="${esc(d.url)}"><strong>${esc(d.title || "Tài liệu")}</strong><span>Kho CLB</span></button>`
                   )
                   .join("")}
               </div>`
            : ""
        }
        <div style="display:flex;justify-content:space-between;gap:6px;">
          <button type="button" class="btn btn-sm" id="wb-pop-doc-clear">Gỡ link</button>
          <button type="button" class="btn btn-primary btn-sm" id="wb-pop-doc-save">Lưu link</button>
        </div>
      </div>
    `;

    pop.querySelector(".mp-close-x").addEventListener("click", closeMemberPopover);
    const inp = pop.querySelector("#wb-pop-doc-inp");
    if (inp) inp.focus();
    pop.querySelectorAll(".js-pick-ev-doc").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        onSaveUrl(b.dataset.url || "");
        closeMemberPopover();
      });
    });
    pop.querySelector("#wb-pop-doc-save").addEventListener("click", (e) => {
      e.stopPropagation();
      onSaveUrl(inp ? inp.value.trim() : "");
      closeMemberPopover();
    });
    pop.querySelector("#wb-pop-doc-clear").addEventListener("click", (e) => {
      e.stopPropagation();
      onSaveUrl("");
      closeMemberPopover();
    });
    if (inp) {
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onSaveUrl(inp.value.trim());
          closeMemberPopover();
        }
      });
    }
  }

  // ---------- 1. OPEN EVENT DOSSIER (#event/<id>/<tab>) — 7 Index Tabs (with Kho Tài Liệu Drive!) ----------
  const DOC_CATEGORIES = [
    "Kế hoạch & Hành chính",
    "Kịch bản & Nội dung",
    "Hậu cần & Tài chính",
    "Truyền thông & Khách mời",
    "Biên bản & Lưu trữ",
  ];

  function classifyDocBucket(metaKind) {
    if (metaKind === "folder") return "folder";
    if (metaKind === "gsheet") return "gsheet";
    if (metaKind === "gdoc") return "gdoc";
    return "slides_other";
  }

  // 1. Cute Small "Stuffed Folder Pocket" Card (from v30 — revealed inside the Master Binder when a side tag is clicked!)
  function renderStuffedPocketCard(esc, entry, idx, isAdmin, canDelete) {
    const bucket = classifyDocBucket(entry.meta.kind);
    const stickers = [
      "assets/club/c7-yellow.png",
      "assets/club/b1-blue.png",
      "assets/club/disk.png",
      "assets/club/files.png",
      "assets/club/sandglass.png",
      "assets/club/cat.png",
      "assets/club/computer.png",
    ];
    const stickerSrc = stickers[idx % stickers.length];

    let pocketThemeCls = "fpk-yellow";
    let typeStamp = "DRIVE";
    let tuckedLeft = `<span class="fpk-slip fpk-slip-sheet"><i></i><i></i><b>XLS</b></span>`;
    let tuckedRight = `<span class="fpk-slip fpk-slip-doc"><i></i><i></i><i></i><b>DOC</b></span>`;

    if (bucket === "gsheet") {
      pocketThemeCls = "fpk-green";
      typeStamp = "SHEET";
      tuckedLeft = `<span class="fpk-slip fpk-slip-grid"><b>⊞</b><i></i><i></i></span>`;
      tuckedRight = `<span class="fpk-slip fpk-slip-chart"><b>▤</b><i></i></span>`;
    } else if (bucket === "gdoc") {
      pocketThemeCls = "fpk-blue";
      typeStamp = "DOCS";
      tuckedLeft = `<span class="fpk-slip fpk-slip-doc"><i></i><i></i><i></i><b>A≡</b></span>`;
      tuckedRight = `<span class="fpk-slip fpk-slip-memo"><b>✎</b><i></i><i></i></span>`;
    } else if (bucket === "slides_other") {
      pocketThemeCls = "fpk-coral";
      typeStamp = entry.meta.kind === "gform" ? "FORM" : entry.meta.kind === "canva" ? "CANVA" : "SLIDE";
      tuckedLeft = `<span class="fpk-slip fpk-slip-slide"><b>▶</b><i></i></span>`;
      tuckedRight = `<span class="fpk-slip fpk-slip-memo"><b>★</b><i></i></span>`;
    }

    const sourceBadge = entry.evObj
      ? `<a href="#event/${esc(entry.evObj.id)}/docs" class="fpk-ev-pill" title="Mở sổ sự kiện">${esc(entry.evObj.name)}</a>`
      : `<span class="fpk-ev-pill is-club">Kho Chung CLB</span>`;

    return `
      <article class="fpk-item-wrap">
        <div class="fpk-folder-shell ${pocketThemeCls}">
          <div class="fpk-back-wall">
            <span class="fpk-ear-tab">${esc(typeStamp)}</span>
          </div>

          <a
            href="${esc(entry.url || "#")}"
            ${entry.url ? 'target="_blank" rel="noopener noreferrer"' : ""}
            class="fpk-tucked-stage"
            title="${esc(entry.title)}"
          >
            ${tuckedLeft}
            <img src="${stickerSrc}" alt="" class="px-art fpk-center-sticker" />
            ${tuckedRight}
          </a>

          <a
            href="${esc(entry.url || "#")}"
            ${entry.url ? 'target="_blank" rel="noopener noreferrer"' : ""}
            class="fpk-front-pocket"
          >
            <span class="fpk-pocket-crease"></span>
            <div class="fpk-pocket-badges">
              <span class="fpk-kind-tag">${esc(entry.meta.short)}</span>
              ${
                isAdmin && entry.canToggleVis
                  ? `<button
                       type="button"
                       class="fpk-vis-pill js-pocket-vis"
                       data-src="${esc(entry.sourceType)}"
                       data-ev-id="${esc(entry.evObj ? entry.evObj.id : "")}"
                       data-idx="${entry.origIdx}"
                       title="Đổi quyền xem Chỉ Admin / Cả ban"
                     >${entry.visibility === "admin" ? "🔒 Admin" : "🌐 Cả ban"}</button>`
                  : entry.visibility === "admin"
                  ? `<span class="fpk-vis-pill is-static">🔒 Admin</span>`
                  : ""
              }
            </div>
            <div class="fpk-pocket-emblem" aria-hidden="true">
              <i style="background:#428EFF"></i><i style="background:#FF5145"></i><i style="background:#FFBB00"></i><i style="background:#3EBC5C"></i>
            </div>
          </a>
        </div>

        <div class="fpk-caption-block">
          <a
            href="${esc(entry.url || "#")}"
            ${entry.url ? 'target="_blank" rel="noopener noreferrer"' : ""}
            class="fpk-caption-title"
          >${esc(entry.title || "Tài liệu chưa đặt tên")}</a>
          <div class="fpk-caption-meta">
            ${sourceBadge}
            ${entry.team && entry.team !== "Chung" ? `<span class="fpk-dept-dot ${teamSelectTone(entry.team)}">${esc(entry.team)}</span>` : ""}
          </div>
          ${entry.note ? `<div class="fpk-caption-note">${esc(entry.note)}</div>` : ""}
          <div class="fpk-caption-actions">
            ${
              entry.url
                ? `<a href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer" class="fpk-act-open">Mở ↗</a>`
                : `<span class="fpk-act-open is-muted">Chưa gắn link</span>`
            }
            ${
              isAdmin && entry.canAssign
                ? `<button
                     type="button"
                     class="fpk-act-assign js-pocket-assign"
                     data-src="${esc(entry.sourceType)}"
                     data-ev-id="${esc(entry.evObj ? entry.evObj.id : "")}"
                     data-idx="${entry.origIdx}"
                   >${entry.owner ? `Phụ trách: ${esc(shortPersonName(entry.owner.split(",")[0]))}` : "+ Phân công"}</button>`
                : ""
            }
            ${
              canDelete && entry.canDelete
                ? `<button
                     type="button"
                     class="fpk-act-del js-pocket-del"
                     data-src="${esc(entry.sourceType)}"
                     data-ev-id="${esc(entry.evObj ? entry.evObj.id : "")}"
                     data-idx="${entry.origIdx}"
                     title="Xóa tài liệu"
                   >×</button>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  // 2. Interactive "By The Books" Upright & Leaning Bookshelf Spine Rack!
  function renderBookshelfSpineRackHtml(esc, items, shelfLabel) {
    if (!items || items.length === 0) return "";
    const spineColors = [
      { bg: "#1E8E3E", fg: "#FFFFFF", tilt: "-4deg", h: 144 },
      { bg: "#FBBC04", fg: "#18191C", tilt: "0deg", h: 154 },
      { bg: "#EA4335", fg: "#FFFFFF", tilt: "5deg", h: 138 },
      { bg: "#1A73E8", fg: "#FFFFFF", tilt: "0deg", h: 150 },
      { bg: "#0F766E", fg: "#FFFFFF", tilt: "-3deg", h: 142 },
      { bg: "#7C3AED", fg: "#FFFFFF", tilt: "0deg", h: 148 },
      { bg: "#D97706", fg: "#FFFFFF", tilt: "4deg", h: 136 },
    ];
    return `
      <div class="btb-shelf-showcase">
        <div class="btb-shelf-side-title">
          <span class="btb-kicker">GIÁ SÁCH DỮ LIỆU</span>
          <strong>${esc(shelfLabel)}</strong>
          <span>Bấm gáy sách bất kỳ để mở nhanh trên Google</span>
        </div>
        <div class="btb-shelf-stage">
          <div class="btb-books-row">
            <div class="btb-bookend-art" aria-hidden="true">
              <img src="assets/club/library-green.png" alt="" class="px-art" style="height:38px;width:auto;" />
            </div>
            ${items
              .slice(0, 12)
              .map((it, idx) => {
                const sc = spineColors[idx % spineColors.length];
                const shortTtl = it.title.length > 30 ? it.title.slice(0, 29) + "…" : it.title;
                return `
                  <a
                    href="${esc(it.url || "#")}"
                    ${it.url ? 'target="_blank" rel="noopener noreferrer"' : ""}
                    class="btb-book-spine"
                    style="--sp-bg:${sc.bg};--sp-fg:${sc.fg};--sp-tilt:${sc.tilt};--sp-h:${sc.h}px;"
                    title="${esc(it.title)}${it.evObj ? ` (${it.evObj.name})` : ""}"
                  >
                    <span class="btb-spine-band"></span>
                    <span class="btb-spine-text">${esc(shortTtl)}</span>
                    <span class="btb-spine-dot">${it.visibility === "admin" ? "🔒" : "↗"}</span>
                  </a>
                `;
              })
              .join("")}
            <div class="btb-bookend-art" aria-hidden="true">
              <img src="assets/club/sandglass.png" alt="" class="px-art" style="height:32px;width:auto;" />
            </div>
          </div>
          <div class="btb-wood-ledge" aria-hidden="true"></div>
        </div>
      </div>
    `;
  }

  // 3. ONE GIANT "GDG-HUST folder" MASTER BINDER + 4 PROTRUDING SIDE TAGS!
  //    - Cover state (`activeTab === "cover"`): Huge "GDG-HUST / folder" cover (Image 3 style!)
  //    - Clicked side tag (`folder | gsheet | gdoc | slides_other`): Opens inside the binder to reveal Small Stuffed Folders & Bookshelf!
  function renderMasterGdgFolderBook(esc, opts) {
    const {
      activeTab,
      folders,
      sheets,
      docs,
      slides,
      isAdmin,
      canDelete,
      coverSubline,
    } = opts;

    const totalCount = folders.length + sheets.length + docs.length + slides.length;
    const isCover = !activeTab || activeTab === "cover";

    const sideTags = [
      {
        id: "folder",
        label: "Drive Folder",
        count: folders.length,
        cls: "mtag-yellow",
        dot: "#FBBC04",
        wordBold: "Drive",
        wordItalic: "folders",
        desc: "Thư mục Google Drive gốc của CLB & từng sự kiện",
        shelfTitle: "",
        items: folders,
      },
      {
        id: "gsheet",
        label: "Google Sheet",
        count: sheets.length,
        cls: "mtag-green",
        dot: "#34A853",
        wordBold: "Google",
        wordItalic: "sheets",
        desc: "Giá sách bảng tính Masterplan, Timeline & Thu chi",
        shelfTitle: "Giá Sách Google Sheets",
        items: sheets,
      },
      {
        id: "gdoc",
        label: "Google Docs",
        count: docs.length,
        cls: "mtag-blue",
        dot: "#4285F4",
        wordBold: "Google",
        wordItalic: "docs",
        desc: "Kịch bản MC, Đề án tổ chức, Biên bản & Đơn từ",
        shelfTitle: "Giá Sách Google Docs",
        items: docs,
      },
      {
        id: "slides_other",
        label: "Slide & Form",
        count: slides.length,
        cls: "mtag-coral",
        dot: "#EA4335",
        wordBold: "Slides",
        wordItalic: "& forms",
        desc: "Slide trình chiếu sự kiện, Google Form & Ấn phẩm",
        shelfTitle: "Giá Sách Slide & Biểu Mẫu",
        items: slides,
      },
    ];

    const currentTag = sideTags.find((t) => t.id === activeTab) || null;
    const coverThemeCls = currentTag ? `is-open-${currentTag.id}` : "is-cover-mode";

    let innerContentHtml = "";
    if (isCover || !currentTag) {
      innerContentHtml = `
        <div class="mbk-cover-hero">
          <div class="mbk-cover-title-stack">
            <span class="mbk-giant-bold">GDG-HUST</span>
            <span class="mbk-giant-italic">folder</span>
          </div>

          <p class="mbk-cover-credit">
            ${esc(coverSubline || "Ban Operation · Sổ Lưu Trữ Drive, Sheets, Docs & Slides")}
          </p>

          <div class="mbk-cover-prompt">
            <span>Bấm vào <strong>4 mác phân loại lòi ra bên mép phải sổ</strong> (hoặc chọn nhanh bên dưới) để mở ngăn tài liệu:</span>
            <div class="mbk-cover-quick-pills">
              ${sideTags
                .map(
                  (tg) => `
                  <button type="button" class="mbk-quick-pill ${tg.cls} js-mbk-tab" data-tab="${tg.id}">
                    <i style="background:${tg.dot}"></i>
                    <span>${esc(tg.label)}</span>
                    <b>${tg.count}</b>
                  </button>
                `
                )
                .join("")}
            </div>
          </div>

          <!-- Decorative Perforated Postage Stamp Trio on Cover Corner -->
          <div class="mbk-cover-stamps" aria-hidden="true">
            <div class="mbk-stamp-card rot-l"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
            <div class="mbk-stamp-card rot-r"><img src="assets/club/c7-yellow.png" alt="" class="px-art" /></div>
            <div class="mbk-stamp-card rot-l2"><img src="assets/club/cat.png" alt="" class="px-art" /></div>
          </div>
        </div>
      `;
    } else {
      innerContentHtml = `
        <div class="mbk-opened-section">
          <header class="mbk-opened-head">
            <div>
              <div class="pnb-editorial-title">
                <span class="pnb-word-bold">${esc(currentTag.wordBold)}</span>
                <span class="pnb-word-italic">${esc(currentTag.wordItalic)}</span>
              </div>
              <p class="pnb-editorial-sub">${esc(currentTag.desc)}</p>
            </div>
            <button type="button" class="mbk-back-cover-btn js-mbk-tab" data-tab="cover">
              ← Gập về bìa GDG-HUST folder
            </button>
          </header>

          ${
            currentTag.items.length === 0
              ? `<div class="mbk-empty-tab">
                   <img src="assets/club/files.png" alt="" class="px-art" style="height:34px;width:auto;" />
                   <strong>Ngăn ${esc(currentTag.label)} hiện chưa có tài liệu nào</strong>
                   <span>Bấm "+ Thêm File / Folder" phía trên để dán link vào ngăn này.</span>
                 </div>`
              : `
                 ${currentTag.shelfTitle ? renderBookshelfSpineRackHtml(esc, currentTag.items, currentTag.shelfTitle) : ""}
                 <div class="fpk-pockets-grid mbk-inside-pockets ${currentTag.id === "folder" ? "is-grid-paper" : ""}">
                   ${currentTag.items
                     .map((it, idx) => renderStuffedPocketCard(esc, it, idx, isAdmin, canDelete))
                     .join("")}
                 </div>
                `
          }
        </div>
      `;
    }

    return `
      <div class="mbk-stage-wrap ${isCover ? "is-cover-stage" : "is-open-stage"}">
        <article class="mbk-master-binder ${coverThemeCls}">
          <!-- Decorative Peeking Checkerboard Card (Top-Left) & Punched Slip (Bottom-Left) from Image 3 -->
          <div class="pnb-peek-stamp" aria-hidden="true"></div>
          <div class="pnb-peek-bottom" aria-hidden="true"><i></i><i></i><i></i></div>

          <!-- Top Trapezoid Folder Ear Tab (Click anytime to return to Front Cover!) -->
          <button
            type="button"
            class="mbk-top-ear ${isCover ? "is-active" : ""} js-mbk-tab"
            data-tab="cover"
            title="Về trang bìa GDG-HUST folder"
          >
            <span>${isCover ? "GDG on Campus · HUST" : "← Bìa sổ: GDG-HUST folder"}</span>
          </button>

          <!-- 4 PROTRUDING RIGHT-SIDE INDEX TAGS ("mấy cái mác lòi ra ngoài") -->
          <nav class="mbk-protruding-tags" aria-label="4 mác phân loại dữ liệu">
            ${sideTags
              .map(
                (tg) => `
                <button
                  type="button"
                  class="mbk-side-mtag ${tg.cls} ${activeTab === tg.id ? "is-active" : ""} js-mbk-tab"
                  data-tab="${tg.id}"
                >
                  <i class="mbk-mtag-dot" style="background:${tg.dot};"></i>
                  <span class="mbk-mtag-lbl">${esc(tg.label)}</span>
                  <b class="mbk-mtag-cnt">${tg.count}</b>
                </button>
              `
              )
              .join("")}
          </nav>

          <!-- Main Manila Folder Cover Body -->
          <div class="mbk-cover-body">
            <!-- Top-Right Oval Pill Sticker (Image 3!) -->
            <div class="pnb-oval-pill">
              <strong>${totalCount} tài liệu</strong> · <span>Kho Lưu Trữ CLB</span>
            </div>

            <!-- Wire Paperclips on Right & Bottom-Left Edges (Image 3!) -->
            <svg class="pnb-paperclip pnb-clip-tr" viewBox="0 0 28 60" fill="none" aria-hidden="true">
              <path d="M18 15V44C18 50.6 12.6 56 6 56C2.7 56 0 53.3 0 50V12C0 5.4 5.4 0 12 0C18.6 0 24 5.4 24 12V41" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
            </svg>
            <svg class="pnb-paperclip mbk-clip-bl" viewBox="0 0 28 60" fill="none" aria-hidden="true">
              <path d="M18 15V44C18 50.6 12.6 56 6 56C2.7 56 0 53.3 0 50V12C0 5.4 5.4 0 12 0C18.6 0 24 5.4 24 12V41" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
            </svg>

            <!-- Inner Punched & Lined Cream Sheet -->
            <div class="mbk-inner-sheet">
              <span class="pnb-washi-corner" aria-hidden="true"></span>
              <div class="pnb-round-seal" aria-hidden="true">
                <span>GDG</span>
                <b>HUST</b>
              </div>

              <div class="pnb-punch-rail" aria-hidden="true">
                <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
              </div>

              ${innerContentHtml}
            </div>
          </div>
        </article>
      </div>
    `;
  }

  function detectDocMeta(rawUrl) {
    if (window.GDG_DATA && typeof window.GDG_DATA.detectGoogleDocKind === "function") {
      return window.GDG_DATA.detectGoogleDocKind(rawUrl);
    }
    const u = String(rawUrl || "").toLowerCase();
    if (u.includes("spreadsheets")) return { kind: "gsheet", short: "Google Sheet", cta: "Mở Google Sheet ↗", cls: "gw-badge-sheet" };
    if (u.includes("document")) return { kind: "gdoc", short: "Google Docs", cta: "Mở Google Docs ↗", cls: "gw-badge-doc" };
    if (u.includes("folders")) return { kind: "folder", short: "Drive Folder", cta: "Mở Folder Drive ↗", cls: "gw-badge-folder" };
    if (u.includes("presentation")) return { kind: "gslides", short: "Google Slides", cta: "Mở Google Slides ↗", cls: "gw-badge-slides" };
    if (u.includes("forms") || u.includes("forms.gle")) return { kind: "gform", short: "Google Form", cta: "Mở Google Form ↗", cls: "gw-badge-form" };
    return { kind: "link", short: "Tài liệu", cta: "Mở tài liệu ↗", cls: "gw-badge-link" };
  }


  const sharedApi = {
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
    closeMemberPopover,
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
    renderStuffedPocketCard,
    renderBookshelfSpineRackHtml,
    renderMasterGdgFolderBook,
    detectDocMeta,
  };

  window.GDG_SHEETS_CORE = sharedApi;
  window.GDG_SHEETS = Object.assign(window.GDG_SHEETS || {}, {
    detectDocMeta,
    downloadCsv,
    statusSelectTone,
    teamSelectTone,
    bindAutoGrowTextareas,
  });
})();
