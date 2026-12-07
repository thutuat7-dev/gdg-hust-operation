// ============================================================================
// GDG-HUST · Operation — Event Dossier Workbooks (Timeline, Budget, Risks, Checklist, Guests, Docs)
// ============================================================================
(function () {
  "use strict";

  const {
    ICONS,
    downloadCsv,
    formatVnd,
    statusSelectTone,
    teamSelectTone,
    applyLiveSelectTone,
    bindAutoGrowTextareas,
    parseTimeSlotRange,
    renderAssigneeTriggerChips,
    openInlineMemberPopover,
    ensureWorkbookCustomCols,
    ensurePrCustomCols,
    extractFirstHttpUrl,
    renderCustomColHeaders,
    renderCustomColCells,
    openAddCustomColumnModal,
    bindCustomColControls,
    getRowAttachments,
    renderRowDocAndOutputCell,
    openInlineDocLinkPopover,
    detectDocMeta,
  } = window.GDG_SHEETS_CORE;

  const checklistTabs = new Map();
  const CK_PHASES = ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện"];
  const GRID_COLUMNS = {
    timeline: [
      ["date", 140], ["time", 205], ["location", 150], ["item", 235], ["props", 180], ["team", 105],
      ["owner", 175], ["supportOwner", 170], ["files", 145], ["status", 145], ["note", 175],
    ],
    budget: [
      ["item", 215], ["category", 130], ["unit", 80], ["qty", 78], ["unitPrice", 120],
      ["lineTotal", 125], ["actual", 120], ["vendor", 190], ["owner", 175], ["payer", 170],
      ["due", 140], ["files", 140], ["status", 156], ["note", 175],
    ],
    risks: [
      ["area", 170], ["risk", 220], ["likelihood", 115], ["level", 120], ["prevention", 195],
      ["planB", 205], ["owner", 180], ["files", 145], ["due", 140], ["status", 150], ["note", 160],
    ],
    checklist: [
      ["done", 70], ["title", 230], ["spec", 160], ["priority", 110], ["team", 110],
      ["owner", 175], ["files", 145], ["due", 145], ["note", 175],
    ],
    guests: [
      ["name", 180], ["role", 160], ["org", 165], ["contact", 170], ["files", 140],
      ["status", 155], ["prOwner", 175], ["hospitality", 165], ["note", 160],
    ],
  };
  const ONSITE_MASTERPLAN_COLUMNS = [
    ["title", "Nhiệm vụ", 220], ["qty", "Số lượng", 100], ["owner", "PIC", 175], ["manager", "Quản lý", 140],
  ];
  const ONSITE_EXTRA_COLUMNS = [
    ["location", "Khu vực", 150], ["time", "Ca trực", 140], ["date", "Ngày", 140], ["note", "Ghi chú bàn giao", 210],
  ];

  function onsiteValue(row, field) {
    if (row[field] != null) return row[field];
    const prefix = field === "qty" ? "Số lượng: " : field === "manager" ? "Quản lý: " : "";
    if (!prefix) return "";
    const part = (row.note || "").split(" · ").find((entry) => entry.startsWith(prefix));
    return part ? part.slice(prefix.length) : "";
  }
  const gridScrollPositions = new Map();
  const getChecklistPhase = (row) => CK_PHASES.includes(row.phase) ? row.phase : CK_PHASES[0];

  function bindEventGrid(appEl, ctx, wb, { tab, event, columns, customCols, rows: records, canEdit, addLabel, addRow }) {
    const table = appEl.querySelector(".dossier-clean-body .sheet-table");
    if (!table?.tHead || !table.tBodies.length) return;
    table.classList.add("event-edit-grid");
    const header = table.tHead.rows[0];
    const rows = [...table.tBodies[0].rows].filter((row) => row.cells.length > 1);
    const renderedRecords = rows.map((row, i) => tab === "checklist" ? records[Number(row.dataset.checklistIndex)] : records[i]);
    const byId = new Map(renderedRecords.filter(Boolean).map((record) => [record.id, record]));
    rows.forEach((row, i) => { row.dataset.eventGridRow = renderedRecords[i]?.id || ""; });
    const defs = new Map([...columns, ...customCols.map(({ id }) => [`custom:${id}`, 160])]);
    const settings = (tab === "checklist" ? wb.checklistGrid : wb.eventGridLayouts?.[tab]) || {};
    function setLayout(next) {
      if (tab === "checklist") wb.checklistGrid = next;
      else (wb.eventGridLayouts ||= {})[tab] = next;
    }
    const fullOrder = [...new Set([...(settings.order || []), ...defs.keys()])].filter((id) => defs.has(id));
    const hiddenColumns = new Set((settings.hiddenColumns || []).filter((id) => defs.has(id)));
    if (hiddenColumns.size === fullOrder.length) hiddenColumns.delete(fullOrder[0]);
    const order = fullOrder.filter((id) => !hiddenColumns.has(id));
    const widths = settings.widths || {};
    const merges = settings.merges || [];
    const nativeOrder = [...defs.keys()];
    const scroll = table.closest(".sheet-scroll");
    const scrollKey = `${event.id}/${tab}`;
    const tool = document.createElement("div");
    const action = document.createElement("button");
    tool.hidden = true;
    tool.className = "event-grid-selection";
    action.type = "button";
    action.className = "btn btn-subtle btn-sm";
    tool.append(action);
    const gridFrame = scroll.parentElement;
    gridFrame.classList.add("event-grid-frame");
    scroll.after(tool);

    const footer = document.createElement("div");
    footer.className = "event-grid-footer";
    if (canEdit) {
      const plus = document.createElement("button");
      plus.type = "button";
      plus.className = "event-grid-plus";
      plus.textContent = "+";
      plus.title = addLabel;
      plus.setAttribute("aria-label", addLabel);
      plus.onclick = () => addRow();
      footer.append(plus);
    }
    const download = document.createElement("button");
    download.type = "button";
    download.id = "ev-export-csv";
    download.className = "px-icon-btn";
    download.title = "Tải CSV";
    download.setAttribute("aria-label", download.title);
    download.innerHTML = ICONS.download;
    footer.append(download);
    scroll.after(footer);
    let selected = [];
    let selectionAnchor;
    let origin;
    let pointer;
    let stopClick = false;

    function saveLayout(changes, message, updateRows, undoLabel) {
      ctx.pushUndo(message, undoLabel);
      setLayout({ ...settings, ...changes });
      if (updateRows) {
        updateRows();
        ctx.syncEventWorkbook?.(false);
        ctx.saveState(message);
      } else {
        ctx.saveGridLayout(undoLabel ? undefined : message);
      }
      ctx.renderApp();
    }

    if (header.cells.length < nativeOrder.length) return;
    for (const row of [header, ...rows]) {
      const original = [...row.cells];
      const trailing = original.slice(nativeOrder.length);
      for (const id of hiddenColumns) original[nativeOrder.indexOf(id)]?.remove();
      for (const id of order) {
        const cell = original[nativeOrder.indexOf(id)];
        cell.dataset.ckColumn = id;
        row.append(cell);
      }
      row.append(...trailing);
      const gutter = document.createElement(row === header ? "th" : "td");
      gutter.className = "event-grid-gutter";
      if (row === header && tab === "onsite") gutter.textContent = "STT";
      if (row !== header) {
        const index = rows.indexOf(row);
        if (canEdit && row.dataset.eventGridRow) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "event-grid-insert-row";
          button.textContent = index + 1;
          button.title = `Chèn dòng dưới hàng ${index + 1}`;
          button.setAttribute("aria-label", button.title);
          button.onclick = () => addRow(row.dataset.eventGridRow);
          gutter.append(button);
        } else {
          gutter.textContent = index + 1;
        }
      }
      row.prepend(gutter);
    }

    for (const body of table.tBodies) {
      for (const row of body.rows) {
        if (row.cells.length === 1 && row.cells[0].colSpan > 1) {
          row.cells[0].colSpan = header.cells.length;
        }
      }
    }

    const colgroup = document.createElement("colgroup");
    const sizeCols = new Map(order.map((id) => [id, document.createElement("col")]));
    const gutterCol = document.createElement("col");
    const gutterWidth = tab === "onsite" ? 48 : 38;
    gutterCol.style.width = `${gutterWidth}px`;
    colgroup.append(gutterCol, ...sizeCols.values());
    if (canEdit) {
      const tailCol = document.createElement("col");
      tailCol.style.width = tab === "checklist" ? "86px" : "42px";
      colgroup.append(tailCol);
    }
    table.prepend(colgroup);
    const currentWidths = { ...widths };
    const minimumWidth = (id) => tab === "timeline" && ["time", "date"].includes(id) ? 108 : 72;
    function applyWidths() {
      let sum = gutterWidth + (canEdit ? (tab === "checklist" ? 86 : 42) : 0);
      for (const [id, col] of sizeCols) {
        const width = Math.max(minimumWidth(id), currentWidths[id] || defs.get(id));
        col.style.width = `${width}px`;
        sum += width;
      }
      table.style.width = `${sum}px`;
    }
    applyWidths();
    scroll.scrollLeft = gridScrollPositions.get(scrollKey) || 0;
    scroll.addEventListener("scroll", () => gridScrollPositions.set(scrollKey, scroll.scrollLeft), { passive: true });

    const rowIds = renderedRecords.map((row) => row?.id || "");
    const activeMerges = new Map();
    function valueAt(row, id) {
      if (id.startsWith("custom:")) {
        const col = customCols.find((entry) => entry.id === id.slice(7));
        const value = row.custom?.[col.id];
        return col.type === "checkbox" ? Boolean(value) : String(value ?? "").trim();
      }
      if (tab === "onsite" && (id === "qty" || id === "manager")) return String(onsiteValue(row, id)).trim();
      if (id === "files") return [...getRowAttachments(row).map((file) => file.url), row.outputUrl || ""].join("\n").trim();
      if (id === "location") return String(row.location ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
      if (id === "done") return Boolean(row.done);
      if (id === "lineTotal") return (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
      if (tab === "timeline" && id === "date") return row.date || event.date || "";
      return String(row[id] ?? "").trim();
    }
    function matchingColumns(ids, columnIds) {
      const records = ids.map((id) => byId.get(id));
      if (records.some((row) => !row)) return [];
      return columnIds.filter((id) => {
        return defs.has(id) && records.every((row) => valueAt(row, id) === valueAt(records[0], id));
      });
    }
    function cellAt(rowIndex, id) {
      return [...(rows[rowIndex]?.cells || [])].find((cell) => cell.dataset.ckColumn === id);
    }
    for (const merge of merges) {
      const start = rowIds.indexOf(merge.rows[0]);
      if (start < 0 || merge.rows.length < 2 || !merge.rows.every((id, i) => id === rowIds[start + i])) continue;
      for (const id of matchingColumns(merge.rows, merge.columns)) {
        const cells = merge.rows.map((_rowId, i) => cellAt(start + i, id));
        if (cells.some((cell) => !cell || cell.hidden || activeMerges.has(cell))) continue;
        const [first, ...covered] = cells;
        first.rowSpan = cells.length;
        first.classList.add("ck-merged-cell");
        activeMerges.set(first, merge);
        covered.forEach((cell) => { cell.hidden = true; });
      }
    }

    if (!canEdit) return;
    function addColumn(afterId) {
      openAddCustomColumnModal(ctx, event.name, customCols, () => {
        const newId = `custom:${customCols.at(-1).id}`;
        const next = [...fullOrder];
        next.splice(fullOrder.indexOf(afterId) + 1, 0, newId);
        setLayout({ ...settings, order: next });
        ctx.saveState();
        ctx.renderApp();
      });
    }
    function moveColumn(from, to) {
      if (from === to) return;
      const next = order.filter((id) => id !== from);
      next.splice(order.indexOf(to), 0, from);
      let visibleIndex = 0;
      const reordered = fullOrder.map((id) => hiddenColumns.has(id) ? id : next[visibleIndex++]);
      saveLayout({ order: reordered }, "Đã đổi thứ tự cột");
    }
    for (const th of header.querySelectorAll("[data-ck-column]")) {
      const id = th.dataset.ckColumn;
      th.tabIndex = 0;
      th.title = "Kéo để đổi vị trí cột";
      th.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target.closest("button, .ck-col-edge")) return;
        const startX = event.clientX;
        let target;
        th.setPointerCapture(event.pointerId);
        const onMove = (move) => {
          if (Math.abs(move.clientX - startX) < 8) return;
          const next = document.elementFromPoint(move.clientX, move.clientY)?.closest("th[data-ck-column]");
          target?.classList.remove("ck-col-drop");
          target = next && header.contains(next) && next !== th ? next : null;
          target?.classList.add("ck-col-drop");
        };
        th.addEventListener("pointermove", onMove);
        th.addEventListener("lostpointercapture", (up) => {
          th.removeEventListener("pointermove", onMove);
          target?.classList.remove("ck-col-drop");
          if (target && up.buttons === 0) moveColumn(id, target.dataset.ckColumn);
        }, { once: true });
      });
      th.addEventListener("keydown", (event) => {
        if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const to = order[order.indexOf(id) + (event.key === "ArrowLeft" ? -1 : 1)];
        if (to) moveColumn(id, to);
      });

      const plus = document.createElement("button");
      plus.type = "button";
      plus.className = "ck-col-insert";
      plus.textContent = "+";
      plus.title = "Chèn cột bên phải";
      plus.setAttribute("aria-label", plus.title);
      plus.onclick = () => addColumn(id);
      th.append(plus);

      if (order.length > 1 && !id.startsWith("custom:")) {
        const hide = document.createElement("button");
        hide.type = "button";
        hide.className = "ck-col-hide";
        hide.textContent = "×";
        const label = [...th.childNodes].filter((node) => node !== plus)
          .map((node) => node.textContent).join("").trim();
        hide.title = `Ẩn cột ${label}`;
        hide.setAttribute("aria-label", hide.title);
        hide.onclick = (event) => {
          event.stopPropagation();
          saveLayout({ hiddenColumns: [...hiddenColumns, id] }, `Đã ẩn cột ${label}`, undefined, "Hiện lại cột");
        };
        th.append(hide);
      }

      const edge = document.createElement("span");
      edge.className = "ck-col-edge";
      edge.title = "Kéo để đổi độ rộng cột";
      edge.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        edge.setPointerCapture(event.pointerId);
        const start = Math.max(minimumWidth(id), currentWidths[id] || defs.get(id));
        const onMove = (e) => {
          currentWidths[id] = Math.round(Math.max(minimumWidth(id), Math.min(540, start + e.clientX - event.clientX)));
          applyWidths();
        };
        edge.addEventListener("pointermove", onMove);
        edge.addEventListener("lostpointercapture", () => {
          edge.removeEventListener("pointermove", onMove);
          if (currentWidths[id] !== undefined && currentWidths[id] !== start) {
            saveLayout({ widths: currentWidths }, "Đã đổi độ rộng cột");
          }
        }, { once: true });
      });
      th.append(edge);
    }
    const columnEnd = header.cells[header.cells.length - 1];
    const columnPlus = document.createElement("button");
    columnPlus.type = "button";
    columnPlus.className = "ck-col-add-end";
    columnPlus.textContent = "+";
    columnPlus.title = "Thêm cột";
    columnPlus.setAttribute("aria-label", columnPlus.title);
    columnPlus.onclick = () => addColumn(order.at(-1));
    columnEnd.replaceChildren(columnPlus);

    function readCell(target) {
      const cell = target?.closest("td[data-ck-column]");
      const row = cell?.closest("tr[data-event-grid-row]");
      if (!row || !table.contains(row) || !cell.dataset.ckColumn) return null;
      return { r: rows.indexOf(row), c: order.indexOf(cell.dataset.ckColumn), cell };
    }
    function clearSelection() {
      for (const cell of selected) cell.classList.remove("ck-cell-selected");
      selected = [];
      tool.hidden = true;
    }
    function positionSelectionTool() {
      if (tool.hidden || !selectionAnchor) return;
      const frame = gridFrame.getBoundingClientRect();
      const clip = scroll.getBoundingClientRect();
      const cell = selectionAnchor.getBoundingClientRect();
      const left = Math.min(Math.max(cell.left, clip.left + 4), clip.right - tool.offsetWidth - 4);
      tool.style.left = `${Math.max(4, left - frame.left)}px`;
      tool.style.top = `${Math.min(cell.bottom, clip.bottom) - frame.top + 4}px`;
    }

    function selectRange(end) {
      clearSelection();
      const startRow = Math.min(origin.r, end.r), endRow = Math.max(origin.r, end.r);
      const startCol = Math.min(origin.c, end.c), endCol = Math.max(origin.c, end.c);
      const ids = rowIds.slice(startRow, endRow + 1);
      const colIds = order.slice(startCol, endCol + 1);
      const split = new Map();
      for (let r = startRow; r <= endRow; r += 1) {
        for (const col of colIds) {
          const cell = cellAt(r, col);
          if (!cell || cell.hidden) continue;
          selected.push(cell);
          cell.classList.add("ck-cell-selected");
          const merge = activeMerges.get(cell);
          if (merge) {
            if (!split.has(merge.id)) split.set(merge.id, new Set());
            split.get(merge.id).add(col);
          }
        }
      }
      const fills = [];
      const matching = ids.length >= 2 ? colIds.filter((id) => {
        const group = ids.map((rowId) => byId.get(rowId));
        if (!group.every(Boolean) || !ids.every((_, index) => {
          const cell = cellAt(startRow + index, id);
          return cell && !cell.hidden && !activeMerges.has(cell);
        })) return false;

        const editor = cellAt(startRow, id)?.querySelector("textarea, input[type=date]");
        if (editor?.dataset.field === id) {
          const withValue = group.filter((row) => String(row[id] ?? "").trim());
          if (withValue.length && withValue.length < group.length) {
            const source = withValue[0];
            if (!withValue.every((row) => valueAt(row, id) === valueAt(source, id))) return false;
            fills.push({ id, value: source[id], rows: group.filter((row) => !String(row[id] ?? "").trim()) });
            return true;
          }
        }
        const value = valueAt(group[0], id);
        return value !== false && String(value).trim() !== "" &&
          group.every((row) => valueAt(row, id) === value);
      }) : [];
      tool.hidden = !split.size && !matching.length;
      if (tool.hidden) return;
      selectionAnchor = end.cell;
      action.textContent = split.size ? "Tách ô" : fills.length ? "Điền và gộp ô" : "Gộp ô trùng";
      action.onclick = () => {
        if (split.size) {
          const next = merges.flatMap((merge) => {
            if (!split.has(merge.id)) return [merge];
            const columns = merge.columns.filter((id) => !split.get(merge.id).has(id));
            return columns.length ? [{ ...merge, columns }] : [];
          });
          saveLayout({ merges: next }, "Đã tách ô");
        } else {
          const merge = { id: crypto.randomUUID(), rows: ids, columns: matching };
          saveLayout(
            { merges: [...merges, merge] },
            fills.length ? "Đã điền ô trống và gộp" : "Đã gộp các ô trùng theo hàng",
            fills.length ? () => fills.forEach(({ id, value, rows }) => {
              rows.forEach((row) => { row[id] = value; });
            }) : null
          );
        }
      };
      positionSelectionTool();
    }
    scroll.addEventListener("scroll", positionSelectionTool, { passive: true });
    scroll.addEventListener("pointerdown", (event) => {
      const cell = readCell(event.target);
      if (!cell || event.button !== 0) return;
      stopClick = false;
      if (event.shiftKey && origin) {
        event.preventDefault();
        stopClick = true;
        selectRange(cell);
        return;
      }
      clearSelection();
      origin = cell;
      if (activeMerges.has(cell.cell)) {
        stopClick = true;
        event.preventDefault();
        selectRange(cell);
      }
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      if (event.pointerType === "touch") pointer = null;
    });
    scroll.addEventListener("pointermove", (event) => {
      if (!pointer || pointer.id !== event.pointerId || !event.buttons) return;
      const end = readCell(document.elementFromPoint(event.clientX, event.clientY));
      if (!end || Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 10) return;
      if (end.cell === origin.cell && !stopClick) return;
      stopClick = true;
      event.preventDefault();
      window.getSelection()?.removeAllRanges();
      selectRange(end);
    });
    scroll.addEventListener("click", (event) => {
      pointer = null;
      if (!stopClick) return;
      stopClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
    scroll.addEventListener("dragstart", (event) => {
      if (pointer && readCell(event.target)) event.preventDefault();
    });
    scroll.addEventListener("pointerup", () => { pointer = null; });
    scroll.addEventListener("pointercancel", () => { pointer = null; stopClick = false; });
    table.addEventListener("change", () => {
      if ([...activeMerges].some(([cell, merge]) =>
        !matchingColumns(merge.rows, [cell.dataset.ckColumn]).length)) {
        queueMicrotask(() => { if (table.isConnected) ctx.renderApp(); });
      }
    });
    gridFrame.addEventListener("keydown", (event) => {
      if (event.key === "Escape") clearSelection();
    });
    gridFrame.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !gridFrame.contains(event.relatedTarget)) clearSelection();
    });
    for (const row of rows) {
      const menu = row.querySelector(".ck-row-move");
      if (!menu) continue;
      menu.onchange = () => {
        if (!menu.value) return;
        ctx.pushUndo("Chuyển giai đoạn");
        wb.checklist[Number(row.dataset.checklistIndex)].phase = menu.value;
        ctx.syncEventWorkbook?.(false);
        ctx.saveState("Đã chuyển giai đoạn");
        ctx.renderApp();
      };
    }
  }

  function renderEventWorkspace(ctx, eventId, activeTab) {
    const { state, me, esc, formatRangeVN, badgeClass, pushUndo, showToast, renderApp } = ctx;
    const { EVENT_STATUSES, PR_STATUSES, createDefaultEventWorkbook } = window.GDG_DATA;

    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) {
      window.location.hash = "#events";
      return;
    }

    const markDraft = () => {
      const workbook = state.eventWorkbooks?.[eventId];
      if (me.role !== "admin" || !workbook) return;
      workbook.planDraft = true;
    };
    const saveState = (message) => {
      markDraft();
      ctx.saveState(message);
    };
    const editContext = { ...ctx, saveState, saveGridLayout: ctx.saveState };

    if (me.role !== "admin" && (ev.lockedForMembers || me.canViewEvents === false)) {
      document.getElementById("app").innerHTML = `
        <div class="lock-panel">
          <img src="assets/club/cat.png" alt="" class="px-art" style="height:56px;margin:0 auto 10px;" />
          <h1 class="page-title" style="font-size:20px;margin-bottom:6px;">${esc(ev.name)}</h1>
          <p style="margin:0 0 18px;color:var(--ink-secondary);font-size:13.5px;">
            Sự kiện đã hoàn tất hoặc đang được Trưởng ban Operation khóa quyền truy cập đối với thành viên.
          </p>
          <a href="#events" class="btn btn-yellow">${ICONS.arrowLeft}<span>← Về Timeline sự kiện</span></a>
        </div>
      `;
      return;
    }

    if (!state.eventWorkbooks) state.eventWorkbooks = {};
    if (!state.eventWorkbooks[ev.id]) {
      state.eventWorkbooks[ev.id] = createDefaultEventWorkbook(ev);
      ctx.saveState();
    }
    const wb = state.eventWorkbooks[ev.id];
    if (ev.status !== "Hoàn thành" && me.role === "admin" &&
        window.GDG_EVENT_PLAN.applyAnniversaryTimeline(ev, wb)) {
      ctx.syncEventWorkbook?.(false);
      ctx.saveState();
    }
    if (!Array.isArray(wb.docs)) wb.docs = [];
    const wbCustomCols = ensureWorkbookCustomCols(wb);
    const onsiteColumns = ev.id === "hk1-40" && wb.masterplanId === "1DuoCpK5rWeEdKOt0PwccsLjWC1mlv2H9byIJl4EPOWc"
      ? ONSITE_MASTERPLAN_COLUMNS : [...ONSITE_MASTERPLAN_COLUMNS, ...ONSITE_EXTRA_COLUMNS];
    const prCustomCols = ensurePrCustomCols(state);

    const eventPlan = window.GDG_EVENT_PLAN;
    const isAdmin = me.role === "admin";
    const referenceDocs = new Map();
    if (isAdmin) {
      wb.docs.filter(eventPlan.isPreviousSeasonDoc).forEach(({ title, url }) => {
        if (url) referenceDocs.set(url, title || "Tài liệu mùa trước");
      });
      [ev.url, ev.driveFolderUrl].filter(eventPlan.isPreviousSeasonLink).forEach((url) => {
        if (!referenceDocs.has(url)) referenceDocs.set(url, `Tài liệu mùa trước — ${ev.name}`);
      });
      eventPlan.getReferenceLinks(ev).forEach(([title, url]) => {
        if (!referenceDocs.has(url)) referenceDocs.set(url, title);
      });
    }
    const validTabs = ["overview", "timeline", "budget", "risks", "checklist", "guests", "onsite"];
    if (isAdmin) validTabs.push("references");
    const tab = validTabs.includes(activeTab) ? activeTab : "overview";
    const checklistPhase = checklistTabs.get(ev.id) || CK_PHASES[0];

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
      onsite: "Thêm ca trực",
      docs: "Thêm link Drive",
      timeline: "Thêm mốc",
      budget: "Thêm khoản chi",
      risks: "Thêm rủi ro",
      checklist: "Thêm đầu việc",
      guests: "Thêm khách mời",
    };
    let tabBody = "";

    if (tab === "overview") {
      tabBody = `
        <div class="sheet-card" style="padding:20px;">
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
                    <label for="dos-date">Ngày bắt đầu</label>
                    <input id="dos-date" type="date" class="cell-input date-pick-inp js-dos-meta" data-field="date" value="${esc(ev.date || "")}" ${me.role === "admin" ? "" : "disabled"} />
                  </div>
                  <div class="dossier-field-box">
                    <label for="dos-end">Ngày kết thúc</label>
                    <input id="dos-end" type="date" class="cell-input date-pick-inp js-dos-meta" data-field="endDate" value="${esc(ev.endDate || "")}" ${me.role === "admin" ? "" : "disabled"} />
                  </div>
                </div>
                <div class="dossier-field-box">
                  <label for="dos-note">Mô tả & Ghi chú điều phối sự kiện</label>
                  <textarea id="dos-note" class="cell-textarea dossier-note-area js-dos-meta" data-field="note" rows="3" placeholder="Ghi chú địa điểm (B1, C7, Hội trường...), mục tiêu và lưu ý vận hành..." ${me.role === "admin" ? "" : "disabled"}>${esc(ev.note || "")}</textarea>
                </div>
              </div>

              <div class="dossier-sub-head">
                <span>ĐẦU VIỆC ĐÃ PHÂN CÔNG (${linkedTasks.length})</span>
              </div>
              <div class="dossier-linked-list">
                ${
                  linkedTasks.length === 0
                    ? `<div class="dossier-muted-empty">Chưa có đầu việc được phân công.</div>`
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
                    <div class="dossier-sticky-title">TIẾN ĐỘ HỒ SƠ</div>
                    <div style="font-size:13px;font-weight:700;margin-top:3px;">
                      Checklist <strong>${ckDone}/${ckTotal} (${ckPct}%)</strong>
                    </div>
                  </div>
                  <img src="assets/club/doc.png" alt="" class="px-art" style="height:34px;width:auto;" />
                </div>
                <div class="progress-mini" style="margin-top:8px;background:#ffffff;"><div class="progress-mini-bar" style="width:${ckPct}%;"></div></div>
              </div>

              <div class="dossier-sub-head" style="margin-top:4px;">PHÂN HỆ TRONG SỔ</div>
              <div class="dossier-summary-cards">
                <a href="#event/${esc(ev.id)}/timeline" class="dos-mod-card dmc-blue">
                  <div class="dmc-num">${wb.timeline.length} mốc</div>
                  <div class="dmc-lbl">Timeline kịch bản →</div>
                </a>
                <a href="#event/${esc(ev.id)}/budget" class="dos-mod-card dmc-yellow">
                  <div class="dmc-num">${formatVnd(totalBudget)}</div>
                  <div class="dmc-lbl">Dự trù / Thu chi →</div>
                </a>
                <a href="#event/${esc(ev.id)}/risks" class="dos-mod-card dmc-red">
                  <div class="dmc-num">${wb.risks.length} mục</div>
                  <div class="dmc-lbl">Quản trị Rủi ro →</div>
                </a>
                <a href="#event/${esc(ev.id)}/checklist" class="dos-mod-card dmc-green">
                  <div class="dmc-num">${ckDone}/${ckTotal}</div>
                  <div class="dmc-lbl">Checklist (${ckPct}%) →</div>
                </a>
                <a href="#event/${esc(ev.id)}/guests" class="dos-mod-card dmc-red" style="grid-column:1 / -1;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <div>
                      <div class="dmc-num">${eventPartners.length} khách mời / đối tác</div>
                      <div class="dmc-lbl">BGK, Diễn giả &amp; Mentor →</div>
                    </div>
                    <img src="assets/club/files.png" alt="" class="px-art" style="height:28px;width:auto;" />
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (tab === "references") {
      tabBody = `
        <div class="dossier-docs-mini-list">
          ${Array.from(referenceDocs, ([url, title]) => `
            <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="gw-doc-mini-row">
              <strong style="flex:1;min-width:0;overflow-wrap:anywhere;">${esc(title)}</strong>
              <span class="gw-open-cta">Mở ↗</span>
            </a>
          `).join("")}
        </div>
      `;
    } else if (tab === "timeline") {
      tabBody = `
        <div class="sheet-plain-meta">Timeline &amp; Run-of-Show · <strong>${wb.timeline.length} mốc chương trình</strong></div>
        <div class="sheet-card">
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
                            <input type="text" inputmode="numeric" maxlength="5" autocomplete="off" class="time-pick-inp js-tl-time" data-idx="${idx}" data-part="start" value="${esc(tr.start)}" title="Giờ bắt đầu" ${canEdit ? "" : "disabled"} />
                            <span class="time-sep">–</span>
                            <input type="text" inputmode="numeric" maxlength="5" autocomplete="off" class="time-pick-inp js-tl-time" data-idx="${idx}" data-part="end" value="${esc(tr.end)}" title="Giờ kết thúc" ${canEdit ? "" : "disabled"} />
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
                          ${renderRowDocAndOutputCell(esc, "tl", idx, row, canEdit, me.role === "admin")}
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
        <div class="sheet-plain-meta">
          <span>Dự trù: <strong id="budget-total-est">${formatVnd(totalBudget)}</strong></span>
          <span class="sheet-meta-sep">·</span>
          <span>Thực chi: <strong id="budget-total-act">${formatVnd(totalActual)}</strong></span>
          <span class="sheet-meta-sep">·</span>
          <span>Còn lại: <strong id="budget-total-diff">${formatVnd(totalBudget - totalActual)}</strong></span>
        </div>
        <div class="sheet-card">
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
                          ${renderRowDocAndOutputCell(esc, "bg", idx, row, canEdit, me.role === "admin")}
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
        <div class="sheet-plain-meta">Quản trị rủi ro · <strong>${wb.risks.length} tình huống</strong></div>
        <div class="sheet-card">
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
                  <th style="min-width:128px;">File / KQ</th>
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
                      </td>
                      <td>${renderRowDocAndOutputCell(esc, "rk", idx, row, canEdit, me.role === "admin")}</td>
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
    } else if (tab === "onsite") {
      const rows = wb.onsite || [];
      const editable = isAdmin ? "" : "disabled";
      const customCols = wbCustomCols.onsite || [];
      const onsiteCell = (row, idx, field, label) => {
        if (field === "owner") return `<td><button type="button" class="mp-trigger-btn js-mp-trigger"
          data-kind="onsite" data-dept="Event" data-idx="${idx}" aria-label="Chọn PIC" ${editable}>
          ${renderAssigneeTriggerChips(esc, state, row.owner, !isAdmin)}
        </button></td>`;
        if (field === "date") return `<td><input type="date" class="cell-input js-onsite-field" data-field="date"
          value="${esc(row.date || "")}" aria-label="Ngày trực" ${editable} /></td>`;
        return `<td><textarea class="cell-textarea js-onsite-field" data-field="${field}" aria-label="${label}"
          rows="1" ${editable}>${esc(onsiteValue(row, field))}</textarea></td>`;
      };
      tabBody = `
        <div class="sheet-plain-meta">Phân công nhân sự on-site · <strong>${rows.length} vị trí / ca</strong></div>
        <div class="sheet-card">
          <div class="sheet-scroll">
            <table class="sheet-table sheet-wrap-table" aria-label="Phân công nhân sự on-site">
              <thead><tr>
                ${onsiteColumns.map(([, label]) => `<th scope="col">${label}</th>`).join("")}
                ${renderCustomColHeaders(esc, customCols, isAdmin)}
                ${isAdmin ? '<th scope="col" aria-label="Thao tác"></th>' : ""}
              </tr></thead>
              <tbody>
                ${rows.length ? rows.map((row, idx) => `<tr data-onsite-index="${idx}">
                  ${onsiteColumns.map(([field, label]) => onsiteCell(row, idx, field, label)).join("")}
                  ${renderCustomColCells(esc, state, customCols, row, idx, isAdmin)}
                  ${isAdmin ? `<td class="row-del-cell"><button type="button" class="row-del-btn js-onsite-delete"
                    aria-label="Xóa ca trực">${ICONS.close}</button></td>` : ""}
                </tr>`).join("") : `<tr><td colspan="${onsiteColumns.length + customCols.length + Number(isAdmin) + 1}" class="ck-phase-empty">Chưa có ca trực.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (tab === "checklist") {
      const phaseRows = wb.checklist.map((row, idx) => ({ row, idx }))
        .filter(({ row }) => getChecklistPhase(row) === checklistPhase);
      const doneInPhase = phaseRows.filter(({ row }) => row.done).length;
      tabBody = `
        <nav class="ck-phase-tabs" aria-label="Giai đoạn checklist">
          ${CK_PHASES.map((phase, index) =>
            `<button type="button" class="ck-phase-tab" data-phase-color="${index}" data-checklist-phase="${index}" aria-pressed="${phase === checklistPhase}"><span>${phase}</span></button>`
          ).join("")}
        </nav>
        <div class="sheet-plain-meta">Đã xong <strong>${doneInPhase}/${phaseRows.length}</strong></div>
        <div class="sheet-card">
          <div class="sheet-scroll">
            <table id="event-checklist-table" class="sheet-table sheet-wrap-table">
              <thead>
                <tr>
                  <th style="width:50px;text-align:center;">Xong</th>
                  <th style="min-width:210px;">Đầu việc chuẩn bị</th>
                  <th style="min-width:148px;">Số lượng / Quy cách</th>
                  <th style="width:108px;">Ưu tiên</th>
                  <th style="width:106px;">Mảng</th>
                  <th style="min-width:172px;">Phụ trách (Giao việc)</th>
                  <th style="min-width:126px;">File làm / KQ</th>
                  <th style="width:138px;">Hạn chót</th>
                  <th style="min-width:150px;">Ghi chú</th>
                  ${renderCustomColHeaders(esc, wbCustomCols.checklist, canEdit)}
                  ${canEdit ? `<th class="ck-grid-end"><button type="button" class="ck-col-add-end" aria-label="Thêm cột" title="Thêm cột">+</button></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${phaseRows.length ? "" : `<tr><td colspan="${GRID_COLUMNS.checklist.length + wbCustomCols.checklist.length + Number(canEdit) + 1}" class="ck-phase-empty">Chưa có đầu việc trong giai đoạn này.</td></tr>`}
                ${phaseRows
                  .map(({ row, idx }) => {
                    const deptDefault = ["Event", "HR", "PR", "Inno"].includes(row.team) ? row.team : "Event";
                    const curPrio = row.priority || "Trung bình";
                    return `
                      <tr data-checklist-index="${idx}" class="${row.done ? "row-is-done" : ""}">
                        <td class="tick-cell"><input type="checkbox" class="tick-box js-ck-toggle" data-idx="${idx}" ${row.done ? "checked" : ""} ${canEdit ? "" : "disabled"} /></td>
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
                          ${renderRowDocAndOutputCell(esc, "ck", idx, row, canEdit, me.role === "admin")}
                        </td>
                        <td><input type="date" class="cell-input date-pick-inp js-ck-cell" data-idx="${idx}" data-field="due" value="${esc(row.due)}" ${canEdit ? "" : "disabled"} /></td>
                        <td><textarea class="cell-textarea js-ck-cell" data-idx="${idx}" data-field="note" rows="1" placeholder="—" ${canEdit ? "" : "disabled"}>${esc(row.note)}</textarea></td>
                        ${renderCustomColCells(esc, state, wbCustomCols.checklist, row, idx, canEdit)}
                        ${canEdit ? `<td class="row-del-cell ck-row-actions">
                          <select class="ck-row-move" aria-label="Chuyển giai đoạn" title="Chuyển giai đoạn">
                            <option value="">↗</option>
                            ${CK_PHASES.filter((phase) => phase !== checklistPhase).map((phase) => `<option value="${phase}">${phase}</option>`).join("")}
                          </select>
                          <button type="button" class="row-del-btn js-del-ck" data-idx="${idx}" title="Xóa mục" aria-label="Xóa">${ICONS.close}</button>
                        </td>` : ""}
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
        <div class="sheet-plain-meta">Khách mời · Diễn giả · BGK · Đối tác · <strong>${eventPartners.length} đơn vị / cá nhân</strong></div>
        <div class="sheet-card">
          <div class="sheet-scroll">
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
                      ${eventPartners.length ? "" : `<tr><td colspan="${GRID_COLUMNS.guests.length + prCustomCols.length + Number(canEdit) + 1}">Chưa có khách mời.</td></tr>`}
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
                              ${renderRowDocAndOutputCell(esc, "pr", p.id, p, canEdit, me.role === "admin")}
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
                </div>
        </div>
      `;
    }

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <section class="open-dossier-shell ${GRID_COLUMNS[tab] || tab === "onsite" ? "event-wide-dossier" : ""}" aria-label="Sổ Hồ Sơ Sự Kiện">
        <div class="open-dossier-header">
          <div class="dossier-head-left">
            <a href="#events" class="btn btn-subtle btn-sm">
              <span>← Về Timeline sự kiện</span>
            </a>
            <div class="dossier-title-block">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h1 class="page-title" style="margin:0;">${esc(ev.name)}</h1>
                <span class="date-tag">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                ${ev.lockedForMembers ? `<span class="badge badge-neutral">${ICONS.lock}<span>Đang khóa TV</span></span>` : ""}
                ${me.role === "admin" && ev.status !== "Hủy" ? `<span class="badge badge-neutral">
                  ${wb.masterplanImportedAt
                    ? `Lấy từ Masterplan lúc ${esc(new Date(wb.masterplanImportedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }))}`
                    : ev.lockedForMembers ? "Masterplan chờ mở khóa Event" : "Masterplan tự đồng bộ"}
                </span>` : ""}
              </div>
            </div>
          </div>

          <div class="dossier-head-right">
            ${me.role === "admin" && ev.status !== "Hủy" ? `<button type="button" id="ev-confirm-plan" class="btn btn-green btn-sm">Xác nhận kế hoạch</button>
              <button type="button" id="ev-send-assignments" class="btn btn-subtle btn-sm">Gửi thông báo giao việc</button>` : ""}
            ${me.role === "admin" && !wb.referencePlanAdded && ev.status !== "Hoàn thành" ? '<button type="button" id="ev-apply-reference-plan" class="btn btn-yellow btn-sm">Tạo kế hoạch từ mẫu mùa trước</button>' : ""}

            ${
              me.role === "admin"
                ? `<select id="dossier-status-select" class="select-clean ${statusSelectTone(ev.status)}" aria-label="Đổi trạng thái sự kiện">
                     ${EVENT_STATUSES.map((st) => `<option value="${esc(st)}" ${ev.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
                   </select>`
                : `<span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>`
            }
            ${me.role === "admin" && ev.status !== "Hủy" && window.GDG_MASTERPLAN_IMPORT.fileIdFor(ev, wb)
              ? '<button type="button" id="ev-import-masterplan" class="btn btn-yellow btn-sm" title="Đọc file Google Sheet và cập nhật lên web, có xem trước">Lấy từ Masterplan</button>'
              : ""}
            ${me.role === "admin" && /^[A-Za-z0-9_-]{20,}$/.test(wb.masterplanId || "")
              ? `<a href="https://docs.google.com/spreadsheets/d/${esc(wb.masterplanId)}/edit" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm">Masterplan ${ICONS.external}</a>`
              : ""}
            ${
              me.role === "admin"
                ? `<button type="button" class="btn btn-sm js-edit-event" data-event-id="${esc(ev.id)}">${ICONS.settings}<span>Sửa & Phân quyền</span></button>`
                : ""
            }
          </div>
        </div>

        <div class="dossier-index-bar">
          <nav class="folder-tab-strip" style="margin-top:0;" aria-label="Phân hệ trong Sổ Hồ Sơ">
            <a href="#event/${esc(ev.id)}/overview" class="diecut-tab tab-c-yellow ${tab === "overview" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">1. Tổng quan</a>
            <a href="#event/${esc(ev.id)}/timeline" class="diecut-tab tab-c-blue ${tab === "timeline" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">2. Timeline (${wb.timeline.length})</a>
            <a href="#event/${esc(ev.id)}/budget" class="diecut-tab tab-c-yellow ${tab === "budget" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">3. Dự trù / Thu chi</a>
            <a href="#event/${esc(ev.id)}/risks" class="diecut-tab tab-c-red ${tab === "risks" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">4. Rủi ro (${wb.risks.length})</a>
            <a href="#event/${esc(ev.id)}/checklist" class="diecut-tab tab-c-green ${tab === "checklist" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">5. Checklist (${ckDone}/${ckTotal})</a>
            <a href="#event/${esc(ev.id)}/guests" class="diecut-tab tab-c-red ${tab === "guests" ? "is-active" : ""}" style="display:inline-flex;align-items:center;">6. Khách mời (${eventPartners.length})</a>
            <a href="#event/${esc(ev.id)}/onsite" class="diecut-tab tab-c-blue ${tab === "onsite" ? "is-active" : ""}">Phân công on-site (${wb.onsite?.length || 0})</a>
            ${isAdmin ? `<a href="#event/${esc(ev.id)}/references" class="diecut-tab tab-c-blue ${tab === "references" ? "is-active" : ""}">Tài liệu tham khảo (${referenceDocs.size})</a>` : ""}
          </nav>

        </div>

        <div class="dossier-clean-body">
          ${tabBody}
        </div>
      </section>
    `;

    if (tab === "checklist") {
      appEl.querySelectorAll("[data-checklist-phase]").forEach((button) => {
        button.onclick = () => {
          checklistTabs.set(ev.id, CK_PHASES[Number(button.dataset.checklistPhase)] || CK_PHASES[0]);
          renderApp();
          appEl.querySelector('[data-checklist-phase][aria-pressed="true"]')?.focus();
        };
      });
    }

    bindAutoGrowTextareas(appEl);

    document.getElementById("ev-confirm-plan")?.addEventListener("click", () => {
      ctx.confirmEventPlan(ev.id);
    });
    document.getElementById("ev-import-masterplan")?.addEventListener("click", (e) => {
      window.GDG_MASTERPLAN_IMPORT.run(ctx, ev.id, e.currentTarget);
    });
    document.getElementById("ev-send-assignments")?.addEventListener("click", () => {
      ctx.sendEventAssignments(ev.id);
    });

    const triggerWorkbookSync = (notifyNewAssignees) => {
      markDraft();
      if (typeof ctx.syncEventWorkbook === "function") {
        ctx.syncEventWorkbook(Boolean(notifyNewAssignees));
      }
    };

    if (tab === "onsite" && isAdmin) {
      appEl.querySelectorAll(".js-onsite-field").forEach((field) => {
        field.addEventListener("change", () => {
          wb.onsite[Number(field.closest("tr").dataset.onsiteIndex)][field.dataset.field] = field.value;
          triggerWorkbookSync(false);
          saveState("Đã lưu ca trực");
        });
      });
      appEl.querySelectorAll(".js-onsite-delete").forEach((button) => {
        button.addEventListener("click", () => {
          pushUndo("Đã xóa ca trực");
          wb.onsite.splice(Number(button.closest("tr").dataset.onsiteIndex), 1);
          triggerWorkbookSync(false);
          saveState();
          renderApp();
        });
      });
    }

    document.getElementById("ev-apply-reference-plan")?.addEventListener("click", () => {
      if (me.role !== "admin") return;
      pushUndo("Tạo kế hoạch từ mẫu mùa trước");
      const count = window.GDG_EVENT_PLAN.applyPlan(ev, wb);
      triggerWorkbookSync(false);
      saveState(`Đã thêm ${count} dòng kế hoạch và tài liệu tham khảo`);
      renderApp();
    });

    const openDraftMemberPicker = (anchor, draftState, escape, dept, current, onChange, options) =>
      openInlineMemberPopover(anchor, draftState, escape, dept, current, onChange, { ...options, saveAsDraft: true });

    // Bind Inline Multi-Member Picker Buttons across Docs, Timeline, Budget, Risks, Checklist & Guests!
    appEl.querySelectorAll(".js-mp-trigger").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const kind = btn.dataset.kind;
        const idx = Number(btn.dataset.idx);
        const dept = "all";

        if (kind === "tl") {
          openDraftMemberPicker(btn, state, esc, dept, wb.timeline[idx].owner, (nextVal) => {
            wb.timeline[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã chọn người cho mốc Timeline: ${nextVal}` : "Đã gỡ phân công Timeline");
          });
        } else if (kind === "tl_sup") {
          openDraftMemberPicker(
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
          openDraftMemberPicker(btn, state, esc, dept, wb.budget[idx].owner, (nextVal) => {
            wb.budget[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false, "+ Người đi mua");
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã chọn người cho khoản dự trù: ${nextVal}` : "Đã gỡ phân công Dự trù");
          });
        } else if (kind === "bg_payer") {
          openDraftMemberPicker(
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
          openDraftMemberPicker(btn, state, esc, dept, wb.risks[idx].owner, (nextVal) => {
            wb.risks[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã chọn người trực rủi ro: ${nextVal}` : "Đã gỡ phân công Rủi ro");
          });
        } else if (kind === "onsite") {
          const row = wb.onsite[idx];
          openDraftMemberPicker(btn, state, esc, dept, row.owner, (nextVal) => {
            row.owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(false);
            saveState("Đã lưu người trực");
          });
        } else if (kind === "ck") {
          openDraftMemberPicker(btn, state, esc, dept, wb.checklist[idx].owner, (nextVal) => {
            wb.checklist[idx].owner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã chọn người cho checklist: ${nextVal}` : "Đã gỡ phân công Checklist");
          });
        } else if (kind === "pr") {
          const pObj = state.prPartners.find((p) => p.id === btn.dataset.pid);
          if (!pObj) return;
          openDraftMemberPicker(btn, state, esc, "all", pObj.prOwner, (nextVal) => {
            pObj.prOwner = nextVal;
            btn.innerHTML = renderAssigneeTriggerChips(esc, state, nextVal, false);
            triggerWorkbookSync(true);
            saveState(nextVal ? `Đã chọn PR phụ trách: ${nextVal}` : "Đã gỡ PR phụ trách");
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
            : kind === "rk"
            ? wb.risks[idx]
            : kind === "pr"
            ? state.prPartners.find((p) => p.id === ref)
            : null;
        if (!targetRow) return;
        openInlineDocLinkPopover(btn, wb, state, esc, targetRow, me.role === "admin", (files, message) => {
          pushUndo(message);
          targetRow.attachments = files;
          targetRow.docUrl = files[0]?.url || "";
          triggerWorkbookSync(false);
          saveState(message);
          renderApp();
        });
      });
    });

    // Bind Dual Time-Slot Pickers (`Khung giờ`) in Timeline!
    appEl.querySelectorAll(".js-tl-time").forEach((inp) => {
      inp.addEventListener("change", () => {
        const idx = Number(inp.dataset.idx);
        const rowTr = inp.closest(".time-slot-widget");
        const raw = inp.value.trim();
        const match = /^(\d{1,2}):?(\d{2})$/.exec(raw);
        if (raw && (!match || Number(match[1]) > 23 || Number(match[2]) > 59)) {
          inp.value = parseTimeSlotRange(wb.timeline[idx].time)[inp.dataset.part];
          showToast("Nhập giờ dạng 18:30 hoặc 1830.");
          return;
        }
        inp.value = match ? `${match[1].padStart(2, "0")}:${match[2]}` : "";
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
        if (f === "date" || f === "location") queueMicrotask(() => { if (el.isConnected) renderApp(); });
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
      onsite: { title: "Phân công on-site", cols: wbCustomCols.onsite ||= [], getRow: (k) => wb.onsite?.[Number(k)] },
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
      bindCustomColControls(appEl, editContext, activeCustomSpec.cols, activeCustomSpec.getRow);

    }

    function addRow(afterId) {
      if (tab === "guests") {
        openPrPartnerModal(ctx, null, ev.id, { afterId, append: true });
        return;
      }
      if (tab === "onsite") {
        (wb.onsite ||= []).push({ id: crypto.randomUUID(), date: ev.date || "", title: "", qty: "", owner: "", manager: "" });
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
          phase: checklistPhase || CK_PHASES[0],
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
      const list = wb[tab];
      const row = list.at(-1);
      const anchor = afterId ? list.findIndex((item) => item.id === afterId) : -1;
      if (anchor >= 0) {
        list.pop();
        list.splice(anchor + 1, 0, row);
      }
      saveState("Đã thêm dòng mới");
      renderApp();
      const newRow = [...appEl.querySelectorAll("[data-event-grid-row]")].find((element) => element.dataset.eventGridRow === row.id);
      const titleField = tab === "checklist" ? newRow?.querySelector('[data-field="title"]') : newRow?.querySelector("textarea.cell-textarea");
      titleField?.focus();
    }

    const gridColumns = tab === "onsite" ? onsiteColumns.map(([id, , width]) => [id, width]) : GRID_COLUMNS[tab];
    if (gridColumns) {
      bindEventGrid(appEl, editContext, wb, {
        tab, event: ev, columns: gridColumns, customCols: activeCustomSpec.cols,
        rows: tab === "guests" ? eventPartners : wb[tab] || [],
        canEdit: tab === "onsite" ? isAdmin : canEdit, addLabel: addLabelMap[tab], addRow,
      });
    }

    const exportBtn = document.getElementById("ev-export-csv");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const visibleFile = (url) => me.role === "admin" || !window.GDG_EVENT_PLAN.isPreviousSeasonLink(url) ? url || "" : "";
        const ccHeaders = (cols) => (cols || []).map((c) => c.label);
        const ccVals = (cols, r) =>
          (cols || []).map((c) => {
            const v = r && r.custom && r.custom[c.id];
            return c.type === "checkbox" ? (v ? "TRUE" : "FALSE") : v != null ? v : "";
          });
        if (tab === "onsite") {
          downloadCsv(`${ev.id}-onsite.csv`, [
            ["STT", ...onsiteColumns.map(([, label]) => label), ...ccHeaders(wbCustomCols.onsite)],
            ...(wb.onsite || []).map((row, index) => [
              index + 1, ...onsiteColumns.map(([field]) => onsiteValue(row, field)), ...ccVals(wbCustomCols.onsite, row),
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
              visibleFile(r.docUrl),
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
              r.outputUrl || visibleFile(r.docUrl),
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
              visibleFile(p.docUrl),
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
