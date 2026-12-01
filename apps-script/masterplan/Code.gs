const MASTERPLAN_SOURCE_PROJECT = "gdg-hust-operation";
const MASTERPLAN_GEN6_FOLDER = "1Qm6inoI-8UG-RBT2ASxG2gi3eB5E9sqA";
const MANAGED_TABS = {
  timeline: ["Timeline", [
    ["date", "Ngày"], ["time", "Khung giờ"], ["location", "Địa điểm"],
    ["item", "Hoạt động"], ["props", "Đạo cụ / Kỹ thuật"], ["team", "Ban"],
    ["owner", "Phụ trách"], ["supportOwner", "Hỗ trợ"], ["docUrl", "File làm"],
    ["outputUrl", "Kết quả"], ["status", "Trạng thái"], ["note", "Ghi chú"],
  ]],
  budget: ["Dự trù & Thu chi", [
    ["item", "Khoản mục"], ["category", "Nhóm"], ["unit", "ĐVT"], ["qty", "Số lượng"],
    ["unitPrice", "Đơn giá"], ["lineTotal", "Dự trù"], ["actual", "Thực chi"],
    ["vendor", "Nguồn hàng"], ["owner", "Phụ trách"], ["payer", "Người chi"],
    ["due", "Hạn mua"], ["docUrl", "Chứng từ"], ["outputUrl", "Kết quả"],
    ["status", "Trạng thái"],
  ]],
  risks: ["Rủi ro", [
    ["area", "Khâu"], ["risk", "Rủi ro"], ["likelihood", "Khả năng"], ["level", "Ảnh hưởng"],
    ["prevention", "Phòng ngừa"], ["planB", "Phương án B"], ["owner", "Người trực"],
    ["due", "Hạn rà soát"], ["docUrl", "File làm"], ["outputUrl", "Kết quả"], ["status", "Trạng thái"], ["note", "Ghi chú"],
  ]],
  checklist: ["Checklist", [
    ["phase", "Giai đoạn"], ["done", "Hoàn tất"], ["title", "Đầu việc"], ["spec", "Quy cách"],
    ["team", "Ban"], ["owner", "Phụ trách"], ["priority", "Ưu tiên"], ["due", "Hạn"],
    ["docUrl", "File làm"], ["outputUrl", "Kết quả"], ["taskStatus", "Trạng thái"],
    ["note", "Ghi chú"],
  ]],
  guests: ["Khách mời", [
    ["name", "Khách mời / đơn vị"], ["role", "Vai trò"], ["org", "Tổ chức"],
    ["prOwner", "PR phụ trách"], ["hospitality", "Đón tiếp"],
    ["docUrl", "Thư mời"], ["status", "Trạng thái"], ["note", "Ghi chú"],
  ]],
  docs: ["Tài liệu", [
    ["title", "Tài liệu"], ["category", "Nhóm"], ["team", "Ban"], ["owner", "Phụ trách"],
    ["due", "Hạn"], ["url", "Đường dẫn"], ["note", "Ghi chú"],
  ]],
};

function syncMasterplans() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    const settings = PropertiesService.getScriptProperties();
    const folder = getOutputFolder(settings);
    const source = readSource();
    const configured = settings.getProperty("MASTERPLAN_EVENT_IDS") || "*";
    const allowed = new Set(configured.split(",").map((id) => id.trim()).filter(Boolean));
    const failures = [];
    const eligible = source.events.filter((event) =>
      !event.lockedForMembers && event.status !== "Hủy" && (allowed.has("*") || allowed.has(event.id)));
    const resumeAt = settings.getProperty("MASTERPLAN_NEXT_EVENT");
    const startIndex = Math.max(0, eligible.findIndex((event) => event.id === resumeAt));
    const started = Date.now();
    let processed = 0;
    for (; processed < eligible.length; processed++) {
      if (Date.now() - started > 45000) break;
      const event = eligible[(startIndex + processed) % eligible.length];
      const workbook = source.eventWorkbooks[event.id] || {};
      try {
        syncEventMasterplan(settings, folder, event, workbook, source);
      } catch (error) {
        failures.push(`${event.id}: ${error.message}`);
      }
    }
    if (eligible.length && processed < eligible.length) {
      settings.setProperty("MASTERPLAN_NEXT_EVENT", eligible[(startIndex + processed) % eligible.length].id);
    } else if (resumeAt) {
      settings.deleteProperty("MASTERPLAN_NEXT_EVENT");
    }
    if (failures.length) throw new Error(failures.join("\n"));
  } finally {
    lock.releaseLock();
  }
}

