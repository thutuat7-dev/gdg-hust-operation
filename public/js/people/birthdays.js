// ============================================================================
// GDG-HUST · Birthday KeepTrack
// - Admin or HR imports birthdays from the club member sheet: straight from its CSV
//   export when the sheet is shared by link, else with read-only Google Sheets OAuth.
//   Only name, ban, mảng, gen, email and the DAY + MONTH are kept (never the birth
//   year), in state.adminLinks.birthdays, which syncs to everyone (`meta` slice).
// - Everyone gets one reminder a day when someone's birthday is today or within
//   REMIND_DAYS; the green HR board (#HR/keeptrack) has a "Sinh nhật sắp tới" card;
//   the Office shows a cake next to the name of whoever has a birthday today.
// ============================================================================
(function () {
  "use strict";

  const DEFAULT_SHEET_URL =
    "https://docs.google.com/spreadsheets/d/10V-2wQki-r4ua-mYcUYM5w3rbJo0_VKn03XaswcANT4/edit";
  const SHEET_RANGE = "Main!A1:Z1000";
  const REMIND_DAYS = 3; // daily toast covers today .. today+3
  const NOTICE_KEY = "gdg-birthday-notice-day";
  const MONTHS = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];

  let sheetSession = null; // { uid, token }

  const pad = (n) => String(n).padStart(2, "0");

  function norm(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  // Today's date in Vietnam, whatever the device timezone.
  function todayVN() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const [y, m, d] = parts.split("-").map(Number);
    return { y, m, d, iso: parts };
  }

  // "26/06/2006", "6/7/2006", "2008-12-19", "26-06-2006", "26.06.2006", Sheets serial 39000 -> { day, month }
  function parseDob(raw) {
    if (raw == null) return null;
    if (typeof raw === "number" && raw > 1000) {
      const dt = new Date(Date.UTC(1899, 11, 30) + raw * 86400000);
      return valid(dt.getUTCDate(), dt.getUTCMonth() + 1);
    }
    const s = String(raw).trim();
    if (!s) return null;
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return valid(Number(m[3]), Number(m[2]));
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?$/);
    if (m) return valid(Number(m[1]), Number(m[2]));
    return null;
  }

  function valid(day, month) {
    if (!(month >= 1 && month <= 12)) return null;
    const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
    if (!(day >= 1 && day <= max)) return null;
    return { day, month };
  }

  function isLeap(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  // Days from today until this person's next birthday (0 = today). 29/02 counts on 28/02 in other years.
  function daysUntil(entry, today) {
    const t = today || todayVN();
    const at = (y) => {
      const d = entry.month === 2 && entry.day === 29 && !isLeap(y) ? 28 : entry.day;
      return Date.UTC(y, entry.month - 1, d);
    };
    const now = Date.UTC(t.y, t.m - 1, t.d);
    let next = at(t.y);
    if (next < now) next = at(t.y + 1);
    return Math.round((next - now) / 86400000);
  }

  function getList(state) {
    const b = state && state.adminLinks && state.adminLinks.birthdays;
    return b && Array.isArray(b.list) ? b.list : [];
  }

  function getMeta(state) {
    const b = (state && state.adminLinks && state.adminLinks.birthdays) || {};
    return { updatedAt: b.updatedAt || "", total: b.total || 0, missing: b.missing || 0, updatedBy: b.updatedBy || "" };
  }

  // Everyone with a birthday in the next `days` days, soonest first.
  function upcoming(state, days) {
    const t = todayVN();
    return getList(state)
      .map((e) => ({ ...e, inDays: daysUntil(e, t) }))
      .filter((e) => e.inDays <= days)
      .sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name, "vi"));
  }

  function whenLabel(n) {
    if (n === 0) return "Hôm nay";
    if (n === 1) return "Ngày mai";
    if (n === 2) return "Ngày kia";
    return `Còn ${n} ngày`;
  }

  // Which web accounts (state.people ids) have their birthday today: matched by email, then by full name.
  let todayCache = { list: null, people: null, iso: "", ids: new Set() };

  function todayPersonIds(state) {
    const list = getList(state);
    const iso = todayVN().iso;
    if (todayCache.list === list && todayCache.people === state.people && todayCache.iso === iso) return todayCache.ids;
    todayCache = { list, people: state.people, iso, ids: computeTodayIds(state) };
    return todayCache.ids;
  }

  function computeTodayIds(state) {
    const today = upcoming(state, 0);
    if (!today.length) return new Set();
    const emails = new Set(today.map((e) => norm(e.email)).filter(Boolean));
    const names = new Set(today.map((e) => norm(e.name)).filter(Boolean));
    const ids = new Set();
    (state.people || []).forEach((p) => {
      if (!p) return;
      if ((p.email && emails.has(norm(p.email))) || (p.name && names.has(norm(p.name)))) ids.add(p.id);
    });
    return ids;
  }

  function entryFor(state, person) {
    if (!person) return null;
    const em = norm(person.email);
    const nm = norm(person.name);
    return getList(state).find((e) => (em && norm(e.email) === em) || (nm && norm(e.name) === nm)) || null;
  }

  // Admins and HR keep the birthday list up to date.
  function canManage(me) {
    return Boolean(me && (me.role === "admin" || me.team === "HR"));
  }

  // ---------- Import from the member sheet (admin / HR) ----------
  function sheetIdOf(url) {
    const m = String(url || "").match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/);
    return m ? m[1] : "";
  }

  function gidOf(url) {
    const m = String(url || "").match(/[#&?]gid=(\d+)/);
    return m ? m[1] : "0";
  }

  // RFC 4180 CSV -> rows (quoted fields, "" escapes, newlines inside quotes).
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else quoted = false;
        } else field += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else field += ch;
    }
    if (field || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  // 1) Sheet shared "anyone with the link": read its CSV export directly, no Google popup.
  async function readSheetPublic(id, gid) {
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`, { cache: "no-store" });
    if (!res.ok) return null;
    const text = await res.text();
    if (/^\s*</.test(text)) return null; // got a Google sign-in page: the sheet is not shared by link
    return parseCsv(text);
  }

  // 2) Private sheet: read-only Google Sheets permission for the signed-in Google account.
  async function readSheetWithGoogle(id) {
    const fb = window.firebase;
    const auth = fb && fb.auth ? fb.auth() : null;
    const user = auth && auth.currentUser;
    if (!user) throw new Error("Sheet đang khóa link. Đăng nhập web bằng tài khoản Google có quyền xem sheet rồi bấm lại.");
    const viaGoogle = (user.providerData || []).some((p) => p && p.providerId === "google.com");
    if (!viaGoogle) {
      throw new Error(
        "Sheet đang khóa link và bạn đăng nhập web bằng email/mật khẩu. Cách nhanh nhất: trong sheet bấm Chia sẻ → Bất kỳ ai có đường liên kết → Người xem, rồi bấm Cập nhật lại."
      );
    }
    if (!sheetSession || sheetSession.uid !== user.uid) {
      const provider = new fb.auth.GoogleAuthProvider();
      provider.addScope("https://www.googleapis.com/auth/spreadsheets.readonly");
      let result;
      try {
        result = await user.reauthenticateWithPopup(provider);
      } catch (err) {
        const code = String((err && err.code) || "");
        if (code.includes("popup-blocked")) throw new Error("Trình duyệt chặn cửa sổ Google. Bấm biểu tượng chặn pop-up trên thanh địa chỉ → Luôn cho phép, rồi bấm lại.");
        if (code.includes("popup-closed") || code.includes("cancelled")) throw new Error("Cửa sổ Google đã đóng trước khi cấp quyền. Bấm lại và chọn Cho phép.");
        if (code.includes("user-mismatch")) throw new Error("Hãy chọn đúng tài khoản Google bạn đang dùng để đăng nhập web.");
        throw new Error("Google chưa cấp quyền: " + ((err && err.message) || code));
      }
      if (!result.credential || !result.credential.accessToken) throw new Error("Google chưa cấp quyền đọc sheet.");
      sheetSession = { uid: user.uid, token: result.credential.accessToken };
    }
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(SHEET_RANGE)}?valueRenderOption=FORMATTED_VALUE`,
      { headers: { Authorization: `Bearer ${sheetSession.token}` }, cache: "no-store" }
    );
    if (res.status === 401) {
      sheetSession = null;
      throw new Error("Phiên đọc sheet đã hết hạn. Bấm Cập nhật lại.");
    }
    if (res.status === 403) {
      const body = await res.text().catch(() => "");
      sheetSession = null;
      if (/insufficient|scope/i.test(body)) {
        throw new Error("Lúc cấp quyền chưa tích ô \"Xem bảng tính Google Trang tính\". Bấm lại và tích ô đó trước khi Tiếp tục.");
      }
      throw new Error("Tài khoản Google này chưa được chia sẻ sheet thành viên.");
    }
    if (!res.ok) throw new Error("Chưa đọc được sheet thành viên.");
    const json = await res.json();
    return json.values || [];
  }

  async function readSheet(url) {
    const id = sheetIdOf(url);
    if (!id) throw new Error("Link sheet không đúng dạng docs.google.com/spreadsheets/d/…");
    let rows = null;
    try {
      rows = await readSheetPublic(id, gidOf(url));
    } catch (_e) {
      rows = null; // network/CORS: fall back to the Google permission flow
    }
    return rows || readSheetWithGoogle(id);
  }

  // Header names in the member sheet -> field.
  const HEADERS = {
    name: ["ho va ten", "ho ten", "ten"],
    dob: ["ngay sinh", "sinh nhat", "dob"],
    ban: ["ban"],
    mang: ["mang"],
    gen: ["gen"],
    email: ["email"],
    mssv: ["mssv"],
  };

  function buildList(rows, roster) {
    if (!rows.length) return { list: [], total: 0, missing: 0 };
    const head = rows[0].map(norm);
    const col = {};
    Object.entries(HEADERS).forEach(([key, names]) => {
      col[key] = head.findIndex((h) => names.includes(h));
    });
    if (col.name < 0 || col.dob < 0) throw new Error('Sheet cần có cột "Họ và tên" và "Ngày sinh" ở dòng đầu.');
    const byMssv = new Map();
    const byEmail = new Map();
    const byName = new Map();
    (roster || []).forEach((r) => {
      if (!r) return;
      if (r.mssv) byMssv.set(String(r.mssv).trim(), r);
      if (r.email) byEmail.set(norm(r.email), r);
      if (r.name) byName.set(norm(r.name), r);
    });
    const cell = (row, key) => (col[key] >= 0 ? String(row[col[key]] == null ? "" : row[col[key]]).trim() : "");
    const list = [];
    let total = 0;
    let missing = 0;
    rows.slice(1).forEach((row) => {
      const name = cell(row, "name");
      if (!name) return;
      total += 1;
      const banCell = cell(row, "ban");
      const dob = parseDob(cell(row, "dob"));
      if (!dob) {
        missing += 1;
        return;
      }
      const mssv = cell(row, "mssv");
      const email = cell(row, "email").toLowerCase();
      const rosterRow = (mssv && byMssv.get(mssv)) || (email && byEmail.get(norm(email))) || byName.get(norm(name)) || null;
      list.push({
        name,
        ban: banCell || (rosterRow && rosterRow.ban) || "",
        mang: cell(row, "mang") || (rosterRow && rosterRow.mang) || "",
        gen: cell(row, "gen") || (rosterRow && rosterRow.gen) || "",
        email,
        day: dob.day,
        month: dob.month,
      });
    });
    return { list, total, missing };
  }

  async function importFromSheet(ctx) {
    const { state, me, saveState } = ctx;
    if (!canManage(me)) throw new Error("Chỉ admin hoặc thành viên HR cập nhật được danh sách sinh nhật.");
    state.adminLinks = state.adminLinks || {};
    const url = state.adminLinks.birthdaySheetUrl || DEFAULT_SHEET_URL;
    const rows = await readSheet(url);
    const { list, total, missing } = buildList(rows, state.clubRoster);
    state.adminLinks.birthdays = {
      updatedAt: new Date().toISOString(),
      updatedBy: me.name || me.id,
      total,
      missing,
      list,
    };
    saveState(`Đã cập nhật sinh nhật: ${list.length} người có ngày sinh`);
    return { count: list.length, total, missing };
  }

  // ---------- Daily reminder (once per day per browser) ----------
  function maybeRemind(ctx) {
    const { state, me, showToast } = ctx;
    if (!me || typeof showToast !== "function") return;
    if (!getList(state).length) return;
    const t = todayVN();
    try {
      if (localStorage.getItem(NOTICE_KEY) === t.iso) return;
    } catch (_e) {}
    const soon = upcoming(state, REMIND_DAYS);
    const mine = entryFor(state, me);
    let msg = "";
    if (mine && daysUntil(mine, t) === 0) {
      const others = soon.filter((e) => e.inDays === 0 && e !== mine && norm(e.name) !== norm(mine.name));
      msg = `🎉 Chúc mừng sinh nhật ${shortName(me.name)}! Cả CLB chúc bạn tuổi mới thật rực rỡ.` +
        (others.length ? ` Hôm nay cũng là sinh nhật ${others.map((e) => shortName(e.name)).join(", ")}.` : "");
    } else if (soon.length) {
      const today = soon.filter((e) => e.inDays === 0);
      const later = soon.filter((e) => e.inDays > 0);
      const parts = [];
      if (today.length) parts.push(`Hôm nay sinh nhật ${today.map((e) => shortName(e.name)).join(", ")}`);
      if (later.length) {
        parts.push(
          "Sắp tới: " + later.slice(0, 4).map((e) => `${shortName(e.name)} (${whenLabel(e.inDays).toLowerCase()})`).join(", ") +
            (later.length > 4 ? ` và ${later.length - 4} người nữa` : "")
        );
      }
      msg = `🎂 ${parts.join(" · ")}. Xem ở HR → KeepTrack.`;
    }
    if (!msg) return;
    try {
      localStorage.setItem(NOTICE_KEY, t.iso);
    } catch (_e) {}
    showToast(msg);
  }

  function shortName(full) {
    const parts = String(full || "").trim().split(/\s+/);
    return parts.length > 1 ? parts.slice(-2).join(" ") : parts[0] || "";
  }

  // ---------- Views ----------
  // Same colour family as the "Cơ cấu thành viên theo Ban" bar on the HR board (Inno darkened for text contrast).
  function banColor(ban) {
    const b = norm(ban);
    if (b.includes("op")) return "#34A853";
    if (b.includes("dev")) return "#4285F4";
    if (b.includes("mar")) return "#EA4335";
    if (b.includes("inno") || b.includes("bdh")) return "#B27E00"; // Inno yellow, darkened so the date reads on white
    return "#5F6368";
  }

  function metaLine(e) {
    return [e.ban, e.mang, e.gen ? `Gen ${String(e.gen).replace(/^gen\s*/i, "")}` : ""].filter(Boolean).join(" · ");
  }

  // Compact strip for Việc của tôi: next birthdays within 7 days.
  function stripHtml(state, esc, canOpenHr) {
    const soon = upcoming(state, 7);
    if (!soon.length) return "";
    return `
      <aside class="bd-strip" aria-label="Sinh nhật sắp tới">
        <span class="bd-strip-icon" aria-hidden="true">🎂</span>
        <span class="bd-strip-text">${soon
          .slice(0, 5)
          .map((e) => `<b>${esc(shortName(e.name))}</b> ${esc(e.inDays === 0 ? "hôm nay" : whenLabel(e.inDays).toLowerCase())}`)
          .join(" · ")}${soon.length > 5 ? ` · +${soon.length - 5}` : ""}</span>
        ${canOpenHr ? `<a class="bd-strip-link" href="#HR/keeptrack">Xem</a>` : ""}
      </aside>`;
  }

  let yearOpen = false;

  // Card inside the green HR board (.hr-mosaic-strip), built from the same pieces as its other cards.
  function hrCardHtml(ctx) {
    const { state, me, esc } = ctx;
    const list = getList(state);
    const meta = getMeta(state);
    const manage = canManage(me);
    const t = todayVN();
    const soon = upcoming(state, 30);
    const todayCount = soon.filter((e) => e.inDays === 0).length;
    const weekCount = soon.filter((e) => e.inDays <= 7).length;
    const updated = meta.updatedAt
      ? new Date(meta.updatedAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
      : "";
    const sheetUrl = (state.adminLinks && state.adminLinks.birthdaySheetUrl) || DEFAULT_SHEET_URL;

    const pill = (e) => {
      const color = banColor(e.ban);
      return `
        <div class="hr-meter-pill hr-bday-pill ${e.inDays === 0 ? "is-today" : ""}" title="${esc(e.name)}">
          <div class="meter-pct hr-bday-date" style="color:${color};">${pad(e.day)}<small>/${pad(e.month)}</small></div>
          <div style="min-width:0;">
            <div class="meter-title">${e.inDays === 0 ? "🎂 " : ""}${esc(e.name)}</div>
            <div class="meter-sub">${esc(whenLabel(e.inDays))}${metaLine(e) ? ` · ${esc(metaLine(e))}` : ""}</div>
          </div>
        </div>`;
    };

    const months = MONTHS.map((label, i) => {
      const items = list.filter((e) => e.month === i + 1).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, "vi"));
      return `
        <div class="hr-bday-month ${i + 1 === t.m ? "is-current" : ""}">
          <div class="mosaic-card-label">${esc(label)} · ${items.length}</div>
          ${
            items.length
              ? `<ul>${items
                  .map(
                    (e) =>
                      `<li><span class="hr-bday-dot" style="background:${banColor(e.ban)};"></span><b>${pad(e.day)}</b> ${esc(e.name)}</li>`
                  )
                  .join("")}</ul>`
              : `<div class="meter-sub">Chưa có</div>`
          }
        </div>`;
    }).join("");

    return `
      <div class="hr-ban-bars hr-bday-card">
        <div class="hr-bday-head">
          <div class="mosaic-card-label">
            Sinh nhật sắp tới · 30 ngày${list.length ? ` · <strong>${todayCount}</strong> hôm nay · <strong>${weekCount}</strong> trong 7 ngày` : ""}
          </div>
          <div class="hr-bday-actions">
            ${list.length ? `<button type="button" class="btn btn-sm" id="hr-bday-year" aria-expanded="${yearOpen}">${yearOpen ? "Thu gọn" : "Cả năm"}</button>` : ""}
            ${manage ? `<a class="btn btn-sm" href="${esc(sheetUrl)}" target="_blank" rel="noopener noreferrer">Mở sheet ↗</a>` : ""}
            ${manage ? `<button type="button" class="btn btn-green btn-sm" id="hr-bday-import">Cập nhật từ Sheet</button>` : ""}
          </div>
        </div>
        ${
          !list.length
            ? `<div class="meter-sub">${manage ? "Chưa có dữ liệu. Bấm Cập nhật từ Sheet để đọc ngày sinh từ sheet thành viên." : "HR chưa cập nhật danh sách sinh nhật."}</div>`
            : soon.length
            ? `<div class="hr-bday-row">${soon.slice(0, 8).map(pill).join("")}</div>${
                soon.length > 8 ? `<div class="meter-sub">và ${soon.length - 8} người nữa trong 30 ngày tới · bấm Cả năm để xem hết</div>` : ""
              }`
            : `<div class="meter-sub">Không có ai sinh nhật trong 30 ngày tới.</div>`
        }
        ${
          list.length
            ? `<div class="ban-legend-row hr-bday-foot">
                 <span><strong>${list.length}</strong> người có ngày sinh</span>
                 ${meta.missing ? `<span><strong>${meta.missing}</strong> chưa điền trong sheet</span>` : ""}
                 ${updated ? `<span>Cập nhật ${esc(updated)}${meta.updatedBy ? ` · ${esc(meta.updatedBy)}` : ""}</span>` : ""}
                 <span>Chỉ lưu ngày/tháng, không lưu năm sinh</span>
               </div>`
            : ""
        }
        ${list.length && yearOpen ? `<div class="hr-bday-months">${months}</div>` : ""}
      </div>`;
  }

  function bindHrCard(ctx, rerender) {
    const year = document.getElementById("hr-bday-year");
    if (year) {
      year.addEventListener("click", () => {
        yearOpen = !yearOpen;
        if (typeof rerender === "function") rerender();
      });
    }
    const btn = document.getElementById("hr-bday-import");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      btn.textContent = "Đang đọc sheet…";
      try {
        const res = await importFromSheet(ctx);
        ctx.showToast(
          `Đã cập nhật ${res.count} ngày sinh từ sheet` + (res.missing ? ` · ${res.missing} người chưa điền ngày sinh` : "") + "."
        );
      } catch (err) {
        ctx.showToast((err && err.message) || "Chưa cập nhật được sinh nhật.");
      } finally {
        if (typeof rerender === "function") rerender();
      }
    });
  }

  window.GDG_BIRTHDAYS = {
    parseDob,
    parseCsv,
    daysUntil,
    upcoming,
    todayPersonIds,
    buildList,
    importFromSheet,
    maybeRemind,
    stripHtml,
    hrCardHtml,
    bindHrCard,
    canManage,
    whenLabel,
    _todayVN: todayVN,
  };
})();
