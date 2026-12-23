# Kiểm thử ngừng Phòng Sen ngày 23/12/2026

Chạy React trên Vite và Chrome với API Node.js và SQLite riêng. Phòng Sen có lịch số 1 “Họp nhóm tuần” ngày 14/12/2026. Tạo thêm lịch số 4 ngày 14/12/2099 từ 09:00 đến 10:00 qua API, nhận HTTP 201.

## Ba cách thử phá quy tắc

| Thao tác trực tiếp qua API | Mong đợi | Kết quả thực tế |
|---|---|---|
| 1. Gọi `PATCH /api/rooms/1/deactivate` khi lịch 4 chưa hủy | Từ chối ngừng, giữ lịch | **Đạt** · 409 “Phòng còn lịch sắp tới chưa hủy”. Phòng vẫn active, lịch sử không đổi. |
| 2. Sau khi ngừng, gửi `POST /api/bookings` với roomId 1 ngày 14/12/2099, 11:00–12:00, khung giờ trống | Chặn kể cả khi bỏ qua giao diện | **Đạt** · 409 “Phòng đã ngừng sử dụng”. Không phát sinh lịch. |
| 3. Gửi `PATCH /api/bookings/1/reschedule` đổi sang 15:00–16:00 tại phòng đã ngừng | Chặn tạo lịch qua đường đổi giờ | **Đạt** · 409 “Phòng đã ngừng sử dụng”. Lịch 1 vẫn là 09:00–10:00 và chưa bị hủy. |

## Thao tác hợp lệ giữa lần 1 và lần 2

Hủy riêng lịch 4 qua `PATCH /api/bookings/4/cancel` nhận 200. Phòng Sen vẫn đang hoạt động và có đủ ba nút.

![Trước khi ngừng](truoc.png)

Chọn **Ngừng sử dụng** trên thẻ Phòng Sen rồi kiểm tra tên phòng trong hộp thoại.

![Xác nhận Phòng Sen](xac-nhan.png)

Xác nhận nhận HTTP 200, trạng thái `inactive` và có `deactivated_at`. Sau khi tải lại, Phòng Sen chỉ còn nút Lịch sử. Phòng Trúc và Phòng Mai vẫn hoạt động.

![Sau khi ngừng và tải lại](sau.png)

Sau lần 3, `GET /api/rooms/1/history` trả 200. So sánh toàn bộ phản hồi với lúc ngay trước khi ngừng cho thấy hai dòng giống hệt, bao gồm thời điểm hủy lịch 4.

![Lịch sử Phòng Sen sau khi thử phá](lich-su.png)

## Chạy lại

Xem [phản hồi API theo thứ tự chạy](ket-qua.json) và [mã kiểm thử](test-rooms.mjs). Tại thư mục ứng dụng, sau khi cài phụ thuộc, dùng Chrome và chạy các lệnh sau. Lần chạy mới sẽ ghi lại bốn ảnh và tệp JSON.

```sh
npm install --no-save --package-lock=false playwright-core
node docs/test-rooms.mjs
```

Kịch bản sao chép hai tệp máy chủ sang thư mục tạm, đổi cổng lắng nghe sang cổng nội bộ tự chọn và khởi tạo SQLite bằng dữ liệu mẫu. Không dùng cơ sở dữ liệu đang làm việc.
