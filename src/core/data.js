(function () {
  "use strict";

  const ROADMAP_URL = "";
  const MEMBER_SHEET_URL = "";
  const DESIGN_FOLDER_URL = "";

  const TASK_STATUSES = [
    "Chưa bắt đầu",
    "Đang làm",
    "Bị chặn",
    "Hoàn thành",
    "Hủy",
  ];

  const TASK_PRIORITIES = ["Cao", "Trung bình", "Thấp"];

  const EVENT_STATUSES = [
    "Chưa bắt đầu",
    "Đang làm",
    "Theo kế hoạch",
    "Dự kiến",
    "Chờ chốt ngày",
    "Đang chuẩn bị",
    "Hoàn thành",
    "Tạm dừng",
    "Hủy",
  ];

  const PR_ROLES = [
    "Ban Giám Khảo",
    "Mentor",
    "Khách mời / Diễn giả",
    "Support / Đối tác",
    "Nhà tài trợ",
  ];

  const PR_STATUSES = [
    "Đã lên list",
    "Đã gửi thư mời",
    "Đang trao đổi",
    "Đã xác nhận",
    "Từ chối",
  ];

  const TEAMS = {
    HR: {
      code: "HR",
      letter: "H",
      label: "Mảng HR",
      color: "green",
      tagline: "KeepTrack & Gắn kết CLB",
      desc: "Bảng KeepTrack thành viên và chăm sóc nhân sự.",
    },
    PR: {
      code: "PR",
      letter: "P",
      label: "Mảng PR",
      color: "red",
      tagline: "BGK · Mentor & Biên bản họp",
      desc: "Quản lý Mentor, BGK, khách mời theo từng sự kiện và biên bản cuộc họp CLB.",
    },
    Event: {
      code: "Event",
      letter: "E",
      label: "Mảng Event",
      color: "blue",
      tagline: "Mini-Sheet Sự kiện & Hậu cần",
      desc: "Timeline, Dự trù tài chính, Rủi ro và Checklist hậu cần.",
    },
    Inno: {
      code: "Inno",
      letter: "I",
      label: "Mảng Inno",
      color: "yellow",
      tagline: "Đổi mới · Ý tưởng & Điều phối",
      desc: "Nghiên cứu ý tưởng sáng tạo, đổi mới quy trình và điều phối chiến lược CLB.",
    },
  };

  const MEMBERS = window.GDG_MEMBERS || {
    CLUB_ROSTER: [],
    OPERATION_PROFILES: [],
  };

  const HK1_EVENTS = [];

  function detectGoogleDocKind(rawUrl) {
    const u = String(rawUrl || "").trim().toLowerCase();
    if (!u) {
      return { kind: "none", short: "Chưa gắn file", cta: "Gắn link", cls: "gw-badge-empty" };
    }
    if (u.includes("drive.google.com/drive/folders") || u.includes("drive.google.com/drive/u/")) {
      return { kind: "folder", short: "Drive Folder", cta: "Mở Folder Drive ↗", cls: "gw-badge-folder" };
    }
    if (u.includes("docs.google.com/spreadsheets")) {
      return { kind: "gsheet", short: "Google Sheet", cta: "Mở Google Sheet ↗", cls: "gw-badge-sheet" };
    }
    if (u.includes("docs.google.com/document")) {
      return { kind: "gdoc", short: "Google Docs", cta: "Mở Google Docs ↗", cls: "gw-badge-doc" };
    }
    if (u.includes("docs.google.com/presentation")) {
      return { kind: "gslides", short: "Google Slides", cta: "Mở Google Slides ↗", cls: "gw-badge-slides" };
    }
    if (u.includes("docs.google.com/forms") || u.includes("forms.gle/") || u.includes("goo.gle/")) {
      return { kind: "gform", short: "Google Form", cta: "Mở Google Form ↗", cls: "gw-badge-form" };
    }
    if (u.includes("canva.com/")) {
      return { kind: "canva", short: "Canva", cta: "Mở Canva ↗", cls: "gw-badge-canva" };
    }
    if (u.includes("colab.research.google.com")) {
      return { kind: "colab", short: "Google Colab", cta: "Mở Colab ↗", cls: "gw-badge-slides" };
    }
    return { kind: "link", short: "Link tài liệu", cta: "Mở tài liệu ↗", cls: "gw-badge-link" };
  }

  function createDefaultEventWorkbook(ev) {
    const timeline = [
      {
        id: `${ev.id}-tl-1`,
        date: ev.date || "",
        time: "08:00 – 09:00",
        location: "Khu vực Check-in / Hội trường",
        item: "Check-in & chuẩn bị không gian sự kiện",
        props: "Bàn check-in, Standee, Danh sách",
        team: "Event",
        owner: "",
        supportOwner: "",
        status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
        note: "",
      },
      {
        id: `${ev.id}-tl-2`,
        date: ev.date || "",
        time: "09:00 – 11:00",
        location: "Sân khấu chính",
        item: "Nội dung chính chương trình",
        props: "Mic, Slide trình chiếu, Bấm slide",
        team: "Event",
        owner: "",
        supportOwner: "",
        status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
        note: "",
      },
    ];

    const budget = [
      {
        id: `${ev.id}-bg-1`,
        item: "Hậu cần & nước uống sự kiện",
        category: "Hậu cần",
        unit: "Thùng",
        qty: 1,
        unitPrice: 500000,
        actual: 0,
        vendor: "",
        owner: "",
        payer: "Quỹ CLB",
        due: ev.date || "",
        status: "Chờ duyệt",
        note: "",
      },
    ];

    const risks = [
      {
        id: `${ev.id}-rk-1`,
        area: "Kỹ thuật & Thiết bị",
        risk: "Trục trặc thiết bị âm thanh / máy chiếu",
        likelihood: "Trung bình",
        level: "Trung bình",
        prevention: "Kiểm tra thiết bị trước giờ bắt đầu 45 phút",
        planB: "Chuẩn bị dây nối & loa dự phòng",
        owner: "",
        due: ev.date || "",
        status: "Đang theo dõi",
        note: "",
      },
    ];

    const checklist = [
      {
        id: `${ev.id}-ck-1`,
        done: ev.status === "Hoàn thành",
        phase: "Trước sự kiện",
        title: "Xác nhận phòng & cơ sở vật chất",
        spec: "1 phòng hội trường + âm thanh",
        priority: "Cao",
        team: "Event",
        owner: "",
        due: ev.date || "",
        note: "",
      },
    ];

    const docs = [];
    if (ev && ev.driveFolderUrl) {
      docs.push({
        id: `${ev.id}-doc-folder`,
        title: `Folder Drive tổng hợp — ${ev.name}`,
        category: "Kế hoạch & Hành chính",
        team: "Chung",
        visibility: "all",
        url: ev.driveFolderUrl,
        note: "Thư mục lưu trữ toàn bộ Docs, Sheets & ấn phẩm sự kiện",
      });
    }
    if (ev && ev.url) {
      docs.push({
        id: `${ev.id}-doc-master`,
        title: `Masterplan / Sheet gốc — ${ev.name}`,
        category: "Kế hoạch & Hành chính",
        team: "Chung",
        visibility: "all",
        url: ev.url,
        note: "File Google Sheet điều phối chính của sự kiện",
      });
    }

    return { timeline, budget, risks, checklist, docs };
  }

  const SEED_TASKS = [];
  const SEED_HR_TRACKER = {
    columns: [
      { id: "col_cmt1", label: "Cmt bài Onboarding", type: "Bài đăng", date: "2026-11-24", locked: false },
      { id: "col_cmt2", label: "Cmt bài Teaser Hack", type: "Bài đăng", date: "2026-11-27", locked: false },
      { id: "col_meet1", label: "Tham gia Họp CLB", type: "Điểm danh", date: "2026-11-25", locked: true },
      { id: "col_photo", label: "Đăng ký Chụp ảnh", type: "Sự kiện", date: "2026-12-06", locked: false },
      { id: "col_shirt", label: "Đóng tiền áo CLB", type: "Tài chính", date: "2026-12-01", locked: false },
    ],
    checks: {},
    notes: {},
  };
  const SEED_PR_PARTNERS = [];
  const SEED_MEETINGS = [];
  const SEED_NOTIFICATIONS = [];

  window.GDG_DATA = {
    ROADMAP_URL,
    MEMBER_SHEET_URL,
    DESIGN_FOLDER_URL,
    TASK_STATUSES,
    TASK_PRIORITIES,
    EVENT_STATUSES,
    PR_ROLES,
    PR_STATUSES,
    TEAMS,
    SEED_PROFILES: MEMBERS.OPERATION_PROFILES,
    CLUB_ROSTER: MEMBERS.CLUB_ROSTER,
    HK1_EVENTS,
    createDefaultEventWorkbook,
    detectGoogleDocKind,
    SEED_TASKS,
    SEED_HR_TRACKER,
    SEED_PR_PARTNERS,
    SEED_MEETINGS,
    SEED_NOTIFICATIONS,
  };
})();