function installMasterplanSync() {
  // The first run checks source access and writes the workbooks before scheduling.
  syncMasterplans();
  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "syncMasterplans")) {
    ScriptApp.newTrigger("syncMasterplans").timeBased().everyMinutes(1).create();
  }
}

function getOutputFolder(settings) {
  const id = settings.getProperty("MASTERPLAN_FOLDER_ID") || MASTERPLAN_GEN6_FOLDER;
  const folder = DriveApp.getFolderById(id);
  if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE) {
    throw new Error("Thư mục Masterplan phải giới hạn ở những tài khoản được chia sẻ.");
  }
  return folder;
}

function googleRequest(url, method, body) {
  const options = {
    method,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true,
  };
  if (body !== undefined) {
    options.contentType = "application/json";
    options.payload = JSON.stringify(body);
  }
  const res = UrlFetchApp.fetch(url, options);
  if (res.getResponseCode() < 200 || res.getResponseCode() >= 300) {
    throw new Error(`Google API trả về HTTP ${res.getResponseCode()}.`);
  }
  return JSON.parse(res.getContentText());
}

function readSource() {
  const root = `projects/${MASTERPLAN_SOURCE_PROJECT}/databases/(default)/documents`;
  const names = ["events", "eventWorkbooks", "prPartners", "meta"];
  const result = googleRequest(`https://firestore.googleapis.com/v1/${root}:batchGet`, "post", {
    documents: names.map((name) => `${root}/op_slices/${name}`),
    mask: { fieldPaths: ["json"] },
  });
  const slices = Object.fromEntries(result.filter((entry) => entry.found).map(({ found }) =>
    [found.name.split("/").pop(), JSON.parse(found.fields.json.stringValue)]));
  if (!Array.isArray(slices.events) || !slices.eventWorkbooks || !Array.isArray(slices.prPartners)) {
    throw new Error("Thiếu dữ liệu sự kiện, hồ sơ hoặc khách mời từ Firestore. Giữ nguyên bản Sheets hiện có.");
  }
  const versions = Object.fromEntries(result.filter((entry) => entry.found).map(({ found }) => [found.name.split("/").pop(), found.updateTime]));
  return { ...slices, versions, root, guestColumns: slices.meta?.adminLinks?.prCustomCols || [] };
}

// Reference IDs are linked by src/core/event-plan.js and stay out of shared exports.
const PREVIOUS_SEASON_FILES = new Set([
  "1-hJFHZ7TLkKxBOaZKxao-ZBRljiTF10d772wru2Sfyw",
  "15VkFkPAeKiYJfnqkg3kHRMh__TSfaUbWLUsKBTarfkM",
  "17KXBhTVELB741ke2vikNSjHp-Bznqxk4",
  "1G8-s__RM8Dadlut3WpZ-kmIqjj0tIHmSkt2qXujGqcw",
  "1RtJl8jdE2Y5f7dR_0v1P_YIugfPbmO-J",
  "1Vle20RraBCc01lX2UViSdtG8GImUjdTi-y5dAsK-v3I",
  "1hOBqZ9Sond0Z2UKgbI5-zeYtH8K-qnxJ",
  "1lo0zESBqQhuxGHJCbnaWuxOfg_Ratzo8uTKAyWXqjQI",
  "1lvFjGwAU0U8fPvhnViitOX-5odW86CZkfkCtIl9lAFU",
]);
function isPreviousSeasonFile(url) {
  return PREVIOUS_SEASON_FILES.has(String(url || "").match(/\/(?:d|folders)\/([a-zA-Z0-9_-]+)/)?.[1]);
}

