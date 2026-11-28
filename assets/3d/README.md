# Kiến trúc 3D Asset Pipeline (`assets/3d/`) — GDG-HUST Operation

Thư mục này chứa tài nguyên 3D `.glb` xuất từ **Blender** cho khu vực Văn phòng 3D Isometric ở tab `Tổng quan` (`#home`).
Khi các trường trong `manifest.json` đang để `null`, hệ thống `AssetManager` trong `office_view.js` tự động dựng **Stylized Procedural Soft-Matte Pastel 3D Fallback** (0 lỗi 404 console). Bạn cũng có thể **kéo-thả trực tiếp file `.glb` vào khung 3D trên trình duyệt** để xem thử ngay lập tức!

## 1. Cấu trúc thư mục
```text
assets/3d/
├── manifest.json          # Khai báo đường dẫn .glb (bật khi đã xuất file từ Blender)
├── README.md              # Tài liệu quy ước đặt tên mesh Blender
├── draco/                 # Bộ giải mã nén Draco WASM/JS chạy local
├── club-office.glb        # Cách 1: File tổng hợp toàn văn phòng (đã bake lighting/AO)
├── desk_pod.glb           # Cách 2 (Modular): Cụm 1 bàn chuẩn để nhân bản cho 12 chỗ
├── character.glb          # Cách 2 (Modular): Nhân vật 3D ngồi làm việc
└── props.glb              # Cách 2 (Modular): 5 vật thể chức năng quanh rìa phòng
```

## 2. Quy ước đặt tên Mesh / Empty trong Blender (`club-office.glb`)
Khi xuất `club-office.glb` (glTF 2.0 Binary, bật nén **Draco** hoặc giữ nguyên PBR Roughness `0.75–0.85`, hệ trục `+Y Up`), đặt tên các Object/Collection gốc như sau để `AssetManager` tự gắn tương tác, đổi trạng thái dữ liệu thật và chạy hiệu ứng cô lập GSAP:

### A. 4 Đảo phòng ban (Zones)
- `zone_lead` — Đảo Trưởng Ban (2 bàn: `L-01`, `L-02` · Vàng bơ pastel)
- `zone_hr` — Đảo Phòng HR (2 bàn: `HR-01`, `HR-02` · Xanh bạc hà pastel)
- `zone_event` — Đảo Phòng Event (6 bàn: `E-01`..`E-06` · Xanh sky pastel)
- `zone_pr` — Đảo Phòng PR (2 bàn: `PR-01`, `PR-02` · Hồng san hô pastel)

### B. 12 Cụm bàn thành viên (`<CODE>` gồm: `L-01`, `L-02`, `HR-01`, `HR-02`, `E-01`..`E-06`, `PR-01`, `PR-02`)
- `desk_<CODE>` — Nhóm cha của cả cụm bàn (ví dụ `desk_E-01`)
- `pad_<CODE>` — Ô thảm/sàn dưới bàn (sẽ nhấc nhẹ `+0.08` khi hover & nhún khi click)
- `member_<CODE>` — Nhân vật 3D ngồi tại bàn (tự hiện khi `+Vào` / ẩn khi `Rời`)
- `screen_<CODE>` — Mặt màn hình máy tính (tự phát sáng khi `+Vào` / tắt khi `Rời`)
- `laptop_closed_<CODE>` — Laptop gập trên mặt bàn (tự hiện khi `Rời` bàn)
- `lamp_urgent_<CODE>` — Đèn bàn cảnh báo (tự bật sáng ấm khi có task `Gấp` / `Bị chặn` / thiếu hạn)
- `sticky_urgent_<CODE>` — Cụm giấy nhớ đỏ (tự hiện khi có task `Gấp`)

### C. 5 Vật thể 3D chức năng quanh rìa phòng
- `prop_vault` — Két sắt phân quyền & Thẻ thành viên (`Két & TV`)
- `prop_roadmap` — Bảng trắng lộ trình (`Lịch Sự Kiện`)
- `prop_keeptrack` — Tủ hồ sơ nhân sự 117 TV (`Tủ KeepTrack`)
- `prop_kanban` — Bảng công việc chung (`Bảng Việc`)
- `prop_pr_hub` — Góc sofa họp & kệ đối tác (`Họp & BGK`)

## 3. Kích hoạt file `.glb`
Sau khi đặt file vào `assets/3d/`, mở `assets/3d/manifest.json` và điền đường dẫn, ví dụ:
```json
{
  "version": "1.0",
  "dracoDecoderPath": "assets/3d/draco/",
  "sceneGlb": "assets/3d/club-office.glb",
  "modular": {
    "deskPod": null,
    "character": null,
    "props": null
  }
}
```
