# Tìm Đạo (Vạn Kiếp Tu Tiên)

Mod hỗ trợ cho game **Vạn Kiếp Tu Tiên**, gộp sẵn bộ tính năng của **Hỗ Trợ Tân Thủ 4.6** (Mèo Lão Tổ) với giao diện thủy mặc và tự động cập nhật online từ GitHub.

## Cài đặt lần đầu

Trong game, mở **Cấu hình → Mods**:

- **Cách 1 (Khuyên dùng — dán link):** Cài mod từ URL:
  `https://raw.githubusercontent.com/sieudoc1st/tim-dao-vktt/main/tim-dao.zip`
- **Cách 2 (Cài từ file zip):** Tải tệp `tim-dao.zip` (hoặc `Tìm Đạo vX.Y.Z.zip`) rồi chọn tệp để cài.

## Cơ chế tự động cập nhật

- Mod kiểm tra `https://raw.githubusercontent.com/sieudoc1st/tim-dao-vktt/main/version.json` khi mở game và mỗi 3 tiếng (hoặc bấm nút `🔄` ở **Thêm → Cài đặt**).
- Khi có bản mới hơn, mod tự tải `tim-dao.zip` lúc máy rảnh, kiểm tra mã **SHA-256** từng tệp và kiểm tra cú pháp JS rồi ghi vào kho `IndexedDB` (`tu-tien-mods`) để áp dụng ở lần mở game tiếp theo (hoặc bấm `↻ Dùng ngay`).
- Nếu bản mới bị lỗi lúc khởi động quá 2 lần liên tiếp, mod tự khôi phục bản cũ từ kho sao lưu (`tim-dao-cap-nhat`), hoặc cho phép bấm `↩ Quay về bản cũ` / nút cứu hộ `道!`.

## Quy trình phát hành bản mới (dành cho dev)

1. Sửa tính năng trong `main.js` và tăng `VER` (trùng với `version` trong `mod.yaml` + thêm mục `🆕 X.Y.Z:` đầu `mod.yaml`).
2. Chạy đóng gói tự động:
   ```powershell
   node release.mjs
   ```
   Script sẽ kiểm tra cú pháp JS, sinh `tim-dao.zip`, cập nhật `version.json` (kèm SHA-256) và chép ra `../Tìm Đạo vX.Y.Z.zip`.
3. Đẩy lên GitHub:
   ```powershell
   git add -A; git commit -m "Release vX.Y.Z"; git push
   ```