function modelMasterplan(event, workbook, partners, guestColumns = [], syncedAt = "", tracked = false) {
  const visibleDocs = (workbook.docs || []).filter((row) => row.visibility !== "admin" && !row.referenceOnly && !isPreviousSeasonFile(row.url));
  const tabs = {
    "Tổng quan": [
      ["Thông tin", "Nội dung"], ["Sự kiện", event.name], ["Ngày bắt đầu", event.date || ""],
      ["Ngày kết thúc", event.endDate || event.date || ""], ["Trạng thái", event.status || ""],
      ["Mở hồ sơ trên web", `https://gdg-hust.web.app/#event/${encodeURIComponent(event.id)}/overview`],
      ["Cập nhật từ web", syncedAt],
    ],
  };
  for (const [section, [title, standard]] of Object.entries(MANAGED_TABS)) {
    const custom = section === "guests" ? guestColumns : workbook.customCols?.[section] || [];
    const columns = [...standard, ...custom.map((c) => [`custom:${c.id}`, c.label])];
    const rows = section === "guests" ? partners.filter((p) => p.eventId === event.id) :
      section === "docs" ? visibleDocs : workbook[section] || [];
    if (tracked) columns.push(["syncId", SYNC_ROW_HEADER]);
    const format = (list) => [columns.map(([, label]) => label), ...list.map((row) =>
      columns.map(([key]) => {
        if (key === "syncId") return row.id || "";
        if (key.startsWith("custom:")) return row.custom?.[key.slice(7)] ?? "";
        if (key === "docUrl") {
          const linked = Array.isArray(row.attachments) ? row.attachments.map((file) => file?.url) : [];
          return [...new Set([row.docUrl, ...linked].filter((url) => url && !isPreviousSeasonFile(url)))].join("\n");
        }
        if (key === "outputUrl" && isPreviousSeasonFile(row.outputUrl)) return "";
        if (key === "phase") return row.phase || "Trước sự kiện";
        if (key === "date") return row.date || event.date || "";
        if (key === "lineTotal") return (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
        return row[key] ?? "";
      }))];
    if (section === "checklist") {
      const phases = ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện"];
      const grouped = phases.flatMap((phase) => rows.filter((row) => (row.phase || phases[0]) === phase));
      tabs[title] = format([...grouped, ...rows.filter((row) => row.phase && !phases.includes(row.phase))]);
    } else {
      tabs[title] = format(rows);
    }
  }
  return tabs;
}

function isWithinMasterplanFolder(file, rootId) {
  const paths = [file];
  const visited = new Set();
  while (paths.length) {
    const parents = paths.pop().getParents();
    while (parents.hasNext()) {
      const parent = parents.next();
      const id = parent.getId();
      if (visited.has(id) || parent.getSharingAccess() !== DriveApp.Access.PRIVATE) continue;
      if (id === rootId) return true;
      visited.add(id);
      paths.push(parent);
    }
  }
  return false;
}

function masterplanCreationFolder(root, event) {
  const link = String(event.driveFolderUrl || "").trim();
  const match = /^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)(?:[/?#]|$)/i.exec(link);
  if (!match || match[1] === root.getId()) return root;
  try {
    const folder = DriveApp.getFolderById(match[1]);
    if (!folder.isTrashed() && folder.getSharingAccess() === DriveApp.Access.PRIVATE &&
        isWithinMasterplanFolder(folder, root.getId())) return folder;
  } catch (_error) {
    console.warn(`${event.id}: Không mở được thư mục Event, tạo Masterplan ở thư mục Gen 06.`);
    return root;
  }
  console.warn(`${event.id}: Thư mục Event nằm ngoài Gen 06 hoặc có chia sẻ rộng, tạo Masterplan ở thư mục Gen 06.`);
  return root;
}

function findExistingMasterplan(root, title, marker) {
  const matches = DriveApp.getFilesByName(title);
  while (matches.hasNext()) {
    const file = matches.next();
    if (!file.isTrashed() && file.getDescription() === marker &&
        file.getSharingAccess() === DriveApp.Access.PRIVATE &&
        isWithinMasterplanFolder(file, root.getId())) return file;
  }
  return null;
}

function syncEventMasterplan(settings, folder, event, workbook, source) {
  const syncKey = "MASTERPLAN_EVENT_" + event.id;
  const state = JSON.parse(settings.getProperty(syncKey) || "{}");
  const marker = "GDG-HUST source event " + event.id;
  const title = event.name + " · Masterplan Gen 6";
  let file;
  if (state.id) {
    file = DriveApp.getFileById(state.id);
    if (file.isTrashed() || file.getDescription() !== marker) throw new Error("File đích đã đổi hoặc không còn khả dụng.");
    if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) throw new Error("File đích có quyền chia sẻ rộng.");
  } else {
    file = findExistingMasterplan(folder, title, marker);
    if (!file) {
      const spreadsheet = SpreadsheetApp.create(title);
      file = DriveApp.getFileById(spreadsheet.getId());
      file.setDescription(marker);
      // Record the file before moving or writing so retries reuse it.
      settings.setProperty(syncKey, JSON.stringify({ id: file.getId() }));
    }
  }
  if (!isWithinMasterplanFolder(file, folder.getId())) {
    if (state.digest) throw new Error("File đích nằm ngoài thư mục Gen 6 và các thư mục con được phép.");
    file.moveTo(masterplanCreationFolder(folder, event));
  }
  if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) throw new Error("File đích có quyền chia sẻ rộng.");
  if (state.digest) registerMasterplanLink(source, event.id, file.getId());
  const model = modelMasterplan(event, workbook, source.prPartners, source.guestColumns, "", true);
  const sourceDigest = modelDigest(model, workbook.planPublishedAt);
  const modifiedAt = file.getLastUpdated().getTime();
  if (state.digest === sourceDigest && state.fileModifiedAt === modifiedAt &&
      Date.now() - (state.checkedAt || 0) < 15 * 60000 && file.getName() === title) return;

  const book = SpreadsheetApp.openById(file.getId());
  const baseline = loadSyncBaseline(source.root, event.id);
  const observed = readTrackedSheets(book, baseline?.model || model);
  if (!baseline && state.digest) backupUntrackedSheets(book);
  const result = baseline
    ? compareSyncCells(baseline.model, model, observed, event, workbook, source)
    : { changes: [], conflicts: [] };
  if (result.conflicts.length) {
    showSyncStatus(book, result.conflicts);
    return;
  }
  if (result.changes.length) {
    const fresh = readSource();
    if (fresh.versions.events !== source.versions.events ||
        fresh.versions.eventWorkbooks !== source.versions.eventWorkbooks ||
        fresh.versions.prPartners !== source.versions.prPartners) {
      showSyncStatus(book, ["Web vừa có chỉnh sửa mới. Hệ thống sẽ thử lại ở lượt tiếp theo."]);
      return;
    }
    applySheetChanges(result.changes, workbook, source, event.id);
    writeSheetChangesToWeb(source, event.id, result.changes);
  }
  const finalModel = result.changes.length
    ? modelMasterplan(event, workbook, source.prPartners, source.guestColumns, "", true) : model;
  const digest = result.changes.length ? modelDigest(finalModel, workbook.planPublishedAt) : sourceDigest;
  if (baseline && !result.changes.length && state.digest === digest && file.getName() === title &&
      trackedSheetsEqual(finalModel, observed)) {
    showSyncStatus(book, []);
    SpreadsheetApp.flush();
    settings.setProperty(syncKey, JSON.stringify({
      ...state, fileModifiedAt: file.getLastUpdated().getTime(), checkedAt: Date.now(),
    }));
    return;
  }
  if (baseline && !trackedSheetsEqual(observed, readTrackedSheets(book, baseline.model))) {
    showSyncStatus(book, ["Google Sheet vừa có chỉnh sửa mới. Hệ thống sẽ thử lại ở lượt tiếp theo."]);
    return;
  }
  const stamp = Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm:ss");
  finalModel["Tổng quan"].find((row) => row[0] === "Cập nhật từ web")[1] = stamp;
  writeMasterplan(file.getId(), title, finalModel);
  saveSyncBaseline(source.root, event.id, finalModel);
  showSyncStatus(book, []);
  SpreadsheetApp.flush();
  settings.setProperty(syncKey, JSON.stringify({
    id: file.getId(), digest, syncedAt: stamp, fileModifiedAt: file.getLastUpdated().getTime(), checkedAt: Date.now(),
  }));
  registerMasterplanLink(source, event.id, file.getId());
}

