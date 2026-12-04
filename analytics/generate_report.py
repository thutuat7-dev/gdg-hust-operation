#!/usr/bin/env python3
"""
Generate publication-grade Data Analyst charts & interactive Plotly dashboard
directly from the 3NF SQLite database (`gdg-hust-operation-3nf.sqlite`).

Usage:
    python3 analytics/generate_report.py
    python3 analytics/generate_report.py --db /path/to/downloaded/gdg-hust-operation-3nf.sqlite
"""
from __future__ import annotations

import argparse
import re
import sqlite3
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np
import pandas as pd
import plotly.graph_objects as go
from plotly.subplots import make_subplots

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = ROOT / "analytics" / "data" / "gdg-hust-operation-3nf.sqlite"
CHARTS_DIR = ROOT / "analytics" / "charts"

# Official GDG-HUST Google 4-color palette
G_BLUE = "#4285F4"
G_RED = "#EA4335"
G_YELLOW = "#FBBC04"
G_GREEN = "#34A853"
INK = "#18191C"
SLATE = "#475569"
MUTED = "#94A3B8"
BG_CREAM = "#FBF8F1"
GRID_LINE = "#E2E8F0"

plt.rcParams.update(
    {
        "font.sans-serif": ["Arial", "DejaVu Sans", "Helvetica"],
        "axes.edgecolor": "#CBD5E1",
        "axes.linewidth": 1.0,
        "axes.facecolor": "#FFFFFF",
        "figure.facecolor": BG_CREAM,
        "text.color": INK,
        "axes.labelcolor": SLATE,
        "xtick.color": SLATE,
        "ytick.color": INK,
    }
)


def fmt_vnd_m(val: float) -> str:
    if abs(val) >= 1_000_000:
        s = f"{val / 1_000_000:.2f}".rstrip("0").rstrip(".")
        return f"{s}M đ"
    if abs(val) >= 1_000:
        return f"{val / 1_000:,.0f}K đ"
    return f"{val:,.0f} đ"


