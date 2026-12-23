# Thiết kế chức năng ngừng sử dụng phòng

## Vì sao chặn khi còn lịch sắp tới?

Người đặt đã dành thời gian và có thể đã gửi lời mời họp. Tự hủy lịch khi ngừng phòng khiến họ mất chỗ mà chưa kịp tìm phương án khác. Tự chuyển phòng cũng có thể đưa một nhóm sang phòng thiếu chỗ. Vì vậy, hệ thống giữ nguyên phòng và lịch, trả HTTP 409 để người quản lý phối hợp với người đặt.

Ví dụ, nếu Phòng Sen còn một cuộc họp tuần sau, người đặt có thể đặt phòng thay thế, thông báo cho người tham dự rồi hủy lịch cũ. Sau khi xử lý hết lịch sắp tới, người quản lý xác nhận ngừng lại. Cách này cần thêm bước phối hợp nhưng người đặt chủ động quyết định và lịch cũ vẫn tra cứu được.

Theo [mã API](../server/index.js), lịch chặn thao tác khi cùng phòng, `cancelled_at IS NULL` và ngày giờ bắt đầu lớn hơn thời điểm hiện tại theo giờ Việt Nam (UTC+7). Lịch đã hủy và lịch đã qua không chặn. **Giới hạn hiện tại** là cuộc họp đang diễn ra cũng không chặn vì API chỉ so sánh giờ bắt đầu.

## Luồng dữ liệu

```mermaid
flowchart TD
  U[Người quản lý] -->|Chọn phòng| UI[Rooms.jsx]
  UI --> M{Xác nhận ngừng?}
  M -->|Hủy| C[Đóng hộp thoại, không gửi yêu cầu]
  M -->|Đồng ý| A[PATCH /api/rooms/:id/deactivate]
  R[(rooms)] -->|Mã và trạng thái phòng| A
  A -->|Không tồn tại| E[404]
  A -->|Đã ngừng| F[409]
  A -->|Đang hoạt động| Q{UPDATE có điều kiện}
  B[(bookings)] -->|room_id, date, start_time, cancelled_at| Q
  Q -->|Còn lịch sắp tới chưa hủy| F
  Q -->|Đủ điều kiện| R
  R -->|200 và phòng vừa cập nhật| V[Hiển thị đã ngừng và nút Lịch sử]
  F --> D[Hiện lỗi trong hộp thoại]
  E --> D
  V -->|GET /api/rooms/:id/history| H[API lịch sử]
  B -->|Tất cả lịch của phòng| H
  H -->|Danh sách và thời điểm hủy| L[Hộp thoại lịch sử]
```

## Dữ liệu và trách nhiệm

- [SQLite](../server/db.js) liên kết một `rooms.id` với nhiều `bookings.room_id`. Khi ngừng, API đổi `status` từ `active` sang `inactive` và ghi `deactivated_at` theo ISO UTC. Khóa phòng và các dòng lịch vẫn giữ nguyên.
- Điều kiện `NOT EXISTS` nằm trong chính lệnh `UPDATE`. Nếu có lịch mới trong lúc hộp thoại mở, API kiểm tra lại khi ghi. Hủy lịch là thao tác riêng, chỉ ghi `cancelled_at`.
- [Rooms.jsx](../src/Rooms.jsx) dùng hộp thoại xác nhận, khóa nút trong lúc lưu và cập nhật thẻ phòng bằng dữ liệu API trả về. Tải lại trang gọi `GET /api/rooms`.
- API kiểm tra trạng thái cả khi đặt mới lẫn đổi giờ vì đổi giờ tạo một dòng lịch mới. Nhờ đó, yêu cầu từ tab cũ vẫn bị chặn dù giao diện chưa cập nhật.