function modelDigest(model, publication) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify({ layout: 3, publication, model })));
}

const GOOGLE_PALETTE = [
  { strong: "#4285F4", light: "#E8F0FE", ink: "#174EA6" },
  { strong: "#34A853", light: "#E6F4EA", ink: "#137333" },
  { strong: "#EA4335", light: "#FCE8E6", ink: "#A50E0E" },
  { strong: "#FBBC04", light: "#FEF7E0", ink: "#7C4A03" },
];

function mergeRepeatedLabels(sheet, values, palette) {
  let first = 1;
  while (first < values.length) {
    const label = values[first][0];
    let next = first + 1;
    while (next < values.length && values[next][0] === label) next++;
    if (label) {
      const group = sheet.getRange(first + 1, 1, next - first, 1);
      if (next - first > 1) group.mergeVertically();
      const phase = ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện"].indexOf(label);
      const tone = GOOGLE_PALETTE[phase] || palette;
      group.setBackground(tone.light).setFontColor(tone.ink).setFontWeight("bold").setVerticalAlignment("middle");
    }
    first = next;
  }
}

function writeMasterplan(id, title, model) {
  const book = SpreadsheetApp.openById(id);
  book.rename(title);
  book.setSpreadsheetLocale("vi_VN");
  book.setSpreadsheetTimeZone("Asia/Ho_Chi_Minh");
  for (const [index, [tab, values]] of Object.entries(model).entries()) {
    const palette = GOOGLE_PALETTE[index % GOOGLE_PALETTE.length];
    const existing = book.getSheetByName(tab);
    const sheet = existing || book.insertSheet(tab);
    const rows = values.length;
    const columns = values[0].length;
    const previousRows = sheet.getLastRow();
    const previousColumns = sheet.getLastColumn();
    if (sheet.getMaxRows() < rows) sheet.insertRowsAfter(sheet.getMaxRows(), rows - sheet.getMaxRows());
    if (sheet.getMaxColumns() < columns) sheet.insertColumnsAfter(sheet.getMaxColumns(), columns - sheet.getMaxColumns());

    if (previousRows && previousColumns) {
      sheet.getRange(1, 1, Math.max(rows, previousRows), Math.max(columns, previousColumns)).breakApart();
    }

    // Range.setValues treats leading "=" as a formula. Preserve source text literally.
    const displayValues = values.map((row) => row.map((value) =>
      typeof value === "string" && /^[=']/.test(value) ? "'" + value : value
    ));
    if (existing && tab === "Timeline" && previousColumns &&
        sheet.getRange(1, 1, 1, previousColumns).getValues()[0].includes("File tham khảo")) {
      const referenceColumn = displayValues[0].indexOf("File làm");
      if (referenceColumn >= 0) displayValues[0][referenceColumn] = "File tham khảo";
    }
    sheet.getRange(1, 1, rows, columns).setValues(displayValues);
    if (previousRows > rows && previousColumns) {
      sheet.getRange(rows + 1, 1, previousRows - rows, previousColumns).clearContent();
    }
    if (previousColumns > columns && previousRows) {
      sheet.getRange(1, columns + 1, Math.min(rows, previousRows), previousColumns - columns).clearContent();
    }
    sheet.showSheet();
    sheet.setFrozenRows(1);
    sheet.setTabColor(palette.strong);
    sheet.setHiddenGridlines(true);
    const grid = sheet.getRange(1, 1, rows, columns);
    grid.setFontFamily("Roboto").setFontSize(10).setVerticalAlignment("middle").setWrap(true)
      .setBackground("#FFFFFF").setFontColor("#202124");
    sheet.getRange(1, 1, 1, columns).setBackground(palette.light).setFontColor(palette.ink)
      .setFontWeight("bold").setFontSize(11);
    sheet.setRowHeight(1, 34);
    if (values[0].at(-1) === SYNC_ROW_HEADER) {
      sheet.showColumns(1, columns);
      sheet.hideColumns(columns);
    }
    values[0].forEach((label, col) => {
      const lengths = values.slice(1).map((row) => Math.max(...String(row[col] ?? "").split("\n").map((line) => line.length)));
      lengths.sort((a, b) => a - b);
      const sample = lengths[Math.floor(lengths.length * 0.8)] || 0;
      const width = Math.min(275, Math.max(86, 20 + 7 * Math.max(sample, label.length)));
      sheet.setColumnWidth(col + 1, width);
    });
    if (rows > 1) sheet.autoResizeRows(2, rows - 1);
    if (tab === "Checklist" || tab === "Timeline") mergeRepeatedLabels(sheet, values, palette);
  }
  ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện", "Trang tính1", "Sheet1"].forEach((name) => {
    const sheet = book.getSheetByName(name);
    if (sheet && (name.includes("sự kiện") || !sheet.getLastRow())) sheet.hideSheet();
  });
  SpreadsheetApp.flush();
}

