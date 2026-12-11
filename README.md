# Tìm Đạo (Vạn Kiếp Tu Tiên)

Mod hỗ trợ cho game **Vạn Kiếp Tu Tiên**, tách 2 tab riêng ở thanh trên: **🧭 Tìm Đạo** (tính năng riêng) và **🐱 Mèo Lão Tổ** (**Hỗ Trợ Tân Thủ 4.16.1** nguyên bản) với giao diện thủy mặc và tự động cập nhật online từ GitHub.

## ⚠️ Luật ưu tiên #1 (Bắt buộc cho mọi bản sửa / cập nhật sau)

- **Giữ nguyên 100% vị trí khi đóng/mở lại hoặc tải lại trang:** Khi người dùng tắt mod ở tab nguồn (`🧭 Tìm Đạo` hoặc `🐱 Mèo Lão Tổ`), nhóm, mục và vị trí cuộn (`scrollTop`) nào, thì lúc bấm mở lại hay nhấn `F5` tải lại trang **bắt buộc phải mở đúng lại tab nguồn, nhóm, mục và vị trí cuộn đó**.
- **Không tự ý nhảy tab:** Tuyệt đối không tự nhảy sang Hộp tin, Tự Săn, Canh đồ hay Hướng dẫn lúc mở mod nếu người dùng không tự bấm. Mọi bản sửa hoặc cập nhật Hỗ Trợ Tân Thủ về sau **phải ưu tiên giữ luật này** trước tiên.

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
