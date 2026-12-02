(function () {
  "use strict";

  const previousSeason = [
    "Tài liệu sự kiện mùa trước",
    "https://drive.google.com/drive/folders/17KXBhTVELB741ke2vikNSjHp-Bznqxk4",
  ];
  const hackathon = [
    "Masterplan Internal Hackathon 26",
    "https://docs.google.com/spreadsheets/d/1-hJFHZ7TLkKxBOaZKxao-ZBRljiTF10d772wru2Sfyw/edit",
  ];
  const stellar = [
    "Masterplan Stellar × GDG-HUST × HIEC",
    "https://docs.google.com/spreadsheets/d/1lo0zESBqQhuxGHJCbnaWuxOfg_Ratzo8uTKAyWXqjQI/edit",
  ];
  const recruitment = [
    "Masterplan tuyển thành viên GDG-HUST 25–26",
    "https://docs.google.com/spreadsheets/d/1lvFjGwAU0U8fPvhnViitOX-5odW86CZkfkCtIl9lAFU/edit",
  ];
  const anniversary = [
    "Masterplan Sinh nhật + Kiện toàn GDG-HUST 2025",
    "https://docs.google.com/spreadsheets/d/1Vle20RraBCc01lX2UViSdtG8GImUjdTi-y5dAsK-v3I/edit#gid=272910355",
  ];

  const anniversaryMatch = /kiện toàn.*sinh nhật|sinh nhật.*kiện toàn/i;
  const anniversarySlots = [
    ["18:00 – 18:30", "Ổn định tổ chức, đón tiếp khách mời", "Bàn đón khách, danh sách khách, micro"],
    ["18:30 – 18:35", "Giới thiệu chương trình (chào cờ + Quốc ca + Đoàn ca)", "Kịch bản MC, nhạc Quốc ca và Đoàn ca"],
    ["18:35 – 18:45", "Giới thiệu khách mời", "Danh sách và chức danh khách mời"],
    ["18:45 – 18:55", "Đọc báo cáo tổng kết", "Báo cáo nhiệm kỳ, slide tổng kết"],
    ["18:55 – 19:05", "Đọc quyết định chuẩn y nhân sự", "Quyết định chuẩn y, micro"],
    ["19:05 – 19:10", "Giới thiệu ban chủ nhiệm mới", "Slide danh sách ban chủ nhiệm"],
    ["19:10 – 19:15", "Phát biểu chủ nhiệm mới", "Micro, bài phát biểu"],
    ["19:15 – 19:25", "Đại diện Đoàn Thanh niên phát biểu chỉ đạo", "Micro, xác nhận đại diện phát biểu"],
    ["19:25 – 19:35", "Cắt bánh sinh nhật + Happy Birthday", "Bánh, nến, dao cắt, nhạc Happy Birthday"],
  ];
  const legacyAnniversaryRows = [
    ["Setup, tổng duyệt và kiểm tra phương án dự phòng", "Mic, slide, mạng, ổ cắm, bản offline", "T−45 phút"],
    ["Check-in và đón khách", "Danh sách, QR, bảng tên, sơ đồ", "T−20 phút"],
    ["Khai mạc và tổng kết nhiệm kỳ", "Kịch bản MC, báo cáo, hình ảnh hoạt động", "Chốt thời lượng báo cáo"],
    ["Kiện toàn, công bố nhân sự và bàn giao", "Slide nhân sự, biên bản, danh sách bàn giao", "Xác nhận người phát biểu"],
    ["Chúc mừng sinh nhật và hoạt động gắn kết", "Bánh, nến, quà, đạo cụ minigame", "Chốt trình tự cắt bánh"],
    ["Chụp ảnh tập thể và bế mạc", "Máy ảnh, sơ đồ đứng, danh sách khách", ""],
    ["Thu dọn và bàn giao địa điểm", "Danh sách thiết bị và vật tư", "Sau bế mạc"],
  ];
  const normalizeLabel = (value) => String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");

  const templates = [
    {
      match: /hackathon|minihack|demo day/i,
      refs: [
        hackathon,
        ["Agenda Demo Day mùa trước", hackathon[1] + "#gid=615279994"],
        ["Dự trù kinh phí mùa trước", hackathon[1] + "#gid=1985445284"],
        ["Kịch bản MC Demo Day", "https://docs.google.com/document/d/1G8-s__RM8Dadlut3WpZ-kmIqjj0tIHmSkt2qXujGqcw/edit"],
        ["Barem Demo Day", "https://docs.google.com/spreadsheets/d/15VkFkPAeKiYJfnqkg3kHRMh__TSfaUbWLUsKBTarfkM/edit"],
      ],
      timeline: [
        ["Mở màn + giới thiệu BGK, mentor và thể lệ", "MC, slide giới thiệu, quà khách mời", "Theo agenda cũ, dự kiến 7 phút"],
        ["Pitch & hỏi đáp cho từng đội", "Deck, demo dự phòng, barem, đồng hồ", "12 phút/đội theo mẫu cũ. Chốt lại theo số đội"],
        ["Chốt điểm vòng 1 và công bố hai đội vào vòng debate", "Bảng điểm, phiếu xác nhận BGK", "Dành thời gian đối soát điểm"],
        ["Debate, nhận xét và tổng hợp kết quả", "Câu hỏi, đồng hồ, mic, bảng chấm vòng 2", "Khoảng 20 phút theo agenda cũ"],
        ["Công bố giải, trao giải và chụp ảnh", "Giải thưởng, chứng nhận, máy ảnh", "Xác nhận thứ tự trao giải trước giờ G"],
      ],
      costs: [
        ["Bảng tên BGK", "Cái", 5, 4000],
        ["Barem chấm điểm in", "Bộ", 4, 500],
        ["Bảng Formex giải thưởng", "Cái", 2, 60000],
        ["Nước và bánh cho BGK", "Gói", 1, 80000],
        ["Quà mentor", "Suất", 3, 70000],
        ["Quà BGK", "Suất", 7, 70000],
        ["Giải quán quân", "Giải", 1, 1000000],
        ["Giải á quân", "Giải", 1, 500000],
      ],
      before: [
        [-24, "Chốt proposal, chủ đề, template nộp bài và barem chấm", "Inno"],
        [-21, "Mở đơn, kick-off, ghép đội và mở form nộp bài", "HR"],
        [-14, "Phản hồi proposal và ghép mentor với từng đội", "Inno"],
        [-10, "Chốt phòng chung kết, BGK và lịch mentoring", "PR"],
        [-3, "Thu slide, link demo và hồ sơ của các đội", "Inno"],
        [-1, "Chạy thử pitch, debate, tính điểm và xác nhận thứ tự diễn", "Event"],
      ],
      after: [
        [1, "Gửi kết quả, chứng nhận và lời cảm ơn BGK/mentor", "PR"],
        [3, "Lưu demo, hồ sơ đội, barem và số liệu tổng kết", "Inno"],
      ],
    },
    {
      match: anniversaryMatch,
      refs: [
        anniversary,
        ["Hồ sơ Kiện toàn + Sinh nhật", "https://drive.google.com/drive/folders/1hOBqZ9Sond0Z2UKgbI5-zeYtH8K-qnxJ"],
      ],
      costs: [["Bánh, nến và dụng cụ", "Gói"], ["Backdrop & trang trí", "Gói"], ["Quà tri ân", "Suất"], ["In biên bản, bảng tên và tài liệu", "Bộ"]],
      before: [
        [-14, "Chốt nhân sự kiện toàn, báo cáo nhiệm kỳ và người bàn giao", "HR"],
        [-7, "Mời cựu thành viên và chốt danh sách tham dự", "PR"],
        [-3, "Xác nhận bánh, trang trí, quà và kịch bản chụp ảnh", "Event"],
      ],
      after: [[1, "Lưu biên bản kiện toàn và cập nhật danh sách nhân sự", "HR"], [3, "Bàn giao hồ sơ, tài sản và quyền quản trị", "Event"]],
    },
    {
      match: /tuyển thành viên|phỏng vấn|onboarding|probation/i,
      refs: [recruitment, ["Timeline tuyển thành viên", recruitment[1] + "#gid=1532293524"]],
      timeline: [
        ["Đón thành viên và giới thiệu CLB", "Danh sách, slide giới thiệu, QR vào nhóm", "Xác nhận phòng và ca"],
        ["Giới thiệu các ban và hướng dẫn đầu việc thử sức", "Tài liệu từng ban, tiêu chí đánh giá", "Chốt người phụ trách từng nhóm"],
        ["Hỏi đáp, kết nối nhóm và chốt mốc tiếp theo", "Form phản hồi, đường dẫn tài liệu", "Công bố hạn và kênh hỗ trợ"],
      ],
      costs: [["Chân standee", "Cái", 1, 170000], ["In sticker", "Lô", 1, 380000]],
      before: [
        [-14, "Chốt tiêu chí, form vòng đơn và kế hoạch truyền thông", "HR"],
        [-7, "Chia ca, đặt phòng và chuẩn bị câu hỏi phỏng vấn", "HR"],
        [-2, "Chốt người hướng dẫn, tài liệu và đầu việc probation", "HR"],
      ],
      after: [[1, "Gửi kết quả hoặc tài liệu buổi gặp, cập nhật danh sách và nhóm", "HR"], [7, "Kiểm tra tiến độ probation và lấy phản hồi đợt đầu", "HR"]],
    },
    {
      match: /stellar|workshop|build with ai|bwai/i,
      refs: [stellar, ["Kịch bản kỹ thuật workshop mẫu", stellar[1] + "#gid=321268399"], ["Checklist workshop mẫu", stellar[1] + "#gid=1236599115"]],
      timeline: [
        ["Mở màn và giới thiệu khách mời", "Slide, quà diễn giả, mic", ""],
        ["Chia sẻ và demo của diễn giả", "Slide, bút chuyển slide, kết nối mạng", ""],
        ["Thực hành, hỏi đáp và minigame", "Tài khoản thực hành, quà minigame", ""],
        ["Check-out, trao quà và chụp ảnh", "QR phản hồi, quà, máy ảnh", ""],
      ],
      costs: [["Quà diễn giả", "Suất"], ["Quà minigame", "Suất"], ["Sticker, standee và in ấn", "Gói"], ["Nước và vật tư check-in", "Gói"]],
      before: [[-14, "Chốt đề cương, diễn giả, đối tác và phân công nhân sự", "PR"], [-7, "Đăng truyền thông, mở form và soạn kịch bản kỹ thuật", "PR"], [-2, "Chạy demo, kiểm tra tài khoản, ổ điện, loa và bút chuyển slide", "Event"]],
      after: [[1, "Gửi tài liệu thực hành và thư cảm ơn diễn giả", "PR"], [3, "Tổng hợp số check-in, check-out và phản hồi", "HR"]],
    },
  ];

  const fallback = {
    refs: [],
    timeline: [
      ["Khai mạc và phổ biến lịch trình", "Kịch bản MC, slide mở đầu", ""],
      ["Hoạt động chính và chuyển ca", "Vật tư theo hoạt động, danh sách phân ca", "Chừa thời gian chuyển cảnh"],
      ["Tổng kết, chụp ảnh và hướng dẫn ra về", "Máy ảnh, QR phản hồi", ""],
    ],
    costs: [["Vật tư và in ấn", "Gói"], ["Nước và hậu cần", "Gói"], ["Quà và đạo cụ hoạt động", "Gói"]],
    before: [[-7, "Chốt nội dung, địa điểm và nhân sự từng ca", "Event"]],
    after: [[2, "Gửi ảnh và recap cho thành viên tham dự", "PR"]],
  };

  function shiftDate(date, offset) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return "";
    const day = new Date(date + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() + offset);
    return Number.isFinite(day.getTime()) ? day.toISOString().slice(0, 10) : "";
  }

  const sharedClubRefs = [
    ["<GDG-HUST> Master Template Slide (96 trang)", "https://docs.google.com/presentation/d/1PAunmjL2CuiIuq2UxCU0IJHVG2zJXFrFo6kPFB5Q0zw/edit"],
    ["Kho Element Thiết kế CLB (SVG, Font, Logo)", "https://drive.google.com/drive/folders/1R17EX0CUI819TxS3r4-54jcf73_BMfD6"],
    ["Kho Slide tham khảo Gen 5 & Gen 6 (PR)", "https://drive.google.com/drive/folders/1zKBe2BLA1eElEynAe4t_QpXiV69kk0V6"],
    ["OPERATION TRAINING EP 1.0 (Mẫu Slide CLB)", "https://docs.google.com/presentation/d/1xGNIvJeFQP6_eD4IeNUPLdlBs6iEo--7x9Crzfs-HAI/edit"],
    ["OPERATION TRAINING EP 2.0 (Mẫu Slide CLB)", "https://docs.google.com/presentation/d/189lodTbM0N_f0H1uK2VcDe-uBPboOhzKa8z5oZN21HI/edit"],
  ];

  function getReferenceLinks(ev) {
    const template = templates.find(({ match }) => match.test(ev.name)) || fallback;
    return [previousSeason, ...template.refs, ...sharedClubRefs];
  }

  function createPlan(ev) {
    const template = templates.find(({ match }) => match.test(ev.name)) || fallback;
    const start = ev.date || "";
    const end = ev.endDate || start;
    const timeline = template.match === anniversaryMatch ? createAnniversaryTimeline(ev) : [
      ["Setup, tổng duyệt và kiểm tra phương án dự phòng", "Mic, slide, mạng, ổ cắm, bản offline", "T−45 phút"],
      ["Check-in và đón khách", "Danh sách, QR, bảng tên, sơ đồ", "T−20 phút"],
      ...template.timeline,
      ["Thu dọn và bàn giao địa điểm", "Danh sách thiết bị và vật tư", "Sau bế mạc"],
    ].map(([item, props, note], index) => ({
      id: `${ev.id}-ref-tl-${index}`, date: start, time: "", location: "", item, props,
      team: "Event", owner: "", supportOwner: "", status: "Chưa bắt đầu", note,
    }));

    const budget = [...template.costs, ["Dự phòng phát sinh", "Gói"]]
      .map(([item, unit, qty, unitPrice], index) => ({
        id: `${ev.id}-ref-bg-${index}`, item, category: "Hậu cần", unit,
        qty: qty ?? 1, unitPrice: unitPrice ?? 0, actual: 0,
        vendor: "", owner: "", payer: "Quỹ CLB", due: start, status: "Chờ duyệt",
        note: unitPrice ? "Mức tham khảo mùa trước. Kiểm tra báo giá và số lượng." : "Cần lấy báo giá",
      }));

    const checklist = [
      [-14, "Chốt phạm vi, người điều phối, địa điểm và mốc chính", "Event"],
      ...template.before,
      [-5, "Chốt dự trù, báo giá, đầu mối mua và quy trình nhận bill", "Event"],
      [-2, "Xác nhận danh sách khách, phân ca và kênh liên lạc BTC", "HR"],
      [-1, "Tổng duyệt, thử thiết bị và chuẩn bị bản offline", "Event"],
      [0, "Mở bàn check-in, rà người đến và ghi nhận phát sinh", "HR"],
      [0, "Điều phối theo timeline và ghi lại thay đổi tại hiện trường", "Event"],
      ...template.after,
      [1, "Thu hồi vật tư, đối soát bill và cập nhật thực chi", "Event"],
      [3, "Họp rút kinh nghiệm, tổng hợp phản hồi và lưu hồ sơ", "Event"],
    ].sort((a, b) => a[0] - b[0]).map(([offset, title, team], index) => ({
      id: `${ev.id}-ref-ck-${index}`, title, team, done: false, owner: "", spec: "",
      phase: offset < 0 ? "Trước sự kiện" : offset === 0 ? "Trong sự kiện" : "Sau sự kiện",
      priority: offset <= 0 ? "Cao" : "Trung bình", taskStatus: "Chưa bắt đầu",
      due: shiftDate(offset > 0 ? end : start, offset), note: "",
    }));

    const docs = getReferenceLinks(ev).map(([title, url], index) => ({
      id: `${ev.id}-ref-doc-${index}`, title, url, category: "Kế hoạch & Hành chính",
      team: "Chung", visibility: "admin", referenceOnly: true, note: "Tài liệu tham khảo mùa trước",
    }));
    return { timeline, budget, checklist, docs };
  }

  function createAnniversaryTimeline(ev) {
    return anniversarySlots.map(([time, item, props], index) => ({
      id: `${ev.id}-ann25-tl-${index + 1}`,
      date: ev.date || "",
      time, item, props, location: "", team: "Event",
      owner: "", supportOwner: "", status: "Chưa bắt đầu",
      docUrl: anniversary[1],
      note: "Khung giờ tham khảo từ masterplan 2025",
    }));
  }

  function applyAnniversaryTimeline(ev, workbook) {
    if (!anniversaryMatch.test(ev.name) || !ev.date || workbook.anniversaryTimelineVersion === 1) return false;
    const rows = workbook.timeline || [];
    const revised = createAnniversaryTimeline(ev);
    const prefix = ev.id + "-ref-tl-";
    const generatedIndexes = rows.map((row, index) => {
      const suffix = row.id?.startsWith(prefix) ? row.id.slice(prefix.length) : "";
      const original = /^\d+$/.test(suffix) && legacyAnniversaryRows[Number(suffix)];
      return original && row.item === original[0] && row.props === original[1] && (row.note || "") === original[2] &&
        (!row.date || row.date === ev.date) && (!row.team || row.team === "Event") && !row.location &&
        !row.time && !row.owner && !row.supportOwner && !row.docUrl && !row.outputUrl &&
        !row.custom && (!row.status || row.status === "Chưa bắt đầu") ? index : -1;
    }).filter((index) => index >= 0);

    const insertionIndex = generatedIndexes[0] ?? rows.length;
    const generated = new Set(generatedIndexes);
    const retained = rows.filter((_row, index) => !generated.has(index));
    const missing = [];
    for (const slot of revised) {
      const row = retained.find((candidate) => candidate.id === slot.id ||
        normalizeLabel(candidate.item) === normalizeLabel(slot.item));
      if (row) {
        if (!String(row.time || "").trim()) row.time = slot.time;
        if (!row.date) row.date = slot.date;
      } else {
        missing.push(slot);
      }
    }
    retained.splice(insertionIndex, 0, ...missing);
    workbook.timeline = retained;
    workbook.docs ||= [];
    const link = workbook.docs.find((doc) => doc.url === anniversary[1] ||
      doc.url?.includes("/1RtJl8jdE2Y5f7dR_0v1P_YIugfPbmO-J/"));
    if (link) {
      link.url = anniversary[1];
    } else {
      workbook.docs.push({
        id: `${ev.id}-ann25-source`, title: anniversary[0], url: anniversary[1],
        category: "Kế hoạch & Hành chính", team: "Chung", visibility: "admin", referenceOnly: true,
        note: "Timeline có giờ theo masterplan 2025",
      });
    }
    workbook.anniversaryTimelineVersion = 1;
    return true;
  }

  function applyPlan(ev, workbook) {
    if (workbook.referencePlanAdded) {
      applyAnniversaryTimeline(ev, workbook);
      return 0;
    }
    const plan = createPlan(ev);
    let added = 0;
    const label = { timeline: "item", budget: "item", checklist: "title", docs: "url" };
    for (const [tab, rows] of Object.entries(plan)) {
      workbook[tab] ||= [];
      const existing = new Set(workbook[tab].map((row) => String(row[label[tab]] || "").trim().toLowerCase()));
      for (const row of rows) {
        const key = row[label[tab]].trim().toLowerCase();
        if (existing.has(key)) continue;
        workbook[tab].push(row);
        existing.add(key);
        added += 1;
      }
    }
    workbook.referencePlanAdded = true;
    applyAnniversaryTimeline(ev, workbook);
    return added;
  }

  function rescheduleAnniversaryTimeline(workbook, eventId, oldDate, newDate) {
    if (!workbook?.anniversaryTimelineVersion || !newDate || newDate === oldDate) return;
    for (const row of workbook.timeline || []) {
      if (row.id?.startsWith(eventId + "-ann25-tl-") && row.date === oldDate) row.date = newDate;
    }
  }

  const referenceIds = new Set([previousSeason, anniversary, ...templates.flatMap((entry) => entry.refs || [])]
    .map(([, url]) => String(url || "").match(/\/(?:d|folders)\/([a-zA-Z0-9_-]+)/)?.[1]).filter(Boolean));
  referenceIds.add("1RtJl8jdE2Y5f7dR_0v1P_YIugfPbmO-J");

  function isPreviousSeasonLink(url) {
    const id = String(url || "").match(/\/(?:d|folders)\/([a-zA-Z0-9_-]+)/)?.[1];
    return referenceIds.has(id);
  }

  function isPreviousSeasonDoc(doc) {
    return Boolean(doc?.referenceOnly || isPreviousSeasonLink(doc?.url));
  }

  window.GDG_EVENT_PLAN = { getReferenceLinks, applyPlan, applyAnniversaryTimeline, rescheduleAnniversaryTimeline, isPreviousSeasonLink, isPreviousSeasonDoc };
})();