function formatExistingPilotMasterplan() {
  const properties = PropertiesService.getScriptProperties();
  const { id, digest } = JSON.parse(properties.getProperty("MASTERPLAN_EVENT_hk1-40") || "{}");
  if (!id || !digest) throw new Error("Chưa có bản Masterplan đã đồng bộ để định dạng.");
  const file = DriveApp.getFileById(id);
  if (file.getDescription() !== "GDG-HUST source event hk1-40") throw new Error("File không khớp với Event thử.");
  const book = SpreadsheetApp.openById(id);
  if (book.getSheetByName("Checklist")) return;
  const model = {};
  for (const tab of ["Tổng quan", "Timeline", "Dự trù & Thu chi", "Rủi ro", "Khách mời", "Tài liệu"]) {
    const sheet = book.getSheetByName(tab);
    if (sheet?.getLastRow()) model[tab] = sheet.getDataRange().getValues();
  }
  const phases = ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện"];
  const tables = phases.map((phase) => book.getSheetByName(phase)?.getDataRange().getValues()).filter(Boolean);
  if (!tables.length) throw new Error("Không tìm thấy các tab checklist cũ.");
  model.Checklist = [tables[0][0], ...tables.flatMap((values) => values.slice(1))];
  writeMasterplan(id, file.getName(), model);
}

