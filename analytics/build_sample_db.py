#!/usr/bin/env python3
"""
Build a zero-PII, 3NF-compliant SQLite analytical database from `db/schema.sql`.
Mirrors the exact structure exported by the live `#analytics` ("Tải .sqlite") button
in GDG-HUST Operation Hub, seeded with official Gen 6.0 recruitment figures (387 -> 59)
and HK1 2026 club event/task/budget/risk records.

Usage:
    python3 analytics/build_sample_db.py
    python3 analytics/build_sample_db.py --out analytics/data/gdg-hust-operation-3nf.sqlite
"""
from __future__ import annotations

import argparse
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT / "db" / "schema.sql"
DEFAULT_OUT = ROOT / "analytics" / "data" / "gdg-hust-operation-3nf.sqlite"


def build_database(out_path: Path) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.exists():
        out_path.unlink()

    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    conn = sqlite3.connect(out_path)
    try:
        conn.executescript(schema_sql)

        # 1. Departments (3NF lookup)
        conn.executemany(
            "INSERT INTO departments (dept_code, dept_name, color_hex) VALUES (?, ?, ?)",
            [
                ("Event", "Ban Sự kiện (Event)", "#4285F4"),
                ("HR", "Ban Nhân sự (HR)", "#34A853"),
                ("PR", "Ban Đối ngoại & PR", "#EA4335"),
                ("Inno", "Ban Đổi mới (Inno)", "#FBBC04"),
                ("Dev", "Ban Developer", "#4285F4"),
                ("Marcom", "Ban Marcom", "#EA4335"),
                ("Operation", "Ban Operation", "#34A853"),
            ],
        )

        # 2. Anonymized / Demo Club Members (Zero-PII)
        conn.executemany(
            "INSERT INTO members (member_id, full_name, email, dept_code, role, active) VALUES (?, ?, ?, ?, ?, ?)",
            [
                ("adm_01", "Lead Operation", "lead.ops@gdghust.demo", "Operation", "admin", 1),
                ("ev_01", "Event Member 01", "ev01@gdghust.demo", "Event", "lead", 1),
                ("ev_02", "Event Member 02", "ev02@gdghust.demo", "Event", "member", 1),
                ("ev_03", "Event Member 03", "ev03@gdghust.demo", "Event", "member", 1),
                ("ev_04", "Event Member 04", "ev04@gdghust.demo", "Event", "member", 1),
                ("hr_01", "HR Member 01", "hr01@gdghust.demo", "HR", "lead", 1),
                ("hr_02", "HR Member 02", "hr02@gdghust.demo", "HR", "member", 1),
                ("pr_01", "PR Member 01", "pr01@gdghust.demo", "PR", "lead", 1),
                ("pr_02", "PR Member 02", "pr02@gdghust.demo", "PR", "member", 1),
                ("in_01", "Inno Member 01", "in01@gdghust.demo", "Inno", "member", 1),
            ],
        )

        # 3. HK1 2026 Events (Aligned with Gen 6.0 Onboarding Roadmap)
        conn.executemany(
            "INSERT INTO events (event_id, event_name, start_date, end_date, location, status) VALUES (?, ?, ?, ?, ?, ?)",
            [
                ("ev_onb", "Onboarding Gen 6.0", "2026-12-01", "2026-12-01", "Hội trường C2 HUST", "Hoàn thành"),
                ("ev_hack", "Internal Hackathon 2026", "2026-12-01", "2026-12-15", "Nhà B1 HUST", "Đang chạy"),
                ("ev_photo", "Chụp ảnh CLB Gen 6.0", "2026-12-12", "2026-12-13", "Khuôn viên HUST", "Đang chạy"),
                ("ev_mini", "MiniHack HUST x VinUni", "2026-12-19", "2026-12-19", "VinUniversity", "Lên kế hoạch"),
                ("ev_xmas", "Lễ Kiện toàn & Giáng sinh", "2026-12-22", "2026-12-22", "HUST Campus", "Lên kế hoạch"),
            ],
        )

        # 4. Operational Tasks
        tasks = [
            ("t01", "Đặt hội trường C2 & kiểm tra âm thanh", "Event", "ev_onb", "Cao", "Hoàn thành", "person", "2026-11-28", "2026-11-27", "https://docs.google.com/doc/1", "https://drive.google.com/out/1", "timeline"),
            ("t02", "Điều phối check-in 59 thành viên Gen 6.0", "Event", "ev_onb", "Cao", "Hoàn thành", "person", "2026-12-01", "2026-12-01", None, "https://drive.google.com/out/2", "timeline"),
            ("t03", "Lập kịch bản Demo Day Internal Hackathon", "Event", "ev_hack", "Cao", "Đang làm", "person", "2026-12-12", None, "https://docs.google.com/doc/3", None, "timeline"),
            ("t04", "Chốt thuê thiết bị trình chiếu & ổ điện B1", "Event", "ev_hack", "Cao", "Bị chặn", "person", "2026-12-02", None, None, None, "timeline"),
            ("t05", "Khảo sát địa điểm chụp ảnh Gen 6.0", "Event", "ev_photo", "Trung bình", "Hoàn thành", "person", "2026-12-08", "2026-12-04", None, "https://drive.google.com/out/5", "timeline"),
            ("t06", "Đặt xe di chuyển đoàn thi MiniHack VinUni", "Event", "ev_mini", "Cao", "Chưa bắt đầu", "person", "2026-12-16", None, None, None, "timeline"),
            ("t07", "Trang trí không gian & minigame Giáng sinh", "Event", "ev_xmas", "Trung bình", "Chưa bắt đầu", "team", "2026-12-20", None, None, None, "timeline"),
            ("t08", "Tổng hợp danh sách 59 thành viên chính thức", "HR", "ev_onb", "Cao", "Hoàn thành", "person", "2026-11-29", "2026-11-29", None, "https://docs.google.com/out/8", "keeptrack"),
            ("t09", "Mở form vote lịch chụp ảnh & size áo CLB", "HR", "ev_photo", "Cao", "Hoàn thành", "person", "2026-12-03", "2026-12-03", None, "https://forms.gle/out/9", "keeptrack"),
            ("t10", "Điểm danh & chấm chuyên cần Vòng 1 Hackathon", "HR", "ev_hack", "Trung bình", "Đang làm", "person", "2026-12-06", None, None, None, "keeptrack"),
            ("t11", "Chuẩn bị chứng nhận & danh sách Kiện toàn", "HR", "ev_xmas", "Trung bình", "Chưa bắt đầu", "person", "2026-12-18", None, None, None, "keeptrack"),
            ("t12", "Biên soạn bộ 11 Slide Onboarding Gen 6.0", "PR", "ev_onb", "Cao", "Hoàn thành", "person", "2026-11-30", "2026-11-30", "https://docs.google.com/doc/12", "https://docs.google.com/slides/12", "pr"),
            ("t13", "Mời Mentor & Ban Giám Khảo Demo Day", "PR", "ev_hack", "Cao", "Đang làm", "person", "2026-12-03", None, None, None, "pr"),
            ("t14", "Gửi công văn giao lưu CLB VinUni Tech", "PR", "ev_mini", "Cao", "Hoàn thành", "person", "2026-12-04", "2026-12-03", None, "https://drive.google.com/out/14", "pr"),
            ("t15", "Thiết kế đề bài & tiêu chí chấm Vòng 2", "Inno", "ev_hack", "Cao", "Hoàn thành", "person", "2026-12-05", "2026-12-04", None, "https://docs.google.com/out/15", "timeline"),
            ("t16", "Tổ chức Sharing Vibecoding hỗ trợ đội thi", "Inno", "ev_hack", "Trung bình", "Đang làm", "person", "2026-12-04", None, None, None, "timeline"),
        ]
        conn.executemany(
            """INSERT INTO tasks
               (task_id, title, dept_code, event_id, priority, status, audience, due_date, completed_at, doc_url, output_url, source_tab)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            tasks,
        )

        # 5. M:N Task Assignees
        assignees = [
            ("t01", "ev_01", "Hoàn thành"),
            ("t01", "ev_02", "Hoàn thành"),
            ("t02", "ev_02", "Hoàn thành"),
            ("t02", "ev_03", "Hoàn thành"),
            ("t03", "ev_01", "Đang làm"),
            ("t03", "ev_03", "Đang làm"),
            ("t04", "ev_01", "Bị chặn"),
            ("t05", "ev_03", "Hoàn thành"),
            ("t06", "ev_01", "Chưa bắt đầu"),
            ("t06", "ev_02", "Chưa bắt đầu"),
            ("t07", "ev_02", "Chưa bắt đầu"),
            ("t07", "ev_04", "Chưa bắt đầu"),
            ("t08", "hr_01", "Hoàn thành"),
            ("t09", "hr_01", "Hoàn thành"),
            ("t09", "hr_02", "Hoàn thành"),
            ("t10", "hr_02", "Đang làm"),
            ("t11", "hr_01", "Chưa bắt đầu"),
            ("t12", "pr_01", "Hoàn thành"),
            ("t12", "pr_02", "Hoàn thành"),
            ("t13", "pr_01", "Đang làm"),
            ("t14", "pr_02", "Hoàn thành"),
            ("t15", "in_01", "Hoàn thành"),
            ("t16", "in_01", "Đang làm"),
            ("t16", "adm_01", "Đang làm"),
        ]
        conn.executemany(
            "INSERT INTO task_assignees (task_id, member_id, member_status) VALUES (?, ?, ?)",
            assignees,
        )

        # 6. Event Timeline
        conn.executemany(
            "INSERT INTO event_timeline (row_id, event_id, slot_date, slot_time, activity, dept_code, owner_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                ("tl_01", "ev_onb", "2026-12-01", "18:00-18:10", "Check-in & Ice-breaking Gen 6.0", "Event", "ev_01", "Hoàn thành"),
                ("tl_02", "ev_onb", "2026-12-01", "18:10-18:30", "Tổng kết tuyển thành viên & Roadmap HK1-HK2", "PR", "pr_01", "Hoàn thành"),
                ("tl_03", "ev_onb", "2026-12-01", "18:30-18:45", "Vote lịch chụp ảnh & Q&A cùng BĐH", "HR", "hr_01", "Hoàn thành"),
                ("tl_04", "ev_hack", "2026-12-04", "19:00-21:00", "Sharing Vibecoding & Mentoring Vòng 1", "Inno", "in_01", "Đang làm"),
                ("tl_05", "ev_hack", "2026-12-15", "18:00-21:30", "Demo Day Chung kết & Trao giải", "Event", "ev_01", "Chưa bắt đầu"),
            ],
        )

        # 7. Event Budget (Planned vs Actual Variance across HK1 events)
        budgets = [
            ("bg_01", "ev_onb", "Teabreak 60 thành viên", "Ăn uống", 1, 1200000, 1200000, 1080000, "hr_01", "Đã quyết toán"),
            ("bg_02", "ev_onb", "In standee & bảng hashtag", "In ấn", 2, 180000, 360000, 410000, "ev_01", "Đã mua / Chờ hoàn ứng"),
            ("bg_03", "ev_onb", "Sticker & welcome kit Gen 6", "Quà tặng", 60, 15000, 900000, 860000, "pr_01", "Đã quyết toán"),
            ("bg_04", "ev_hack", "Giải thưởng Nhất / Nhì / Ba", "Giải thưởng", 3, 1200000, 3600000, 3600000, "adm_01", "Đã tạm ứng"),
            ("bg_05", "ev_hack", "Snack & nước uống Vòng 2 + Demo Day", "Ăn uống", 2, 750000, 1500000, 1680000, "ev_02", "Đã mua / Chờ hoàn ứng"),
            ("bg_06", "ev_hack", "In backdrop & thẻ BTC/BGK", "In ấn", 1, 850000, 850000, 790000, "ev_01", "Đã quyết toán"),
            ("bg_07", "ev_hack", "Quà cảm ơn Mentor & BGK", "Quà tặng", 6, 150000, 900000, 840000, "pr_01", "Đã quyết toán"),
            ("bg_08", "ev_photo", "Phụ kiện chụp & nước uống", "Hậu cần", 1, 500000, 500000, 460000, "ev_03", "Đã quyết toán"),
            ("bg_09", "ev_mini", "Thuê xe đưa đón đoàn HUST → VinUni", "Di chuyển", 1, 1400000, 1400000, 1250000, "ev_01", "Chờ duyệt"),
            ("bg_10", "ev_mini", "Áo thi đấu & nước uống đội tuyển", "Hậu cần", 1, 600000, 600000, 520000, "hr_02", "Chờ duyệt"),
            ("bg_11", "ev_xmas", "Tiệc nhẹ Sinh nhật CLB & Giáng sinh", "Ăn uống", 1, 2200000, 2200000, 1850000, "hr_01", "Chờ duyệt"),
            ("bg_12", "ev_xmas", "Trang trí cây thông & quà Secret Santa", "Quà tặng", 1, 950000, 950000, 880000, "ev_02", "Chờ duyệt"),
        ]
        conn.executemany(
            """INSERT INTO event_budget
               (budget_id, event_id, item_name, category, qty, unit_price, planned_vnd, actual_vnd, payer_id, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            budgets,
        )

        # 8. Event Risks
        conn.executemany(
            "INSERT INTO event_risks (risk_id, event_id, area, description, likelihood, impact, owner_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                ("rk_01", "ev_hack", "Kỹ thuật", "Quá tải Wi-Fi khu vực Demo Day B1", "Cao", "Cao", "ev_01", "Đang theo dõi"),
                ("rk_02", "ev_hack", "Tiến độ", "Đội thi nộp sản phẩm sát hạn 22h00 ngày 13/12", "Trung bình", "Cao", "in_01", "Đang theo dõi"),
                ("rk_03", "ev_mini", "Hậu cần", "Trễ giờ xe di chuyển sang VinUniversity", "Thấp", "Trung bình", "ev_02", "Đang theo dõi"),
                ("rk_04", "ev_onb", "Âm thanh", "Thiếu micro dự phòng phần Q&A", "Thấp", "Trung bình", "ev_01", "Đã kiểm soát"),
            ],
        )

        # 9. PR Partners CRM
        conn.executemany(
            "INSERT INTO pr_partners (partner_id, partner_name, organization, role_type, event_id, status) VALUES (?, ?, ?, ?, ?, ?)",
            [
                ("prp_01", "Mentor AI 01", "Google Developer Experts", "BGK", "ev_hack", "Đã xác nhận"),
                ("prp_02", "Mentor Web 02", "Tech Partner HN", "Mentor", "ev_hack", "Đã xác nhận"),
                ("prp_03", "Đại diện CLB VinUni", "VinUni Tech Club", "Đối tác đồng tổ chức", "ev_mini", "Đã xác nhận"),
                ("prp_04", "Nhà tài trợ A", "Cloud Startup VN", "Nhà tài trợ", "ev_hack", "Đang thương thảo"),
                ("prp_05", "Diễn giả Cloud", "Alumni GDG-HUST", "Diễn giả", "ev_xmas", "Đã gửi mail"),
            ],
        )

        # 10. PR Slide Studio Submissions
        conn.executemany(
            "INSERT INTO pr_slide_submissions (sub_id, title, event_id, author_id, template_id, status, revision_count, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                ("sub_01", "Onboarding Gen 6.0 (11 slides)", "ev_onb", "pr_01", "gdg-blue", "Đã duyệt", 2, "2026-11-30"),
                ("sub_02", "Internal Hackathon Kickoff", "ev_hack", "pr_02", "gdg-red", "Đã duyệt", 1, "2026-12-01"),
                ("sub_03", "MiniHack HUST x VinUni Pitch", "ev_mini", "pr_01", "gdg-yellow", "Cần chỉnh sửa", 3, "2026-12-03"),
                ("sub_04", "Lễ Kiện toàn & Sinh nhật CLB", "ev_xmas", "pr_02", "gdg-green", "Chờ duyệt", 1, "2026-12-04"),
            ],
        )

        # 11. Official Gen 6.0 Recruitment Funnel (387 applications -> 59 official members)
        conn.executemany(
            "INSERT INTO recruitment_funnel (cohort_id, generation, dept_code, applications, accepted_members, sub_teams_note) VALUES (?, ?, ?, ?, ?, ?)",
            [
                ("gen6_dev", "Gen 6.0", "Dev", 292, 36, "Data & AI: 20 · Web: 9 · Mobile: 7"),
                ("gen6_ops", "Gen 6.0", "Operation", 67, 10, "Event: 6 · HR: 2 · PR: 2"),
                ("gen6_mar", "Gen 6.0", "Marcom", 28, 13, "Content: 7 · Photo: 4 · Design: 2"),
            ],
        )

        conn.commit()
    finally:
        conn.close()

    return out_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 3NF SQLite analytical snapshot.")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Output .sqlite file path")
    args = parser.parse_args()
    out = build_database(args.out)
    print(f"Built 3NF SQLite database: {out} ({out.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
