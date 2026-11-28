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
  };

  const MEMBERS = window.GDG_MEMBERS || {
    CLUB_ROSTER: [],
    OPERATION_PROFILES: [],
  };

  const HK1_EVENTS = [];

  function createDefaultEventWorkbook(ev) {
    const timeline = [
      {
        id: `${ev.id}-tl-1`,
        time: "08:00 – 09:00",
        item: "Check-in & chuẩn bị không gian sự kiện",
        team: "Event",
        owner: "",
        status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
        note: "",
      },
      {
        id: `${ev.id}-tl-2`,
        time: "09:00 – 11:00",
        item: "Nội dung chính chương trình",
        team: "Event",
        owner: "",
        status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
        note: "",
      },
    ];

    const budget = [
      {
        id: `${ev.id}-bg-1`,
        item: "Hậu cần & nước uống sự kiện",
        category: "Hậu cần",
        qty: 1,
        unitPrice: 500000,
        actual: 0,
        status: "Chờ duyệt",
        note: "",
      },
    ];

    const risks = [
      {
        id: `${ev.id}-rk-1`,
        risk: "Trục trặc thiết bị âm thanh / máy chiếu",
        level: "Trung bình",
        prevention: "Kiểm tra thiết bị trước giờ bắt đầu 45 phút",
        planB: "Chuẩn bị dây nối & loa dự phòng",
        owner: "",
        status: "Đang theo dõi",
      },
    ];

    const checklist = [
      {
        id: `${ev.id}-ck-1`,
        done: ev.status === "Hoàn thành",
        title: "Xác nhận phòng & cơ sở vật chất",
        team: "Event",
        owner: "",
        due: ev.date || "",
        note: "",
      },
    ];

    return { timeline, budget, risks, checklist };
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
    SEED_TASKS,
    SEED_HR_TRACKER,
    SEED_PR_PARTNERS,
    SEED_MEETINGS,
    SEED_NOTIFICATIONS,
  };
})();