const SYNC_ROW_HEADER = "__GDG_ROW_ID";
const MANAGED_SYNC_READ_ONLY = new Set(["owner", "supportOwner", "prOwner", "payer", "lineTotal", "outputUrl"]);
const SYNC_DATE_FIELDS = new Set(["date", "due"]);
const SYNC_NUMBER_FIELDS = new Set(["qty", "unitPrice", "actual"]);
const SYNC_DOC_LABEL = "Bản trước đồng bộ · ";

function baselinePath(root, eventId) {
  return root + "/masterplan_sync_state/" + encodeURIComponent(eventId);
}

function loadSyncBaseline(root, eventId) {
  const name = baselinePath(root, eventId);
  const [entry] = googleRequest(`https://firestore.googleapis.com/v1/${root}:batchGet`, "post", { documents: [name] });
  if (!entry?.found) return null;
  const blob = Utilities.newBlob(Utilities.base64Decode(entry.found.fields.archive.stringValue), "application/x-gzip");
  return { model: JSON.parse(Utilities.ungzip(blob).getDataAsString("UTF-8")) };
}

function saveSyncBaseline(root, eventId, model) {
  const json = Utilities.newBlob(JSON.stringify(model), "application/json");
  const archive = Utilities.base64Encode(Utilities.gzip(json).getBytes());
  googleRequest(`https://firestore.googleapis.com/v1/${baselinePath(root, eventId)}`, "patch",
    { fields: { archive: { stringValue: archive } } });
}

function backupUntrackedSheets(book) {
  Object.values(MANAGED_TABS).forEach(([title]) => {
    const sheet = book.getSheetByName(title);
    const backup = SYNC_DOC_LABEL + title;
    if (sheet?.getLastRow() && !book.getSheetByName(backup)) {
      sheet.copyTo(book).setName(backup).hideSheet();
    }
  });
}

function normalizeSheetCell(value) {
  if (value instanceof Date) return Utilities.formatDate(value, "Asia/Ho_Chi_Minh", "yyyy-MM-dd");
  return value ?? "";
}

