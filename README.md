# Khung Game Câu Cá 3D — Hồ Câu Phi Hổ (Vite + Three.js + PWA)

Bộ khung này được tối ưu sẵn cho **điện thoại** (có nút Toàn màn hình / Xoay ngang, rung phản hồi `navigator.vibrate`, khóa `pixelRatio <= 1.5`, cài đặt PWA lên màn hình chính) và hỗ trợ **tự động nạp file `.glb` thật**.

## Cách chạy & đưa lên mạng 100% bằng điện thoại
1. Giải nén file zip này (hoặc mở trên **GitHub** tạo repo mới và tải toàn bộ các file lên).
2. Vào **https://vercel.com** (hoặc **Cloudflare Pages**), đăng nhập bằng GitHub, chọn **Import** repo vừa tạo rồi bấm **Deploy**.
3. Sau 1 phút bạn sẽ có link `https://...` — mở trên Chrome/Safari điện thoại và bấm **Thêm vào màn hình chính** để chơi toàn màn hình như app thật!

## Cách thay đồ câu bằng mô hình 3D thật (`.glb`)
- Tải/tạo file `.glb` (trên **Sketchfab** hoặc AI tạo 3D), nén nhẹ tại **https://gltf.report/**.
- Đổi tên file và đặt vào thư mục `public/models/`:
  - `rod_rest.glb` (cây chống cần chữ Y)
  - `bait_tray.glb` (giá đỡ khay mồi 3 bát)
  - `keepnet.glb` (rọng lưới đựng cá)
- Đẩy lên GitHub → Vercel tự động build lại và game sẽ **tự hiển thị model thật** của bạn!

## Chỉnh sửa nhanh trên điện thoại
- `src/main.js`: logic câu đài, camera, thời tiết, loài cá
- `src/models.js`: nơi nạp file `.glb` và mô hình fallback
- `src/audio.js`: âm thanh & rung điện thoại
- `src/style.css`: giao diện & nút bấm ngón cái
