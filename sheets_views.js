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

  let evDocsTableOpen = false;
  const evBinderTabs = {};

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

  window.GDG_SHEETS = {
    renderEventWorkspace,
    renderClubDocumentVault,
    detectDocMeta,
    renderHrKeepTrackPanel,
    renderPrPartnersPanel,
    renderMeetingsPanel,
    openPrPartnerModal,
    openMeetingModal,
    downloadCsv,
    statusSelectTone,
    teamSelectTone,
    bindAutoGrowTextareas,
  };
})();