function readTrackedSheets(book, model) {
  const observed = {};
  for (const [title, expected] of Object.entries(model)) {
    if (title === "Tổng quan") continue;
    const sheet = book.getSheetByName(title);
    if (!sheet || !sheet.getLastRow()) continue;
    const range = sheet.getDataRange();
    const raw = range.getValues().map((row) => row.map(normalizeSheetCell));
    const idColumn = raw[0].indexOf(SYNC_ROW_HEADER);
    if (idColumn < 1) continue;
    const values = raw.map((row) => row.slice(0, idColumn + 1));
    if (title === "Timeline") {
      const referenceColumn = values[0].indexOf("File tham khảo");
      if (referenceColumn >= 0 && !values[0].includes("File làm")) values[0][referenceColumn] = "File làm";
    }
    if (title === "Checklist" || title === "Timeline") {
      for (const block of sheet.getRange(1, 1, values.length, 1).getMergedRanges()) {
        const top = block.getRow() - 1;
        for (let i = top + 1; i < Math.min(values.length, top + block.getNumRows()); i++) {
          values[i][0] = values[top][0];
        }
      }
    }
    observed[title] = values;
  }
  return observed;
}

function trackedSheetsEqual(expected, observed) {
  const comparable = Object.fromEntries(Object.entries(expected).filter(([title]) => title !== "Tổng quan"));
  return JSON.stringify(comparable) === JSON.stringify(observed);
}

function validImportedCell(key, value, previous) {
  if (SYNC_NUMBER_FIELDS.has(key)) return value === "" || (typeof value === "number" && Number.isFinite(value) && value >= 0);
  if (SYNC_DATE_FIELDS.has(key)) return value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (key === "done" || typeof previous === "boolean") return typeof value === "boolean";
  if (key === "phase") return ["Trước sự kiện", "Trong sự kiện", "Sau sự kiện"].includes(value);
  if (key === "url" && isPreviousSeasonFile(value)) return false;
  if (key === "docUrl" && String(value).split("\n").some(isPreviousSeasonFile)) return false;
  if (key === "url") return typeof value === "string" && (!value || /^https?:\/\/[^\s]+$/i.test(value));
  if (key === "docUrl") return typeof value === "string" &&
    (!value || value.split("\n").every((url) => /^https?:\/\/[^\s]+$/i.test(url.trim())));
  return typeof value === "string" && value.length <= 4000;
}

function compareSyncCells(base, web, sheet, event, workbook, source) {
  const changes = [];
  const conflicts = [];
  for (const [section, [title, standard]] of Object.entries(MANAGED_TABS)) {
    if (!base[title]) continue;
    const fromSheet = sheet[title];
    const previous = base[title];
    const current = web[title];
    if (!fromSheet || JSON.stringify(fromSheet[0]) !== JSON.stringify(previous[0])) {
      conflicts.push(`${title}: tiêu đề cột hoặc mã dòng đã đổi. Khôi phục tiêu đề để tiếp tục.`);
      continue;
    }

    const fields = [...standard.map(([key]) => key),
      ...(section === "guests" ? source.guestColumns : workbook.customCols?.[section] || []).map((col) => "custom:" + col.id)];
    const previousById = new Map(previous.slice(1).map((row) => [row.at(-1), row]));
    const currentById = new Map(current.slice(1).map((row) => [row.at(-1), row]));
    const seen = new Set();
    for (const [index, row] of fromSheet.slice(1).entries()) {
      const id = row.at(-1);
      if (!id && row.every((value) => value === "")) continue;
      if (!id || seen.has(id) || !previousById.has(id)) {
        conflicts.push(`${title} hàng ${index + 2}: thêm hoặc sao chép dòng trên web để giữ mã dòng.`);
        continue;
      }
      seen.add(id);
      const old = previousById.get(id);
      const currentRow = currentById.get(id);
      for (const [col, heading] of previous[0].slice(0, -1).entries()) {
        if (row[col] === old[col]) continue;
        const newCol = current[0].indexOf(heading);
        const field = fields[newCol];
        const location = `${title} hàng ${index + 2} · ${heading}`;
        if (!currentRow || newCol < 0 || !field || MANAGED_SYNC_READ_ONLY.has(field)) {
          conflicts.push(`${location}: chỉnh cột này trên web hoặc khôi phục giá trị cũ trong Sheet.`);
          continue;
        }
        if (currentRow[newCol] === row[col]) continue;
        if (currentRow[newCol] !== old[col]) {
          conflicts.push(`${location}: cả hai bên đã sửa. Web: ${currentRow[newCol]} | Sheet: ${row[col]} | Trước đó: ${old[col]}`);
          continue;
        }
        if (!validImportedCell(field, row[col], old[col])) {
          conflicts.push(`${location}: giá trị không hợp lệ.`);
          continue;
        }
        changes.push({ section, id, field, value: row[col] });
      }
    }
    if ([...previousById.keys()].some((id) => currentById.has(id) && !seen.has(id))) {
      conflicts.push(`${title}: có dòng đã bị xóa trong Sheet. Khôi phục dòng hoặc xóa trên web.`);
    }
  }
  return { changes, conflicts };
}

