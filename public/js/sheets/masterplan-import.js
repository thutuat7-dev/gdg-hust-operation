// ============================================================================
// GDG-HUST · Operation — "Lấy từ Masterplan": Google Sheet -> Event workbook, on demand
// Reads the link-shared file as .xlsx (one request: every tab, merged cells and hyperlinks),
// matches columns by name, shows a preview, then writes. Complements the Apps Script sync,
// which refuses link-shared files and files whose columns or rows were changed by hand.
// ============================================================================
(function () {
  "use strict";

  const norm = (value) => String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .toLowerCase().replace(/đ/g, "d").replace(/[^a-z0-9_]+/g, " ").trim();

  const WORK_STATUS = {
    "hoan tat": "Hoàn thành", "hoan thanh": "Hoàn thành", "da xong": "Hoàn thành", xong: "Hoàn thành", done: "Hoàn thành",
    "dang lam": "Đang làm", "bi chan": "Bị chặn", "chua bat dau": "Chưa bắt đầu",
  };
  const asIs = (...labels) => Object.fromEntries(labels.map((label) => [norm(label), label]));
  const FILES = { "file": "docUrl", "file lam": "docUrl", "file tham khao": "docUrl", "ket qua": "outputUrl", deliverable: "outputUrl" };
  const COMMON = { ...FILES, ban: "team", "phu trach": "owner", pic: "owner", "ghi chu": "note", note: "note", "trang thai": "status" };

  const SECTIONS = {
    timeline: {
      label: "Timeline", tabs: ["timeline"], title: "item",
      fields: { ...COMMON, ngay: "date", "khung gio": "time", "dia diem": "location", "hoat dong": "item",
        "dao cu ky thuat": "props", "ho tro": "supportOwner" },
      statuses: WORK_STATUS,
      blank: { date: "", time: "", location: "", item: "", props: "", team: "Event", owner: "", supportOwner: "", docUrl: "", status: "Chưa bắt đầu", note: "" },
    },
    checklist: {
      label: "Checklist", tabs: ["checklist"], title: "title",
      fields: { ...COMMON, "giai doan": "phase", "hoan tat": "done", "dau viec": "title", "quy cach": "spec", "uu tien": "priority", han: "due" },
      statuses: WORK_STATUS,
      blank: { phase: "Trước sự kiện", done: false, taskStatus: "Chưa bắt đầu", title: "", spec: "", priority: "Trung bình", team: "Event", owner: "", due: "", note: "" },
    },
    onsite: {
      label: "Phân công on-site", tabs: ["pcns on site", "phan cong on site", "on site"], title: "title",
      fields: { ...COMMON, "nhiem vu": "title", "so luong": "qty", "quan ly": "manager", "quan li": "manager", "khu vuc": "location", "ca truc": "time", ngay: "date" },
      blank: { date: "", title: "", qty: "", owner: "", manager: "" },
    },
    guests: {
      label: "Khách mời", tabs: ["danh sach khach moi", "khach moi"], title: "name",
      fields: { ...FILES, "khach moi don vi": "name", "vai tro": "role", "to chuc": "org", "pr phu trach": "prOwner", "don tiep": "hospitality",
        "thu moi": "docUrl", "trang thai": "status", "ghi chu": "note" },
      statuses: asIs("Đã lên list", "Đã gửi thư mời", "Đang trao đổi", "Đã xác nhận", "Từ chối"),
      blank: { name: "", role: "Khách mời / Diễn giả", org: "", contact: "", status: "Đã lên list", prOwner: "", hospitality: "", note: "" },
    },
    budget: {
      label: "Dự trù / Thu chi", tabs: ["du tru thu chi"], title: "item",
      fields: { ...COMMON, "khoan muc": "item", nhom: "category", dvt: "unit", "so luong": "qty", "don gia": "unitPrice", "thuc chi": "actual",
        "nguon hang": "vendor", "nguoi chi": "payer", "han mua": "due", "chung tu": "docUrl" },
      statuses: asIs("Chờ duyệt", "Đã duyệt", "Đã tạm ứng", "Đã mua / Chờ hoàn ứng", "Đã quyết toán", "Dự phòng"),
      blank: { item: "", category: "Hậu cần", unit: "", qty: 1, unitPrice: 0, actual: 0, vendor: "", owner: "", payer: "", due: "", status: "Chờ duyệt", note: "" },
    },
    risks: {
      label: "Rủi ro", tabs: ["rui ro"], title: "risk",
      fields: { ...COMMON, khau: "area", "rui ro": "risk", "kha nang": "likelihood", "anh huong": "level", "phong ngua": "prevention",
        "phuong an b": "planB", "nguoi truc": "owner", "han ra soat": "due" },
      statuses: asIs("Đang theo dõi", "Đã kiểm soát", "Đang xảy ra"),
      blank: { area: "", risk: "", likelihood: "Trung bình", level: "Trung bình", prevention: "", planB: "", owner: "", due: "", status: "Đang theo dõi", note: "" },
    },
  };
  const IGNORED = new Set(["", "stt", "du tru", "__gdg_row_id"]);
  const PEOPLE = new Set(["owner", "supportOwner", "prOwner", "payer"]);
  const DATES = new Set(["date", "due"]);
  const NUMBERS = new Set(["qty", "unitPrice", "actual"]);
  const CHOICES = {
    phase: asIs("Trước sự kiện", "Trong sự kiện", "Sau sự kiện"),
    team: asIs("Event", "HR", "PR", "Inno"),
    priority: asIs("Cao", "Trung bình", "Thấp"),
    likelihood: asIs("Cao", "Trung bình", "Thấp"),
    level: asIs("Cao", "Trung bình", "Thấp"),
  };
  const FINAL = new Set(["Hoàn thành", "Đã quyết toán", "Đã kiểm soát", "Đã xác nhận", "Từ chối"]);
  // A status still at its starting value says nothing new, so it never pulls back progress made on the web.
  const STARTING = new Set(["Chưa bắt đầu", "Chờ duyệt", "Đang theo dõi", "Đã lên list"]);

  // ---------- Reading the .xlsx ----------
  async function unzip(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    let end = bytes.length - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error("File tải về không phải Google Sheet.");
    const files = new Map();
    let at = view.getUint32(end + 16, true);
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      const nameLength = view.getUint16(at + 28, true);
      const start = view.getUint32(at + 42, true);
      files.set(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)), {
        method: view.getUint16(at + 10, true),
        data: () => {
          const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
          return bytes.subarray(from, from + size);
        },
      });
      const size = view.getUint32(at + 20, true);
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    return async (name) => {
      const file = files.get(name);
      if (!file) return null;
      const stream = new Blob([file.data()]).stream();
      const text = await new Response(file.method ? stream.pipeThrough(new DecompressionStream("deflate-raw")) : stream).text();
      return new DOMParser().parseFromString(text, "application/xml");
    };
  }

  const tags = (node, name) => node ? [...node.getElementsByTagName(name)] : [];
  function position(ref) {
    const [, letters, row] = /^([A-Z]+)(\d+)$/.exec(ref);
    return [Number(row) - 1, [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1];
  }

  async function parseWorkbook(buffer) {
    const read = await unzip(buffer);
    const links = async (path) => new Map(tags(await read(path), "Relationship").map((r) => [r.getAttribute("Id"), r.getAttribute("Target")]));
    const textOf = (node) => tags(node, "t").map((t) => t.textContent).join("");
    const strings = tags(await read("xl/sharedStrings.xml"), "si").map(textOf);
    const targets = await links("xl/_rels/workbook.xml.rels");
    const sheets = [];
    for (const entry of tags(await read("xl/workbook.xml"), "sheet")) {
      if (entry.getAttribute("state") !== "visible" && entry.getAttribute("state")) continue;
      const file = targets.get(entry.getAttribute("r:id")).split("/").pop();
      const xml = await read("xl/worksheets/" + file);
      const rels = await links(`xl/worksheets/_rels/${file}.rels`);
      const rows = [];
      const put = (row, col, cell) => { (rows[row] ||= [])[col] = cell; };
      for (const c of tags(xml, "c")) {
        const type = c.getAttribute("t");
        const raw = tags(c, "v")[0]?.textContent;
        if (raw == null && type !== "inlineStr") continue;
        const value = type === "s" ? strings[Number(raw)] : type === "inlineStr" ? textOf(c)
          : type === "b" ? raw === "1" : type === "str" ? raw : type === "e" ? "" : Number(raw);
        put(...position(c.getAttribute("r")), { value: typeof value === "string" ? value.trim() : value, url: "" });
      }
      for (const link of tags(xml, "hyperlink")) {
        const url = rels.get(link.getAttribute("r:id")) || "";
        const [row, col] = position(link.getAttribute("ref").split(":")[0]);
        if (/^https?:\/\//i.test(url) && rows[row]?.[col]) rows[row][col].url = url;
      }
      for (const merge of tags(xml, "mergeCell")) {
        const [from, to] = merge.getAttribute("ref").split(":").map(position);
        // Labels merged downwards apply to every row; a block merged sideways keeps to its first column.
        for (let row = from[0] + 1; row <= to[0]; row++) if (rows[from[0]]?.[from[1]]) put(row, from[1], rows[from[0]][from[1]]);
      }
      sheets.push({ title: entry.getAttribute("name"), rows: Array.from(rows, (row) => Array.from(row || [], (cell) => cell || { value: "", url: "" })) });
    }
    return sheets;
  }

  async function fetchWorkbook(fileId) {
    let response;
    try {
      response = await fetch(`https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`, { credentials: "omit", cache: "no-store" });
    } catch {
      response = null;
    }
    if (!response?.ok || !/spreadsheetml/.test(response.headers.get("content-type") || "")) {
      throw new Error("Web chưa mở được file. Trong Google Sheet, bấm Chia sẻ → Bất kỳ ai có đường liên kết → Người xem, rồi thử lại.");
    }
    return parseWorkbook(await response.arrayBuffer());
  }

  // ---------- Turning sheet rows into workbook rows ----------
  function toDate(value, eventDate) {
    if (typeof value === "number") return value > 20000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 864e5).toISOString().slice(0, 10) : "";
    const found = [...String(value).matchAll(/(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}))?/g)].pop(); // a range counts up to its last day
    if (!found) return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
    const iso = `${found[3] || String(eventDate || "").slice(0, 4) || new Date().getFullYear()}-${found[2].padStart(2, "0")}-${found[1].padStart(2, "0")}`;
    return Number.isNaN(Date.parse(iso)) ? "" : iso;
  }

  function matchPeople(text, people, current, names) {
    const currentNames = String(current || "").split(",").map((s) => s.trim()).filter(Boolean);
    return [...new Set(String(text).split(/\s*(?:[+,&;/\n]|\svà\s)\s*/).map((raw) => {
      const typed = raw.trim();
      const words = norm(typed.replace(/\(.*?\)/g, "").replace(/^(anh|chị|em|bạn)\s+/i, "")).split(" ").filter(Boolean);
      if (!words.length) return "";
      const exact = people.filter((p) => norm(p.name) === words.join(" "));
      // "Đạt", "Trọng Đạt" and "Dương Ninh" all have to include the person's given name.
      const loose = people.filter((p) => {
        const full = norm(p.name).split(" ");
        return words.includes(full.at(-1)) && words.every((word) => full.includes(word));
      });
      // "Anh Quân" is usually a guest or an older member: only a full name may assign them.
      const found = exact.length || /^(anh|chị)\s/i.test(typed) ? exact : loose;
      const pick = found.length === 1 ? found[0] : found.find((p) => currentNames.includes(p.name));
      names.set(typed, pick ? pick.name : found.length > 1 ? null : "");
      return pick ? pick.name : typed.replace(/\s*\(.*?\)/g, "");
    }).filter(Boolean))].join(", ");
  }

  // The guest tab the team keeps by hand: one row per person or unit, with sent / inboxed / confirmed ticks.
  function readGuestList(cell) {
    const person = String(cell("ca nhan").value);
    const unit = String(cell("don vi").value);
    const named = person && !/^(khong moi dich danh|dang group)/.test(norm(person));
    const name = named ? person : unit;
    if (!name) return null;
    const confirm = cell("cf tham gia").value;
    const declined = typeof confirm === "string" && /^(ko|k|khong)\b|tu choi|ban\b/.test(norm(confirm));
    const sent = cell("da gui email").value === true || cell("da inbox").value === true;
    return {
      name, org: [named ? unit : "", cell("chuc vu").value].filter(Boolean).join(" · "), contact: String(cell("email").value),
      status: confirm === true ? "Đã xác nhận" : declined ? "Từ chối" : sent ? "Đã gửi thư mời" : "Đã lên list",
      prOwner: cell("nguoi gui").value,
      note: [cell("nhom don vi").value, cell("note").value, typeof confirm === "string" ? confirm : ""].filter(Boolean).join(" · "),
    };
  }

  function readRows(key, sheet, ctx) {
    const spec = SECTIONS[key];
    const headers = sheet.rows[0].map((cell) => norm(cell.value));
    const guestList = key === "guests" && headers.includes("ca nhan");
    if (!guestList && !headers.some((h) => spec.fields[h] === spec.title)) return null;
    const idColumn = headers.indexOf("__gdg_row_id");
    const extra = guestList || key === "guests" ? [] : headers.flatMap((h, col) =>
      IGNORED.has(h) || spec.fields[h] ? [] : [{ col, label: String(sheet.rows[0][col].value) }]);
    const rows = [];
    let phase = "";
    for (const line of sheet.rows.slice(1)) {
      const at = (col) => line[col] || { value: "", url: "" };
      const values = {};
      const files = [];
      const custom = {};
      if (guestList) {
        const guest = readGuestList((h) => headers.includes(h) ? at(headers.indexOf(h)) : { value: "", url: "" });
        if (!guest) continue;
        Object.assign(values, guest);
      } else {
        headers.forEach((h, col) => {
          const field = spec.fields[h];
          if (!field) return;
          const { value, url } = at(col);
          if (field === "docUrl") {
            const urls = url ? [url] : String(value).match(/https?:\/\/\S+/g) || [];
            urls.forEach((u) => files.push({ url: u, title: url && value !== url ? String(value) : "" }));
          } else if (field === "outputUrl") {
            values.outputUrl = url || (String(value).match(/https?:\/\/\S+/) || [""])[0];
          } else if (DATES.has(field)) {
            values[field] = toDate(value, ctx.ev.date);
            if (typeof value === "string" && /\d\s*[-–]\s*\d/.test(value) && !/^\d{4}-/.test(value)) values.dateRange = value;
          } else if (NUMBERS.has(field) && key === "budget") {
            values[field] = typeof value === "number" ? value : Number(String(value).replace(/\D/g, "")) || 0;
          } else if (field === "done") {
            values.done = value === true;
          } else if (field === "status") {
            values.status = spec.statuses?.[norm(value)] || "";
          } else if (CHOICES[field]) {
            values[field] = CHOICES[field][norm(value)] || "";
          } else {
            values[field] = value === true || value === false ? "" : String(value);
            if (url) files.push({ url, title: String(value) });
          }
        });
        extra.forEach(({ col, label }) => { if (at(col).value !== "") custom[label] = String(at(col).value); });
        if (!String(values[spec.title] || "").trim()) continue;
      }
      if (values.dateRange) {
        values.note = [values.note, `Thời hạn: ${values.dateRange}`].filter(Boolean).join(" · ");
        delete values.dateRange;
      }
      if (key === "checklist") {
        phase = values.phase || phase;
        values.done = values.done || values.status === "Hoàn thành";
        values.taskStatus = values.done ? "Hoàn thành" : values.status || "";
        delete values.status;
      }
      rows.push({ phase, id: idColumn >= 0 ? String(at(idColumn).value) : "", values, files, custom });
    }
    return rows;
  }

  function mergeRow(old, incoming, key, ctx, columns) {
    const row = structuredClone(old);
    for (const [field, raw] of Object.entries(incoming.values)) {
      const value = PEOPLE.has(field) && raw ? matchPeople(raw, ctx.people, old[field], ctx.names) : raw;
      if (value === "" || value == null || value === 0 || value === false) continue; // an empty cell never erases web data
      if ((field === "status" || field === "taskStatus") && old[field] && value !== old[field] &&
          (STARTING.has(value) || (FINAL.has(old[field]) && !FINAL.has(value)) || (old.done && !incoming.values.done))) continue;
      if (String(old[field] ?? "") !== String(value)) row[field] = value;
    }
    if (incoming.files.length) {
      const known = window.GDG_SHEETS_CORE?.getRowAttachments?.(old) || old.attachments || [];
      const fresh = incoming.files.filter((file) => !known.some((k) => k.url === new URL(file.url).href));
      if (fresh.length) {
        row.attachments = [...known, ...fresh.map((file) => ({ id: crypto.randomUUID(), url: new URL(file.url).href, title: file.title }))];
        row.docUrl = row.docUrl || row.attachments[0].url;
      }
    }
    for (const [label, value] of Object.entries(incoming.custom)) {
      const column = columns.find((c) => norm(c.label) === norm(label));
      if (column && String(row.custom?.[column.id] ?? "") !== value) row.custom = { ...row.custom, [column.id]: value };
    }
    return row;
  }

  // Pure: compares the file with the workbook and returns what would change.
  function buildPlan(sheets, { ev, workbook, partners, people }) {
    const ctx = { ev, names: new Map(), people: people.filter((p) => p?.name && p.active !== false && !p.isTester && !p.isClubAccount) };
    const sections = [];
    for (const [key, spec] of Object.entries(SECTIONS)) {
      const sheet = sheets.find((s) => spec.tabs.includes(norm(s.title)) && s.rows.length);
      const incoming = sheet && readRows(key, sheet, ctx);
      if (!incoming?.length) continue;
      const before = key === "guests" ? partners.filter((p) => p.eventId === ev.id) : workbook[key] || [];
      const columns = [...(workbook.customCols?.[key] || [])];
      const newColumns = [...new Set(incoming.flatMap((row) => Object.keys(row.custom)))]
        .filter((label) => !columns.some((c) => norm(c.label) === norm(label)))
        .map((label) => ({ id: `cc_mp_${norm(label).replace(/ /g, "_")}`, label, type: "text" }));
      columns.push(...newColumns);

      const free = new Set(before);
      const matches = new Map();
      const claim = (test) => incoming.forEach((row) => {
        if (matches.has(row)) return;
        const hit = [...free].find((old) => test(old, row));
        if (hit) { matches.set(row, hit); free.delete(hit); }
      });
      claim((old, row) => row.id && old.id === row.id);
      if (key === "guests") claim((old, row) => row.values.contact && norm(old.contact) === norm(row.values.contact));
      claim((old, row) => norm(old[spec.title]) === norm(row.values[spec.title]));

      const added = [];
      const updated = [];
      const rows = incoming.map((row) => {
        const old = matches.get(row);
        const base = old || { ...spec.blank, id: crypto.randomUUID(),
          ...("date" in spec.blank ? { date: ev.date || "" } : {}), ...(row.phase ? { phase: row.phase } : {}), ...(key === "guests" ? { eventId: ev.id } : {}) };
        const next = mergeRow(base, row, key, ctx, columns);
        if (!old) added.push(next);
        else if (JSON.stringify(old) !== JSON.stringify(next)) updated.push(next);
        return next;
      });
      sections.push({ key, label: spec.label, title: spec.title, rows, added, updated, missing: [...free], newColumns });
    }
    return { sections, names: ctx.names };
  }

  function applyPlan(plan, { ev, workbook, state, removeMissing }) {
    for (const { key, rows, missing, newColumns } of plan.sections) {
      const next = removeMissing ? rows : [...rows, ...missing];
      if (key === "guests") state.prPartners = [...state.prPartners.filter((p) => p.eventId !== ev.id), ...next];
      else workbook[key] = next;
      if (newColumns.length) ((workbook.customCols ||= {})[key] ||= []).push(...newColumns);
    }
    workbook.masterplanImportedAt = new Date().toISOString();
  }

  // ---------- Button + preview ----------
  function fileIdFor(ev, workbook) {
    if (/^[A-Za-z0-9_-]{20,}$/.test(workbook?.masterplanId || "")) return workbook.masterplanId;
    if (window.GDG_EVENT_PLAN?.isPreviousSeasonLink(ev.url)) return "";
    return /docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})/.exec(ev.url || "")?.[1] || "";
  }

  function previewHtml(plan, esc) {
    const list = (rows, title) => `<ul style="margin:4px 0 8px;padding-left:20px;">${rows.map((r) => `<li>${esc(r[title] || "(chưa có tên)")}</li>`).join("")}</ul>`;
    const block = ({ label, title, added, updated, missing }) => `
      <details style="border-top:1.5px solid var(--border);padding:8px 0;">
        <summary style="cursor:pointer;"><strong>${esc(label)}</strong>: ${added.length} dòng mới, ${updated.length} dòng đổi${missing.length ? `, ${missing.length} dòng không có trong file` : ""}</summary>
        ${added.length ? `<div>Dòng mới</div>${list(added, title)}` : ""}
        ${updated.length ? `<div>Dòng đổi</div>${list(updated, title)}` : ""}
        ${missing.length ? `<div>Chỉ có trên web</div>${list(missing, title)}` : ""}
      </details>`;
    const matched = [...plan.names].filter(([typed, name]) => name && norm(typed) !== norm(name));
    const unmatched = [...plan.names].filter(([, name]) => !name);
    const missing = plan.sections.reduce((n, s) => n + s.missing.length, 0);
    return `<div class="form-stack" style="font-size:13.5px;">
      <div>${plan.sections.map(block).join("")}</div>
      ${matched.length ? `<details><summary style="cursor:pointer;"><strong>${matched.length} tên viết tắt đã nhận ra</strong></summary>
        <ul style="margin:4px 0;padding-left:20px;">${matched.map(([typed, name]) => `<li>${esc(typed)} → ${esc(name)}</li>`).join("")}</ul></details>` : ""}
      ${unmatched.length ? `<div><strong>Giữ nguyên chữ, chưa gắn với tài khoản nào:</strong>
        ${unmatched.map(([typed, name]) => esc(typed) + (name === null ? " (trùng tên nhiều người)" : "")).join(", ")}. Chọn lại người trên web nếu cần giao việc.</div>` : ""}
      ${missing ? `<label style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" id="mp-remove-missing" style="width:auto;margin-top:3px;" />
        <span>Xóa ${missing} dòng chỉ có trên web để khớp hẳn với file</span></label>` : ""}
      <div style="color:var(--ink-secondary);">Ô trống trong file không xóa dữ liệu trên web. Việc đã hoàn thành trên web được giữ. Chưa gửi thông báo cho ai.</div>
    </div>`;
  }

  async function run(ctx, eventId, button) {
    const { esc, openModal, showToast, getState } = ctx;
    const current = () => {
      const state = getState();
      const ev = state.events.find((e) => e.id === eventId);
      const workbook = state.eventWorkbooks?.[eventId];
      if (!ev || !workbook) throw new Error("Event không còn trên web.");
      return { state, ev, workbook, partners: state.prPartners || [], people: state.people || [] };
    };
    const label = button.innerHTML;
    button.disabled = true;
    button.textContent = "Đang đọc file…";
    try {
      const { ev, workbook } = current();
      const sheets = await fetchWorkbook(fileIdFor(ev, workbook));
      const plan = buildPlan(sheets, current());
      if (!plan.sections.length) throw new Error("Không tìm thấy tab Timeline, Checklist, Khách mời… có tiêu đề cột quen thuộc trong file.");
      if (!plan.sections.some((s) => s.added.length || s.updated.length || s.missing.length)) {
        showToast("Web đã khớp với file Masterplan.");
        return;
      }
      openModal("Lấy dữ liệu từ Masterplan", previewHtml(plan, esc), "Cập nhật lên web", (form, dialog) => {
        form.onsubmit = (e) => {
          e.preventDefault();
          const removeMissing = Boolean(form.querySelector("#mp-remove-missing")?.checked);
          try {
            const now = current(); // the cloud may have replaced state while the preview was open
            const fresh = buildPlan(sheets, now);
            ctx.pushUndo("Đã cập nhật từ Masterplan");
            applyPlan(fresh, { ...now, removeMissing });
            ctx.syncEventWorkbook(false);
            ctx.saveState();
            dialog.close();
            ctx.renderApp();
          } catch (error) {
            showToast(error.message);
          }
        };
      });
    } catch (error) {
      showToast(error.message);
    } finally {
      button.disabled = false;
      button.innerHTML = label;
    }
  }

  window.GDG_MASTERPLAN_IMPORT = { run, fileIdFor, buildPlan, applyPlan, parseWorkbook, toDate };
})();