def parse_subteams(funnel_df: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for _, r in funnel_df.iterrows():
        note = str(r.get("sub_teams_note") or "")
        for part in note.split("·"):
            m = re.match(r"\s*([^:]+):\s*(\d+)\s*", part)
            if m:
                rows.append(
                    {
                        "dept_code": r["dept_code"],
                        "color_hex": r["color_hex"],
                        "sub_team": m.group(1).strip(),
                        "members": int(m.group(2)),
                    }
                )
    return pd.DataFrame(rows).sort_values("members", ascending=True)


def load_analytical_frames(db_path: Path) -> dict[str, pd.DataFrame]:
    conn = sqlite3.connect(db_path)
    try:
        frames = {
            "funnel": pd.read_sql_query(
                "SELECT * FROM v_recruitment_funnel ORDER BY applications DESC", conn
            ),
            "budget": pd.read_sql_query(
                "SELECT * FROM v_event_budget_variance WHERE line_items > 0 ORDER BY total_planned_vnd DESC",
                conn,
            ),
            "budget_cat": pd.read_sql_query(
                """
                WITH cat_totals AS (
                  SELECT COALESCE(NULLIF(trim(category), ''), 'Khác') AS category,
                         COUNT(*) AS items,
                         SUM(planned_vnd) AS planned_vnd,
                         SUM(actual_vnd) AS actual_vnd
                  FROM event_budget
                  GROUP BY COALESCE(NULLIF(trim(category), ''), 'Khác')
                )
                SELECT category, items, planned_vnd, actual_vnd,
                       ROUND(100.0 * planned_vnd / NULLIF(SUM(planned_vnd) OVER (), 0), 1) AS budget_share_pct
                FROM cat_totals
                ORDER BY planned_vnd DESC
                """,
                conn,
            ),
            "sla": pd.read_sql_query(
                "SELECT * FROM v_task_sla_by_dept WHERE total_tasks > 0 ORDER BY total_tasks DESC",
                conn,
            ),
            "workload": pd.read_sql_query(
                "SELECT * FROM v_member_workload WHERE total_assigned > 0 ORDER BY workload_rank ASC, full_name ASC LIMIT 10",
                conn,
            ),
            "summary": pd.read_sql_query(
                """
                SELECT
                  (SELECT COUNT(*) FROM tasks WHERE status <> 'Hủy') AS total_tasks,
                  (SELECT COUNT(*) FROM tasks WHERE status = 'Hoàn thành') AS done_tasks,
                  (SELECT COUNT(*) FROM tasks WHERE status = 'Bị chặn' OR (status NOT IN ('Hoàn thành','Hủy') AND due_date < date('now'))) AS alert_tasks,
                  (SELECT COALESCE(SUM(planned_vnd), 0) FROM event_budget) AS total_planned,
                  (SELECT COALESCE(SUM(actual_vnd), 0) FROM event_budget) AS total_actual,
                  (SELECT SUM(applications) FROM recruitment_funnel) AS total_apps,
                  (SELECT SUM(accepted_members) FROM recruitment_funnel) AS total_accepted
                """,
                conn,
            ),
        }
    finally:
        conn.close()
    return frames


def save_chart_01_recruitment(funnel: pd.DataFrame, out_path: Path) -> None:
    sub_df = parse_subteams(funnel)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.5, 5.4), gridspec_kw={"width_ratios": [1.15, 1.0]})
    fig.patch.set_facecolor(BG_CREAM)

    # Panel A: Applications vs Official Members + Selectivity Rate
    x = np.arange(len(funnel))
    w = 0.36
    bars_app = ax1.bar(x - w / 2, funnel["applications"], width=w, color="#CBD5E1", edgecolor=INK, linewidth=1.2, label="Đơn đăng ký (Vòng đơn)")
    bars_acc = ax1.bar(x + w / 2, funnel["accepted_members"], width=w, color=funnel["color_hex"], edgecolor=INK, linewidth=1.2, label="Thành viên chính thức (Sau Probation)")

    ax1.set_xticks(x)
    ax1.set_xticklabels(funnel["dept_name"], fontsize=10.5, fontweight="bold")
    ax1.set_ylabel("Số lượng ứng viên / thành viên", fontsize=10, fontweight="bold")
    ax1.set_title("Phễu tuyển Gen 6.0 theo Ban (387 đơn → 59 TV)", fontsize=12.5, fontweight="bold", pad=14, loc="left")
    ax1.yaxis.grid(True, linestyle="--", alpha=0.6, color=GRID_LINE)
    ax1.set_axisbelow(True)
    ax1.set_ylim(0, funnel["applications"].max() * 1.22)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    for b in bars_app:
        h = b.get_height()
        ax1.text(b.get_x() + b.get_width() / 2, h + 5, f"{int(h)}", ha="center", va="bottom", fontsize=9.5, fontweight="bold", color=SLATE)
    for b, rate in zip(bars_acc, funnel["acceptance_rate_pct"]):
        h = b.get_height()
        ax1.text(b.get_x() + b.get_width() / 2, h + 5, f"{int(h)}\n({rate:.1f}%)", ha="center", va="bottom", fontsize=9, fontweight="bold", color=INK)
    ax1.legend(frameon=True, facecolor="#FFFFFF", edgecolor="#CBD5E1", fontsize=9, loc="upper right")

    # Panel B: 59 Official Members by Sub-team
    y = np.arange(len(sub_df))
    ax2.barh(y, sub_df["members"], height=0.65, color=sub_df["color_hex"], edgecolor=INK, linewidth=1.1)
    ax2.set_yticks(y)
    ax2.set_yticklabels(sub_df["sub_team"], fontsize=10, fontweight="bold")
    ax2.set_xlabel("Số thành viên chính thức", fontsize=10, fontweight="bold")
    ax2.set_title("Cơ cấu 59 Thành viên chính thức theo Tiểu ban", fontsize=12.5, fontweight="bold", pad=14, loc="left")
    ax2.xaxis.grid(True, linestyle="--", alpha=0.6, color=GRID_LINE)
    ax2.set_axisbelow(True)
    ax2.set_xlim(0, sub_df["members"].max() * 1.24)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    total_mem = sub_df["members"].sum()
    for yi, m in zip(y, sub_df["members"]):
        pct = 100.0 * m / total_mem
        ax2.text(m + 0.45, yi, f"{m} ({pct:.1f}%)", va="center", ha="left", fontsize=9.5, fontweight="bold", color=INK)

    legend_handles = [
        mpatches.Patch(facecolor=G_BLUE, edgecolor=INK, label="Dev (36 TV · 61.0%)"),
        mpatches.Patch(facecolor=G_RED, edgecolor=INK, label="Marcom (13 TV · 22.0%)"),
        mpatches.Patch(facecolor=G_GREEN, edgecolor=INK, label="Operation (10 TV · 17.0%)"),
    ]
    ax2.legend(handles=legend_handles, frameon=True, facecolor="#FFFFFF", edgecolor="#CBD5E1", fontsize=8.8, loc="lower right")

    fig.suptitle("GDG-HUST GEN 6.0 · PHÂN TÍCH PHỄU TUYỂN THÀNH VIÊN (SQL: v_recruitment_funnel)", fontsize=13.5, fontweight="bold", y=0.98)
    fig.tight_layout(rect=[0, 0.01, 1, 0.93])
    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def save_chart_02_budget(budget: pd.DataFrame, budget_cat: pd.DataFrame, out_path: Path) -> None:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.8, 6.1), gridspec_kw={"width_ratios": [1.32, 0.95]})
    fig.patch.set_facecolor(BG_CREAM)

    # Panel A: Planned vs Actual by Event
    b_plot = budget.iloc[::-1].reset_index(drop=True)
    y = np.arange(len(b_plot))
    h = 0.36
    ax1.barh(y + h / 2, b_plot["total_planned_vnd"] / 1e6, height=h, color="#CBD5E1", edgecolor=INK, linewidth=1.1, label="Dự trù (Planned)")
    bar_colors = [G_RED if v > 0 else G_GREEN for v in b_plot["variance_vnd"]]
    ax1.barh(y - h / 2, b_plot["total_actual_vnd"] / 1e6, height=h, color=bar_colors, edgecolor=INK, linewidth=1.1, label="Thực chi (Actual)")

    ax1.set_yticks(y)
    ax1.set_yticklabels(b_plot["event_name"], fontsize=10, fontweight="bold")
    ax1.set_xlabel("Ngân sách (Triệu VNĐ)", fontsize=10, fontweight="bold")
    ax1.set_title("Đối soát Dự trù vs Thực chi từng Sự kiện HK1", fontsize=12.2, fontweight="bold", pad=12, loc="left")
    ax1.xaxis.grid(True, linestyle="--", alpha=0.6, color=GRID_LINE)
    ax1.set_axisbelow(True)
    max_m = max(b_plot["total_planned_vnd"].max(), b_plot["total_actual_vnd"].max()) / 1e6
    ax1.set_xlim(0, max_m * 1.28)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    for yi, row in b_plot.iterrows():
        var = row["variance_vnd"]
        sign = "+" if var > 0 else ""
        x_pos = max(row["total_planned_vnd"], row["total_actual_vnd"]) / 1e6 + 0.12
        col = G_RED if var > 0 else "#15803D"
        ax1.text(x_pos, yi, f"{sign}{fmt_vnd_m(var)} ({row['spend_ratio_pct']:.0f}%)", va="center", fontsize=9.2, fontweight="bold", color=col)

    ax1.legend(frameon=True, facecolor="#FFFFFF", edgecolor="#CBD5E1", fontsize=9, loc="lower right")

    # Panel B: Category Spend Share (Donut)
    cat_colors = [G_BLUE, G_YELLOW, G_RED, G_GREEN, "#8B5CF6", "#06B6D4"]
    wedges, _ = ax2.pie(
        budget_cat["planned_vnd"],
        labels=None,
        colors=cat_colors[: len(budget_cat)],
        startangle=140,
        wedgeprops={"width": 0.44, "edgecolor": "#FFFFFF", "linewidth": 2.2},
    )
    total_planned = budget_cat["planned_vnd"].sum()
    total_actual = budget_cat["actual_vnd"].sum()
    ax2.text(0, 0.08, fmt_vnd_m(total_planned), ha="center", va="center", fontsize=14, fontweight="bold", color=INK)
    ax2.text(0, -0.15, f"Thực chi: {fmt_vnd_m(total_actual)}", ha="center", va="center", fontsize=9.5, fontweight="bold", color=SLATE)
    ax2.set_title("Cơ cấu Ngân sách theo Hạng mục (Q07)", fontsize=12.2, fontweight="bold", pad=12, loc="center")

    leg_labels = [
        f"{r['category']} — {r['budget_share_pct']:.1f}% ({fmt_vnd_m(r['planned_vnd'])})"
        for _, r in budget_cat.iterrows()
    ]
    ax2.legend(wedges, leg_labels, loc="upper center", bbox_to_anchor=(0.5, -0.04), ncol=1, frameon=True, facecolor="#FFFFFF", edgecolor="#CBD5E1", fontsize=8.8)

    fig.suptitle("GDG-HUST HK1 2026 · PHÂN TÍCH NGÂN SÁCH & ĐỘ LỆCH THỰC CHI (SQL: v_event_budget_variance)", fontsize=13.2, fontweight="bold", y=0.98)
    fig.tight_layout(rect=[0, 0.04, 1, 0.93])
    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def save_chart_03_ops_workload(sla: pd.DataFrame, workload: pd.DataFrame, out_path: Path) -> None:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.5, 5.2), gridspec_kw={"width_ratios": [1.0, 1.15]})
    fig.patch.set_facecolor(BG_CREAM)

    # Panel A: Department SLA Stacked Bars
    x = np.arange(len(sla))
    done = sla["done_tasks"].values
    doing = sla["doing_tasks"].values
    blocked = sla["blocked_tasks"].values
    other = np.maximum(0, sla["total_tasks"].values - done - doing - blocked)

    ax1.bar(x, done, color=G_GREEN, edgecolor=INK, linewidth=1.1, label="Hoàn thành")
    ax1.bar(x, doing, bottom=done, color=G_BLUE, edgecolor=INK, linewidth=1.1, label="Đang làm")
    ax1.bar(x, other, bottom=done + doing, color="#CBD5E1", edgecolor=INK, linewidth=1.1, label="Chưa bắt đầu")
    ax1.bar(x, blocked, bottom=done + doing + other, color=G_RED, edgecolor=INK, linewidth=1.1, label="Bị chặn")

    ax1.set_xticks(x)
    ax1.set_xticklabels(sla["dept_code"], fontsize=10.5, fontweight="bold")
    ax1.set_ylabel("Số lượng đầu việc", fontsize=10, fontweight="bold")
    ax1.set_title("Hiệu suất & Trạng thái Công việc theo Mảng (Q01)", fontsize=12, fontweight="bold", pad=12, loc="left")
    ax1.yaxis.grid(True, linestyle="--", alpha=0.6, color=GRID_LINE)
    ax1.set_axisbelow(True)
    ax1.set_ylim(0, sla["total_tasks"].max() * 1.28)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    for xi, row in sla.iterrows():
        ax1.text(xi, row["total_tasks"] + 0.18, f"{row['completion_rate_pct']:.0f}%\n({int(row['done_tasks'])}/{int(row['total_tasks'])})", ha="center", va="bottom", fontsize=9.2, fontweight="bold", color=INK)
    ax1.legend(frameon=True, facecolor="#FFFFFF", edgecolor="#CBD5E1", fontsize=8.8, loc="upper right")

    # Panel B: Member Workload Ranking (DENSE_RANK)
    wl = workload.head(8).iloc[::-1].reset_index(drop=True)
    y = np.arange(len(wl))
    ax2.barh(y, wl["open_tasks"], height=0.62, color=G_YELLOW, edgecolor=INK, linewidth=1.1, label="Đang mở (Open)")
    ax2.barh(y, wl["done_tasks"], left=wl["open_tasks"], height=0.62, color=G_GREEN, edgecolor=INK, linewidth=1.1, label="Đã hoàn thành (Done)")

    ax2.set_yticks(y)
    ax2.set_yticklabels([f"#{int(r['workload_rank'])}  {r['full_name']} ({r['dept_code']})" for _, r in wl.iterrows()], fontsize=9.6, fontweight="bold")
    ax2.set_xlabel("Tổng số đầu việc được giao", fontsize=10, fontweight="bold")
    ax2.set_title("Xếp hạng Khối lượng việc thành viên (Window DENSE_RANK)", fontsize=12, fontweight="bold", pad=12, loc="left")
    ax2.xaxis.grid(True, linestyle="--", alpha=0.6, color=GRID_LINE)
    ax2.set_axisbelow(True)
    ax2.set_xlim(0, wl["total_assigned"].max() * 1.22)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    for yi, row in wl.iterrows():
        ax2.text(row["total_assigned"] + 0.12, yi, f"{int(row['open_tasks'])} mở · {int(row['done_tasks'])} xong", va="center", fontsize=9, fontweight="bold", color=SLATE)
    ax2.legend(frameon=True, facecolor="#FFFFFF", edgecolor="#CBD5E1", fontsize=8.8, loc="lower right")

    fig.suptitle("GDG-HUST OPERATION · PHÂN TÍCH SLA & TẢI CÔNG VIỆC NHÂN SỰ (SQL: v_member_workload)", fontsize=13.2, fontweight="bold", y=0.98)
    fig.tight_layout(rect=[0, 0.01, 1, 0.93])
    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def save_chart_04_executive_hero(frames: dict[str, pd.DataFrame], out_path: Path) -> None:
    funnel = frames["funnel"]
    budget = frames["budget"]
    sla = frames["sla"]
    workload = frames["workload"]
    s = frames["summary"].iloc[0]

    fig = plt.figure(figsize=(15.0, 9.4), facecolor=BG_CREAM)
    gs = fig.add_gridspec(3, 2, height_ratios=[0.54, 1.25, 1.25], hspace=0.45, wspace=0.40, left=0.06, right=0.97, top=0.90, bottom=0.06)

    fig.text(0.06, 0.955, "GDG-HUST OPERATION · EXECUTIVE BI DASHBOARD (SQLite 3NF + Python)", fontsize=16, fontweight="bold", color=INK)
    fig.text(0.06, 0.927, "Nguồn dữ liệu: gdg-hust-operation-3nf.sqlite (11 bảng 3NF · 6 Indexes · 5 SQL Views · 15 Truy vấn BA/DA)", fontsize=10.5, color=SLATE)

    # KPI Banner Row (4 cleanly spaced cards)
    kpi_ax = fig.add_subplot(gs[0, :])
    kpi_ax.axis("off")
    done_pct = 100.0 * s["done_tasks"] / max(1, s["total_tasks"])
    acc_pct = 100.0 * s["total_accepted"] / max(1, s["total_apps"])
    var_vnd = s["total_actual"] - s["total_planned"]
    kpis = [
        ("TIẾN ĐỘ ĐẦU VIỆC", f"{int(s['done_tasks'])}/{int(s['total_tasks'])}", f"{done_pct:.1f}% hoàn thành", G_BLUE),
        ("PHỄU TUYỂN GEN 6.0", f"{int(s['total_accepted'])}/{int(s['total_apps'])}", f"Tỷ lệ chọn lọc {acc_pct:.1f}%", G_GREEN),
        ("THỰC CHI / DỰ TRÙ", fmt_vnd_m(s["total_actual"]), f"Dự trù {fmt_vnd_m(s['total_planned'])} ({fmt_vnd_m(var_vnd)})", G_YELLOW),
        ("CẢNH BÁO SLA", f"{int(s['alert_tasks'])} việc", "Bị chặn / Quá hạn cần gỡ", G_RED),
    ]
    card_w = 0.232
    gap = 0.024
    for i, (label, big, sub, accent) in enumerate(kpis):
        x0 = i * (card_w + gap)
        rect = mpatches.FancyBboxPatch((x0, 0.04), card_w, 0.90, boxstyle="round,pad=0.0,rounding_size=0.04", facecolor="#FFFFFF", edgecolor=INK, linewidth=1.6)
        kpi_ax.add_patch(rect)
        top_bar = mpatches.Rectangle((x0 + 0.005, 0.84), card_w - 0.01, 0.09, facecolor=accent, edgecolor="none")
        kpi_ax.add_patch(top_bar)
        kpi_ax.text(x0 + 0.014, 0.67, label, fontsize=8.8, fontweight="bold", color=SLATE)
        kpi_ax.text(x0 + 0.014, 0.34, big, fontsize=18, fontweight="bold", color=INK)
        kpi_ax.text(x0 + 0.014, 0.13, sub, fontsize=8.8, fontweight="bold", color=SLATE)
    kpi_ax.set_xlim(-0.005, 1.005)
    kpi_ax.set_ylim(0, 1)

    # Panel 1: Recruitment Funnel
    ax1 = fig.add_subplot(gs[1, 0])
    x = np.arange(len(funnel))
    w = 0.35
    ax1.bar(x - w / 2, funnel["applications"], width=w, color="#CBD5E1", edgecolor=INK, linewidth=1.0, label="Đơn đăng ký")
    ax1.bar(x + w / 2, funnel["accepted_members"], width=w, color=funnel["color_hex"], edgecolor=INK, linewidth=1.0, label="Đậu Probation")
    ax1.set_xticks(x)
    ax1.set_xticklabels(funnel["dept_code"], fontsize=10, fontweight="bold")
    ax1.set_title("1. Phễu tuyển Gen 6.0 (387 → 59)", fontsize=11.5, fontweight="bold", loc="left", pad=10)
    ax1.yaxis.grid(True, linestyle="--", alpha=0.55, color=GRID_LINE)
    ax1.set_axisbelow(True)
    ax1.set_ylim(0, funnel["applications"].max() * 1.24)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)
    for xi, r in funnel.iterrows():
        ax1.text(xi - w / 2, r["applications"] + 4, f"{int(r['applications'])}", ha="center", fontsize=8.8, fontweight="bold", color=SLATE)
        ax1.text(xi + w / 2, r["accepted_members"] + 4, f"{int(r['accepted_members'])} ({r['acceptance_rate_pct']:.1f}%)", ha="center", fontsize=8.5, fontweight="bold", color=INK)
    ax1.legend(fontsize=8.3, frameon=True, facecolor="#FFFFFF")

    # Panel 2: Budget Variance
    ax2 = fig.add_subplot(gs[1, 1])
    bp = budget.iloc[::-1].reset_index(drop=True)
    y = np.arange(len(bp))
    ax2.barh(y + 0.18, bp["total_planned_vnd"] / 1e6, height=0.34, color="#CBD5E1", edgecolor=INK, linewidth=1.0, label="Dự trù")
    ax2.barh(y - 0.18, bp["total_actual_vnd"] / 1e6, height=0.34, color=[G_RED if v > 0 else G_GREEN for v in bp["variance_vnd"]], edgecolor=INK, linewidth=1.0, label="Thực chi")
    ax2.set_yticks(y)
    ax2.set_yticklabels(bp["event_name"], fontsize=9, fontweight="bold")
    ax2.set_xlabel("Triệu VNĐ", fontsize=9, fontweight="bold")
    ax2.set_title("2. Dự trù vs Thực chi Sự kiện HK1", fontsize=11.5, fontweight="bold", loc="left", pad=10)
    ax2.xaxis.grid(True, linestyle="--", alpha=0.55, color=GRID_LINE)
    ax2.set_axisbelow(True)
    ax2.set_xlim(0, max(bp["total_planned_vnd"].max(), bp["total_actual_vnd"].max()) / 1e6 * 1.25)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)
    for yi, r in bp.iterrows():
        mx = max(r["total_planned_vnd"], r["total_actual_vnd"]) / 1e6
        ax2.text(mx + 0.1, yi, f"{r['spend_ratio_pct']:.0f}%", va="center", fontsize=8.8, fontweight="bold", color=SLATE)
    ax2.legend(fontsize=8.3, frameon=True, facecolor="#FFFFFF", loc="lower right")

    # Panel 3: Department SLA
    ax3 = fig.add_subplot(gs[2, 0])
    xs = np.arange(len(sla))
    ax3.bar(xs, sla["completion_rate_pct"], width=0.52, color=sla["color_hex"], edgecolor=INK, linewidth=1.1)
    ax3.set_xticks(xs)
    ax3.set_xticklabels(sla["dept_code"], fontsize=10, fontweight="bold")
    ax3.set_ylabel("% Hoàn thành", fontsize=9, fontweight="bold")
    ax3.set_ylim(0, 118)
    ax3.set_title("3. Tỷ lệ Hoàn thành Đầu việc theo Mảng (SLA)", fontsize=11.5, fontweight="bold", loc="left", pad=10)
    ax3.yaxis.grid(True, linestyle="--", alpha=0.55, color=GRID_LINE)
    ax3.set_axisbelow(True)
    ax3.spines["top"].set_visible(False)
    ax3.spines["right"].set_visible(False)
    for xi, r in sla.iterrows():
        ax3.text(xi, r["completion_rate_pct"] + 3, f"{r['completion_rate_pct']:.0f}% ({int(r['done_tasks'])}/{int(r['total_tasks'])})", ha="center", fontsize=9, fontweight="bold", color=INK)

    # Panel 4: Workload DENSE_RANK
    ax4 = fig.add_subplot(gs[2, 1])
    wl = workload.head(6).iloc[::-1].reset_index(drop=True)
    yw = np.arange(len(wl))
    ax4.barh(yw, wl["open_tasks"], height=0.58, color=G_YELLOW, edgecolor=INK, linewidth=1.0, label="Đang mở")
    ax4.barh(yw, wl["done_tasks"], left=wl["open_tasks"], height=0.58, color=G_GREEN, edgecolor=INK, linewidth=1.0, label="Đã xong")
    ax4.set_yticks(yw)
    ax4.set_yticklabels([f"#{int(r['workload_rank'])} {r['full_name']}" for _, r in wl.iterrows()], fontsize=9.2, fontweight="bold")
    ax4.set_xlabel("Số đầu việc", fontsize=9, fontweight="bold")
    ax4.set_title("4. Xếp hạng Tải công việc (DENSE_RANK)", fontsize=11.5, fontweight="bold", loc="left", pad=10)
    ax4.xaxis.grid(True, linestyle="--", alpha=0.55, color=GRID_LINE)
    ax4.set_axisbelow(True)
    ax4.set_xlim(0, wl["total_assigned"].max() * 1.22)
    ax4.spines["top"].set_visible(False)
    ax4.spines["right"].set_visible(False)
    for yi, r in wl.iterrows():
        ax4.text(r["total_assigned"] + 0.1, yi, f"{int(r['total_assigned'])} việc", va="center", fontsize=8.8, fontweight="bold", color=SLATE)
    ax4.legend(fontsize=8.3, frameon=True, facecolor="#FFFFFF", loc="lower right")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def save_interactive_plotly(frames: dict[str, pd.DataFrame], out_path: Path) -> None:
    funnel = frames["funnel"]
    budget = frames["budget"]
    sla = frames["sla"]
    wl = frames["workload"].head(8)

    fig = make_subplots(
        rows=2,
        cols=2,
        subplot_titles=(
            "Phễu tuyển Gen 6.0 (387 → 59)",
            "Dự trù vs Thực chi Sự kiện (VNĐ)",
            "Hiệu suất SLA theo Mảng (%)",
            "Xếp hạng Khối lượng việc (DENSE_RANK)",
        ),
        vertical_spacing=0.18,
        horizontal_spacing=0.14,
    )

    fig.add_trace(go.Bar(name="Đơn đăng ký", x=funnel["dept_name"], y=funnel["applications"], marker_color="#CBD5E1"), row=1, col=1)
    fig.add_trace(go.Bar(name="Đậu Probation", x=funnel["dept_name"], y=funnel["accepted_members"], marker_color=funnel["color_hex"]), row=1, col=1)

    fig.add_trace(go.Bar(name="Dự trù", x=budget["event_name"], y=budget["total_planned_vnd"], marker_color="#94A3B8"), row=1, col=2)
    fig.add_trace(go.Bar(name="Thực chi", x=budget["event_name"], y=budget["total_actual_vnd"], marker_color=G_GREEN), row=1, col=2)

    fig.add_trace(go.Bar(name="Tỷ lệ hoàn thành %", x=sla["dept_code"], y=sla["completion_rate_pct"], marker_color=sla["color_hex"], showlegend=False), row=2, col=1)

    fig.add_trace(go.Bar(name="Đang mở", y=wl["full_name"], x=wl["open_tasks"], orientation="h", marker_color=G_YELLOW), row=2, col=2)
    fig.add_trace(go.Bar(name="Đã xong", y=wl["full_name"], x=wl["done_tasks"], orientation="h", marker_color=G_GREEN), row=2, col=2)

    fig.update_layout(
        title_text="GDG-HUST Operation Hub · Interactive SQLite 3NF Analytics Dashboard",
        barmode="group",
        height=820,
        template="plotly_white",
        font=dict(family="Google Sans, Arial, sans-serif", size=12),
    )
    fig.write_html(out_path, include_plotlyjs="cdn")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate DA charts from 3NF SQLite database.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB, help="Path to gdg-hust-operation-3nf.sqlite")
    args = parser.parse_args()

    if not args.db.exists():
        raise FileNotFoundError(f"SQLite file not found: {args.db}. Run analytics/build_sample_db.py first.")

    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    frames = load_analytical_frames(args.db)

    save_chart_01_recruitment(frames["funnel"], CHARTS_DIR / "01_recruitment_funnel_gen6.png")
    save_chart_02_budget(frames["budget"], frames["budget_cat"], CHARTS_DIR / "02_event_budget_variance.png")
    save_chart_03_ops_workload(frames["sla"], frames["workload"], CHARTS_DIR / "03_operations_sla_workload.png")
    save_chart_04_executive_hero(frames, CHARTS_DIR / "04_executive_summary_dashboard.png")
    save_interactive_plotly(frames, CHARTS_DIR / "interactive_dashboard.html")

    print("Generated 4 PNG dashboards + 1 interactive Plotly HTML in:", CHARTS_DIR)


if __name__ == "__main__":
    main()