function applySheetChanges(changes, workbook, source, eventId) {
  for (const { section, id, field, value } of changes) {
    const rows = section === "guests" ? source.prPartners.filter((row) => row.eventId === eventId)
      : workbook[section];
    const row = rows.find((item) => item.id === id);
    if (!row || row.visibility === "admin") throw new Error("Dòng cần cập nhật không còn khả dụng.");
    if (field.startsWith("custom:")) {
      if (!row.custom) row.custom = {};
      row.custom[field.slice(7)] = value;
    } else if (field === "docUrl") {
      const urls = [...new Set(value.split("\n").map((url) => url.trim()).filter(Boolean))];
      const known = new Map((row.attachments || []).map((file) => [file.url, file]));
      row.attachments = urls.map((url) => known.get(url) || { id: Utilities.getUuid(), url, title: "" });
      row.docUrl = urls[0] || "";
    } else {
      row[field] = value;
    }
  }
}

function writeSheetChangesToWeb(source, eventId, changes) {
  const slices = [...new Set(changes.map(({ section }) => section === "guests" ? "prPartners" : "eventWorkbooks"))];
  writeSourceSlices(source, slices);
}

function registerMasterplanLink(source, eventId, fileId) {
  const workbook = source.eventWorkbooks[eventId];
  if (!workbook || workbook.masterplanId === fileId) return;
  const patch = { ...source, eventWorkbooks: { ...source.eventWorkbooks, [eventId]: { ...workbook, masterplanId: fileId } } };
  writeSourceSlices(patch, ["eventWorkbooks"]);
  workbook.masterplanId = fileId;
}

function writeSourceSlices(source, slices) {
  const writes = slices.map((sliceId) => {
    const json = JSON.stringify(source[sliceId]);
    if (json.length > 745000) throw new Error("Dữ liệu vượt giới hạn lưu của web.");
    return {
      update: { name: source.root + "/op_slices/" + sliceId, fields: {
        json: { stringValue: json },
        updatedAt: { integerValue: String(Date.now()) },
        updatedBy: { stringValue: "masterplan-sync" },
        clientId: { stringValue: "masterplan-sync" },
      } },
      updateMask: { fieldPaths: ["json", "updatedAt", "updatedBy", "clientId"] },
      currentDocument: { updateTime: source.versions[sliceId] },
    };
  });
  const committed = googleRequest(`https://firestore.googleapis.com/v1/${source.root}:commit`, "post", { writes });
  slices.forEach((slice, index) => { source.versions[slice] = committed.writeResults[index].updateTime; });
}

function showSyncStatus(book, conflicts) {
  const cell = book.getSheetByName("Tổng quan")?.getRange("D2");
  if (!cell) return;
  const text = conflicts.length ? `Đồng bộ đang chờ xử lý (${conflicts.length})` : "Đồng bộ hai chiều";
  const note = conflicts.length ? conflicts.slice(0, 20).join("\n") : "Các ô nội dung có thể sửa từ web hoặc Sheet. Sửa người được giao và thêm/xóa dòng trên web.";
  if (cell.getValue() !== text) cell.setValue(text);
  if (cell.getNote() !== note) cell.setNote(note);
}
