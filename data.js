(function () {
  "use strict";

  const ROADMAP_URL =
    "https://docs.google.com/spreadsheets/d/1mcC2i4sPh64Bk3qGGMUzCI1mVGeCCc8qZ9B12QtUGCM/edit";

  const MEMBER_SHEET_URL =
    "https://docs.google.com/spreadsheets/d/16MXRHazrwdQhdnNF4Eor9tRsXUqoQA7Xe5-8EHTTfN0/edit";

  const DESIGN_FOLDER_URL =
    "https://drive.google.com/drive/folders/1R17EX0CUI819TxS3r4-54jcf73_BMfD6";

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
      desc: "Bảng KeepTrack 117 thành viên (tick cmt bài, điểm danh họp/sự kiện, tiền áo) và chăm sóc nhân sự.",
    },
    PR: {
      code: "PR",
      letter: "P",
      label: "Mảng PR",
      color: "red",
      tagline: "BGK · Mentor & Biên bản họp",
      desc: "Sheet quản lý Mentor, BGK, khách mời theo từng sự kiện và lưu lịch sử + báo cáo cuộc họp CLB.",
    },
    Event: {
      code: "Event",
      letter: "E",
      label: "Mảng Event",
      color: "blue",
      tagline: "Mini-Sheet Sự kiện & Hậu cần",
      desc: "Mỗi sự kiện có sẵn trang Timeline, Dự trù tài chính, Rủi ro và Checklist hậu cần để điều phối.",
    },
  };

  const MEMBERS = window.GDG_MEMBERS || {
    CLUB_ROSTER: [],
    OPERATION_PROFILES: [],
  };

  const HK1_EVENTS = [
    {
      id: "hk1-2",
      name: "Bonding tổng kết nhiệm kỳ",
      date: "2026-09-05",
      endDate: "2026-09-06",
      status: "Hoàn thành",
      type: "Key event",
      phase: "Chuẩn bị năm học mới",
      note: "",
      url: "",
      lockedForMembers: true,
    },
    {
      id: "hk1-7",
      name: "Tuyển thành viên Gen 6 · Mở đơn",
      date: "2026-09-14",
      endDate: "2026-09-27",
      status: "Hoàn thành",
      type: "Key event",
      phase: "Tuyển thành viên Gen 6",
      note: "",
      url: "",
      lockedForMembers: true,
    },
    {
      id: "hk1-4",
      name: "HUST Club Day",
      date: "2026-09-26",
      endDate: "2026-09-26",
      status: "Hoàn thành",
      type: "Key event",
      phase: "Tuyển thành viên Gen 6",
      note: "",
      url: "",
      lockedForMembers: true,
    },
    {
      id: "hk1-9",
      name: "Phỏng vấn tuyển Gen 6",
      date: "2026-10-01",
      endDate: "2026-10-04",
      status: "Hoàn thành",
      type: "Key event",
      phase: "Tuyển thành viên Gen 6",
      note: "",
      url: "",
      lockedForMembers: true,
    },
    {
      id: "hk1-12",
      name: "Kick-off Probation Gen 6",
      date: "2026-10-12",
      endDate: "2026-10-12",
      status: "Hoàn thành",
      type: "Key event",
      phase: "Probation trước giữa kỳ",
      note: "",
      url: "",
      lockedForMembers: true,
    },
    {
      id: "hk1-36",
      name: "Onboarding Gen 6",
      date: "2026-12-01",
      endDate: "2026-12-01",
      status: "Đang chuẩn bị",
      type: "Key event",
      phase: "Chụp ảnh, kiện toàn và Sinh nhật CLB, Giáng sinh",
      note: "Cần chốt phòng B1/D3 và chuẩn bị bộ welcome kit cho Gen 6.",
      url: "",
      lockedForMembers: false,
    },
    {
      id: "hk1-38",
      name: "Chụp ảnh CLB",
      date: "2026-12-06",
      endDate: "2026-12-06",
      status: "Chưa bắt đầu",
      type: "Deadline",
      phase: "Chụp ảnh, kiện toàn và Sinh nhật CLB, Giáng sinh",
      note: "HR tổng hợp size áo & xác nhận quân số chụp ảnh tại khuôn viên B1 – Thư viện.",
      url: "",
      lockedForMembers: false,
    },
    {
      id: "hk1-40",
      name: "Kiện toàn + Sinh nhật CLB",
      date: "2026-12-10",
      endDate: "2026-12-10",
      status: "Chờ chốt ngày",
      type: "Key event",
      phase: "Chụp ảnh, kiện toàn và Sinh nhật CLB, Giáng sinh",
      note: "Roadmap ghi 10/12, bảng hành chính ghi 19/12 · Chờ chốt.",
      url: "",
      lockedForMembers: false,
    },
    {
      id: "hk1-33",
      name: "Internal Hackathon · Demo Day",
      date: "2026-12-15",
      endDate: "2026-12-15",
      status: "Đang chuẩn bị",
      type: "Key event",
      phase: "Internal Hackathon",
      note: "Roadmap và timeline chi tiết ghi 15/12, bảng hành chính ghi 13/12.",
      url: "https://docs.google.com/spreadsheets/d/186i0NOKTBJ_IStpO9hA2Y-lG7c2trUY_2NWc54Lynps/edit",
      lockedForMembers: false,
    },
    {
      id: "hk1-35",
      name: "MiniHack HUST × VinUni",
      date: "2026-12-19",
      endDate: "2026-12-19",
      status: "Chưa bắt đầu",
      type: "Key event",
      phase: "Minihack GDG HUST x GDG Vinuni",
      note: "",
      url: "",
      lockedForMembers: false,
    },
    {
      id: "hk1-42",
      name: "Giáng sinh CLB",
      date: "2026-12-22",
      endDate: "2026-12-22",
      status: "Chưa bắt đầu",
      type: "Event",
      phase: "Chụp ảnh, kiện toàn và Sinh nhật CLB, Giáng sinh",
      note: "",
      url: "",
      lockedForMembers: false,
    },
    {
      id: "hk1-45",
      name: "Bonding HK1",
      date: "2027-01-23",
      endDate: "2027-01-24",
      status: "Dự kiến",
      type: "Dự kiến",
      phase: "Sau thi cuối kỳ",
      note: "",
      url: "",
      lockedForMembers: false,
    },
  ];

  function createDefaultEventWorkbook(ev) {
    const isHack = /hackathon|minihack/i.test(ev.name);
    const isOnboarding = /onboarding/i.test(ev.name);
    const isBirthday = /sinh nhật|kiện toàn/i.test(ev.name);

    const timeline = isHack
      ? [
          {
            id: `${ev.id}-tl-1`,
            time: "08:00 – 08:30",
            item: "Check-in thí sinh, BGK & Mentor, phát thẻ tên",
            team: "HR",
            owner: "Nguyễn Đăng Khoa",
            status: "Chưa bắt đầu",
            note: "Chuẩn bị 2 bàn check-in tại sảnh B1",
          },
          {
            id: `${ev.id}-tl-2`,
            time: "08:30 – 09:00",
            item: "Khai mạc, giới thiệu thể lệ & Ban Giám Khảo",
            team: "PR",
            owner: "Nguyễn Anh Kiệt",
            status: "Chưa bắt đầu",
            note: "Đón BGK vào hàng ghế đầu, kiểm tra mic",
          },
          {
            id: `${ev.id}-tl-3`,
            time: "09:00 – 11:30",
            item: "Pitching & Demo sản phẩm các đội thi",
            team: "Event",
            owner: "Đào Nguyễn Tuấn Nghĩa",
            status: "Chưa bắt đầu",
            note: "5 phút demo + 3 phút Q&A mỗi đội",
          },
          {
            id: `${ev.id}-tl-4`,
            time: "11:30 – 12:00",
            item: "Tổng kết điểm, trao giải & chụp ảnh lưu niệm",
            team: "Event",
            owner: "Phạm Khánh Ly",
            status: "Chưa bắt đầu",
            note: "Chuẩn bị giấy chứng nhận và quà BGK",
          },
        ]
      : isOnboarding
      ? [
          {
            id: `${ev.id}-tl-1`,
            time: "18:00 – 18:20",
            item: "Check-in thành viên Gen 6 & phát sticker GDG-HUST",
            team: "HR",
            owner: "Nguyễn Đăng Khoa",
            status: "Đang làm",
            note: "Tick danh sách điểm danh trực tiếp trên HR KeepTrack",
          },
          {
            id: `${ev.id}-tl-2`,
            time: "18:20 – 19:00",
            item: "Giới thiệu văn hóa CLB, cơ cấu 4 Ban & lộ trình HK1",
            team: "Event",
            owner: "Hoàng Dạ Ngọc",
            status: "Đang làm",
            note: "Slide giới thiệu + video recap nhiệm kỳ",
          },
          {
            id: `${ev.id}-tl-3`,
            time: "19:00 – 19:45",
            item: "Mini-game phá băng & giao lưu giữa các mảng",
            team: "Event",
            owner: "Đào Nguyễn Tuấn Nghĩa",
            status: "Chưa bắt đầu",
            note: "Chia nhóm ngẫu nhiên trộn Gen 4-5-6",
          },
          {
            id: `${ev.id}-tl-4`,
            time: "19:45 – 20:15",
            item: "Chụp ảnh ra mắt Gen 6 & dọn dẹp phòng",
            team: "HR",
            owner: "Phạm Lê An Nhân",
            status: "Chưa bắt đầu",
            note: "Bàn giao phòng sạch trước 20:30",
          },
        ]
      : [
          {
            id: `${ev.id}-tl-1`,
            time: "T-7 ngày",
            item: "Chốt địa điểm, nhân sự trực & kịch bản chi tiết",
            team: "Event",
            owner: "Đào Nguyễn Tuấn Nghĩa",
            status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
            note: "Xác nhận với Ban Điều Hành",
          },
          {
            id: `${ev.id}-tl-2`,
            time: "T-3 ngày",
            item: "Chốt danh sách tham gia & xác nhận khách mời / mentor",
            team: "PR",
            owner: "Nguyễn Anh Kiệt",
            status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
            note: "Gửi mail nhắc lịch & bản đồ phòng",
          },
          {
            id: `${ev.id}-tl-3`,
            time: "Ngày diễn ra",
            item: "Check-in, vận hành chương trình & chụp ảnh truyền thông",
            team: "Event",
            owner: "Phạm Thế Trường",
            status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
            note: "Kiểm tra âm thanh, máy chiếu trước 45 phút",
          },
          {
            id: `${ev.id}-tl-4`,
            time: "T+2 ngày",
            item: "Quyết toán thu chi & viết báo cáo tổng kết sự kiện",
            team: "HR",
            owner: "Nguyễn Đăng Khoa",
            status: ev.status === "Hoàn thành" ? "Hoàn thành" : "Chưa bắt đầu",
            note: "Lưu hóa đơn & rút kinh nghiệm",
          },
        ];

    const budget = isHack
      ? [
          {
            id: `${ev.id}-bg-1`,
            item: "In ấn Standee, Backdrop & Thẻ tên BTC/Thí sinh",
            category: "In ấn",
            qty: 1,
            unitPrice: 850000,
            actual: 0,
            status: "Chờ duyệt",
            note: "Gửi file in cho Marcom trước T-4",
          },
          {
            id: `${ev.id}-bg-2`,
            item: "Teabreak & Nước uống (Thí sinh + BGK + BTC)",
            category: "Hậu cần",
            qty: 60,
            unitPrice: 25000,
            actual: 0,
            status: "Chờ duyệt",
            note: "Bánh ngọt + nước suối",
          },
          {
            id: `${ev.id}-bg-3`,
            item: "Quà cảm ơn BGK & Mentor (5 suất)",
            category: "Quà tặng",
            qty: 5,
            unitPrice: 180000,
            actual: 0,
            status: "Chờ duyệt",
            note: "PR phối hợp chuẩn bị thiệp cảm ơn",
          },
          {
            id: `${ev.id}-bg-4`,
            item: "Giải thưởng Nhất / Nhì / Ba Hackathon",
            category: "Giải thưởng",
            qty: 1,
            unitPrice: 2500000,
            actual: 0,
            status: "Chờ duyệt",
            note: "Cân đối quỹ CLB & nhà tài trợ",
          },
        ]
      : isBirthday
      ? [
          {
            id: `${ev.id}-bg-1`,
            item: "Bánh sinh nhật GDG-HUST & nến",
            category: "Hậu cần",
            qty: 1,
            unitPrice: 650000,
            actual: 0,
            status: "Chờ duyệt",
            note: "Đặt bánh tone 4 màu Google",
          },
          {
            id: `${ev.id}-bg-2`,
            item: "Đồ ăn nhẹ, nước ngọt & trang trí phòng",
            category: "Hậu cần",
            qty: 50,
            unitPrice: 30000,
            actual: 0,
            status: "Chờ duyệt",
            note: "Bóng bay, dây đèn, banner",
          },
          {
            id: `${ev.id}-bg-3`,
            item: "In ấn giấy chứng nhận kiện toàn & sticker",
            category: "In ấn",
            qty: 40,
            unitPrice: 15000,
            actual: 0,
            status: "Chờ duyệt",
            note: "Bản mềm từ Marcom Design",
          },
        ]
      : [
          {
            id: `${ev.id}-bg-1`,
            item: "Nước uống & đồ ăn nhẹ cho thành viên",
            category: "Hậu cần",
            qty: 40,
            unitPrice: 20000,
            actual: ev.status === "Hoàn thành" ? 780000 : 0,
            status: ev.status === "Hoàn thành" ? "Đã quyết toán" : "Chờ duyệt",
            note: "Mua tại siêu thị gần Bách Khoa",
          },
          {
            id: `${ev.id}-bg-2`,
            item: "In ấn sticker, thẻ tên & tài liệu",
            category: "In ấn",
            qty: 1,
            unitPrice: 350000,
            actual: ev.status === "Hoàn thành" ? 320000 : 0,
            status: ev.status === "Hoàn thành" ? "Đã quyết toán" : "Chờ duyệt",
            note: "Kiểm tra số lượng trước T-2",
          },
          {
            id: `${ev.id}-bg-3`,
            item: "Dự phòng phát sinh (10%)",
            category: "Dự phòng",
            qty: 1,
            unitPrice: 200000,
            actual: 0,
            status: "Dự phòng",
            note: "Chỉ chi khi có xác nhận Trưởng ban Operation",
          },
        ];

    const risks = [
      {
        id: `${ev.id}-rk-1`,
        risk: "Trễ giờ check-in hoặc trục trặc máy chiếu / micro / HDMI",
        level: "Cao",
        prevention: "Đến sớm 45 phút test thiết bị, chuẩn bị sẵn 2 dây HDMI + bộ chuyển Type-C",
        planB: "Dùng loa di động dự phòng & chiếu slide qua laptop backup đã tải offline",
        owner: "Phạm Thế Trường",
        status: "Đang theo dõi",
      },
      {
        id: `${ev.id}-rk-2`,
        risk: "Thành viên / Khách mời xác nhận trễ hoặc đột xuất vắng mặt",
        level: "Trung bình",
        prevention: "Gửi email nhắc lịch trước 48h và 6h, xác nhận lại qua Messenger/SĐT",
        planB: "Sắp xếp danh sách nhân sự/mentor dự bị từ Core Gen 4-5",
        owner: "Nguyễn Anh Kiệt",
        status: "Đang theo dõi",
      },
      {
        id: `${ev.id}-rk-3`,
        risk: "Chi phí hậu cần vượt dự trù ban đầu",
        level: "Thấp",
        prevention: "Khảo sát báo giá tối thiểu 2 nhà cung cấp trước khi đặt cọc",
        planB: "Cắt giảm hạng mục trang trí phụ và dùng quỹ dự phòng 10%",
        owner: "Ninh Thị Thùy Dương",
        status: "Đã kiểm soát",
      },
    ];

    const checklist = [
      {
        id: `${ev.id}-ck-1`,
        done: ev.status === "Hoàn thành",
        title: "Đăng ký mượn phòng / xác nhận địa điểm tổ chức",
        team: "Event",
        owner: "Đào Nguyễn Tuấn Nghĩa",
        due: ev.date || "",
        note: "Nộp giấy mượn phòng trước 5 ngày",
      },
      {
        id: `${ev.id}-ck-2`,
        done: ev.status === "Hoàn thành",
        title: "Chốt danh sách tham gia & gửi form điểm danh",
        team: "HR",
        owner: "Nguyễn Đăng Khoa",
        due: ev.date || "",
        note: "Đồng bộ với bảng HR KeepTrack",
      },
      {
        id: `${ev.id}-ck-3`,
        done: ev.status === "Hoàn thành",
        title: "Gửi thư mời & xác nhận lịch BGK / Mentor / Khách mời",
        team: "PR",
        owner: "Nguyễn Anh Kiệt",
        due: ev.date || "",
        note: "Cập nhật trạng thái ở tab BGK & Mentor",
      },
      {
        id: `${ev.id}-ck-4`,
        done: ev.status === "Hoàn thành",
        title: "Chuẩn bị thiết bị (dây nối, loa, nước, thẻ tên, quà)",
        team: "Event",
        owner: "Phạm Khánh Ly",
        due: ev.date || "",
        note: "Đóng gói sẵn vào tối hôm trước",
      },
    ];

    return { timeline, budget, risks, checklist };
  }

  const SEED_TASKS = [
    {
      id: "t1",
      title: "Theo dõi tương tác bài đăng CLB",
      team: "HR",
      audience: "person",
      owner: "NS-19",
      support: "NS-20",
      due: "2026-12-03",
      priority: "Cao",
      eventId: "hk1-36",
      status: "Đang làm",
      detail: "Tổng hợp những bạn chưa tương tác trên HR KeepTrack và nhắc theo mốc.",
      progress: {},
      lastNudgedAt: "2026-11-27T13:00:00Z",
    },
    {
      id: "t2",
      title: "Đối soát tiền áo CLB Gen 6",
      team: "HR",
      audience: "team",
      owner: "",
      support: "",
      due: "",
      priority: "Trung bình",
      eventId: "hk1-38",
      status: "Chưa bắt đầu",
      detail: "Cập nhật danh sách đã nộp và các khoản còn thiếu trước buổi chụp ảnh CLB.",
      progress: {},
      lastNudgedAt: "",
    },
    {
      id: "t3",
      title: "Theo dõi & xác nhận BGK và Mentor Hackathon",
      team: "PR",
      audience: "person",
      owner: "NS-23",
      support: "NS-24",
      due: "",
      priority: "Cao",
      eventId: "hk1-33",
      status: "Chưa bắt đầu",
      detail: "Lên danh sách BGK/Mentor, chốt lịch và cập nhật trạng thái vào Sheet PR.",
      progress: {},
      lastNudgedAt: "2026-11-27T13:15:00Z",
    },
    {
      id: "t4",
      title: "Lập timeline & dự trù hậu cần Onboarding Gen 6",
      team: "Event",
      audience: "person",
      owner: "NS-10",
      support: "NS-11",
      due: "2026-11-29",
      priority: "Cao",
      eventId: "hk1-36",
      status: "Đang làm",
      detail: "Hoàn thiện Run of Show và checklist thiết bị trong Mini-Sheet sự kiện Onboarding Gen 6.",
      progress: {},
      lastNudgedAt: "",
    },
  ];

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

  // Seed realistic initial ticks for a subset of members so HR sees live percentages immediately
  (MEMBERS.CLUB_ROSTER || []).forEach((m, idx) => {
    const isOp = m.ban === "Operation" || m.ban === "Inno";
    SEED_HR_TRACKER.checks[m.id] = {
      col_cmt1: isOp ? idx % 4 !== 0 : idx % 3 !== 0,
      col_cmt2: isOp ? idx % 3 !== 0 : idx % 2 === 0,
      col_meet1: isOp ? true : idx % 5 !== 0,
      col_photo: idx % 3 !== 1,
      col_shirt: m.gen !== 6 ? true : idx % 2 === 0,
    };
  });

  const SEED_PR_PARTNERS = [
    {
      id: "pr-1",
      eventId: "hk1-33",
      name: "Anh Nguyễn Minh Hoàng",
      role: "Ban Giám Khảo",
      org: "Google Developer Expert · Cloud",
      contact: "hoang.gde@example.com",
      status: "Đã xác nhận",
      prOwner: "Nguyễn Anh Kiệt",
      note: "Xác nhận chấm Demo Day 15/12, cần gửi bộ tiêu chí chấm điểm trước T-3.",
    },
    {
      id: "pr-2",
      eventId: "hk1-33",
      name: "Chị Lê Thảo Vy",
      role: "Mentor",
      org: "Alumni GDG-HUST Gen 2 · Tech Lead",
      contact: "vy.le@example.com",
      status: "Đã gửi thư mời",
      prOwner: "Trần Trọng Đạt",
      note: "Hỗ trợ review kiến trúc & pitch deck cho các đội Mobile/Web.",
    },
    {
      id: "pr-3",
      eventId: "hk1-35",
      name: "Ban Điều Hành GDG on Campus VinUni",
      role: "Support / Đối tác",
      org: "GDG on Campus VinUni",
      contact: "gdg.vinuni@example.com",
      status: "Đang trao đổi",
      prOwner: "Nguyễn Anh Kiệt",
      note: "Thống nhất khung giờ MiniHack chung 19/12 và chia sẻ đầu mối truyền thông.",
    },
    {
      id: "pr-4",
      eventId: "hk1-40",
      name: "Đại diện Alumni Gen 1 – Gen 3",
      role: "Khách mời / Diễn giả",
      org: "Cựu thành viên GDG-HUST",
      contact: "alumni.gdghust@example.com",
      status: "Đã lên list",
      prOwner: "Trần Trọng Đạt",
      note: "Gửi thiệp mời ngay sau khi chốt ngày 10/12 hay 19/12.",
    },
  ];

  const SEED_MEETINGS = [
    {
      id: "mt-1",
      date: "2026-11-25",
      title: "Họp Ban Operation chuẩn bị chuỗi sự kiện Tháng 12",
      scope: "Ban Operation",
      recorder: "Nguyễn Anh Kiệt (PR)",
      attendees: "Ninh Thị Thùy Dương, Nguyễn Thị Tâm Thư, toàn bộ Gen 4–6 mảng HR · PR · Event (18/22)",
      summary:
        "Rà soát toàn bộ 6 mốc sự kiện tháng 12 gồm Onboarding Gen 6 (01/12), Chụp ảnh CLB (06/12), Kiện toàn + Sinh nhật CLB, Internal Hackathon (15/12), MiniHack HUST × VinUni (19/12) và Giáng sinh CLB (22/12).",
      decisions:
        "1) Chốt Onboarding Gen 6 diễn ra tối 01/12.\n2) HR triển khai bảng KeepTrack 117 thành viên để theo dõi tương tác & tiền áo.\n3) PR gửi thư mời BGK/Mentor Hackathon trước 02/12 và giữ nhiệm vụ ghi biên bản + gửi báo cáo sau mỗi buổi họp CLB.",
      actionItems: [
        {
          id: "ai-1",
          text: "Chốt phòng & hoàn thiện kịch bản Onboarding Gen 6",
          team: "Event",
          ownerId: "NS-10",
          due: "2026-11-29",
          convertedTaskId: "t4",
        },
        {
          id: "ai-2",
          text: "Rà soát danh sách thành viên chưa đóng tiền áo trước 06/12",
          team: "HR",
          ownerId: "NS-19",
          due: "2026-12-02",
          convertedTaskId: "",
        },
        {
          id: "ai-3",
          text: "Gửi thư mời đợt 1 cho Mentor & BGK Internal Hackathon",
          team: "PR",
          ownerId: "NS-23",
          due: "2026-12-03",
          convertedTaskId: "t3",
        },
      ],
      postReport:
        "[BÁO CÁO SAU HỌP · BAN OPERATION 25/11]\n- Đã thống nhất lộ trình 6 sự kiện tháng 12.\n- Mảng Event tập trung Onboarding Gen 6 (01/12) và chuẩn bị Mini-Sheet ngân sách.\n- Mảng HR theo dõi tương tác bài đăng & đối soát tiền áo trên bảng KeepTrack.\n- Mảng PR hoàn thiện danh sách BGK/Mentor Hackathon và chốt ngày Kiện toàn với BĐH.",
    },
    {
      id: "mt-2",
      date: "2026-11-18",
      title: "Họp toàn CLB tổng kết Probation Gen 6 & Kick-off Hackathon",
      scope: "Toàn CLB",
      recorder: "Trần Trọng Đạt (PR)",
      attendees: "Ban Điều Hành, Ban Developer, Marcom, Operation, Inno (96/117 thành viên)",
      summary:
        "Đánh giá kết quả giai đoạn Probation của Gen 6, phổ biến thể lệ Internal Hackathon và phân công phối hợp giữa Marcom – Operation – Developer.",
      decisions:
        "1) 100% bạn hoàn thành tốt Probation sẽ chính thức tham gia Onboarding Gen 6.\n2) Mở đơn lập đội Internal Hackathon từ cuối tháng 11.\n3) Thống nhất sử dụng bộ màu & tài nguyên Design chính thức của GDG-HUST trên mọi ấn phẩm.",
      actionItems: [
        {
          id: "ai-4",
          text: "Cập nhật danh sách điểm danh toàn CLB vào HR KeepTrack",
          team: "HR",
          ownerId: "NS-20",
          due: "2026-11-30",
          convertedTaskId: "",
        },
      ],
      postReport:
        "[BÁO CÁO SAU HỌP TOÀN CLB 18/11]\n- Chúc mừng Gen 6 hoàn thành xuất sắc giai đoạn Probation!\n- Các ban bắt đầu triển khai Internal Hackathon · Demo Day (dự kiến 15/12).\n- Mọi thành viên chú ý tương tác bài đăng truyền thông và chuẩn bị cho buổi Chụp ảnh CLB 06/12.",
    },
  ];

  const SEED_NOTIFICATIONS = [
    {
      id: "nt-1",
      recipientId: "NS-19",
      recipientEmail: "khoapolyglot@gmail.com",
      senderName: "Ninh Thị Thùy Dương",
      senderTitle: "Trưởng ban Operation",
      taskId: "t1",
      taskTitle: "Theo dõi tương tác bài đăng CLB",
      message:
        "Trưởng ban Operation (Ninh Thị Thùy Dương) vừa giao bạn công việc mới: \"Theo dõi tương tác bài đăng CLB\" — Vào check ngay nhé!",
      createdAt: "2026-11-27T13:00:00Z",
      read: false,
      emailSentVia: "Đã tạo thông báo hệ thống + sẵn sàng gửi Gmail",
    },
    {
      id: "nt-2",
      recipientId: "NS-23",
      recipientEmail: "kietn6670@gmail.com",
      senderName: "Ninh Thị Thùy Dương",
      senderTitle: "Trưởng ban Operation",
      taskId: "t3",
      taskTitle: "Theo dõi & xác nhận BGK và Mentor Hackathon",
      message:
        "Trưởng ban Operation (Ninh Thị Thùy Dương) vừa giao bạn công việc mới: \"Theo dõi & xác nhận BGK và Mentor Hackathon\" — Vào check ngay nhé!",
      createdAt: "2026-11-27T13:15:00Z",
      read: false,
      emailSentVia: "Đã tạo thông báo hệ thống + sẵn sàng gửi Gmail",
    },
    {
      id: "nt-3",
      recipientId: "NS-10",
      recipientEmail: "nghiatuandao@gmail.com",
      senderName: "Ninh Thị Thùy Dương",
      senderTitle: "Trưởng ban Operation",
      taskId: "t4",
      taskTitle: "Lập timeline & dự trù hậu cần Onboarding Gen 6",
      message:
        "Trưởng ban Operation (Ninh Thị Thùy Dương) vừa giao bạn công việc mới: \"Lập timeline & dự trù hậu cần Onboarding Gen 6\" (Hạn 29/11) — Vào check ngay nhé!",
      createdAt: "2026-11-27T13:20:00Z",
      read: false,
      emailSentVia: "Đã tạo thông báo hệ thống + sẵn sàng gửi Gmail",
    },
  ];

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
