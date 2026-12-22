# Ứng dụng đặt phòng

- Dự án dùng React và Vite.
- API chạy ở cổng 5191.

## Giao diện

- Dùng màu chính `#b3121b`.
- Hiển thị ngày theo mẫu “Thứ Hai, 14/12”.
- Không dùng hộp thoại `confirm()`.

## Đặt phòng

- Khi hủy lịch, ghi `cancelled_at` và giữ lại dòng dữ liệu.
- Khi trùng giờ trong cùng một phòng, trả mã HTTP 409.
- Không xóa phòng đã từng có lịch.


## Quy tắc ngừng sử dụng phòng

- Không xóa vật lý phòng đã từng có lịch.
- Không xóa bất kỳ bản ghi lịch nào, kể cả lịch đã hủy.
- Ngừng phòng bằng cách cập nhật trạng thái và thời điểm ngừng.
- Không cho ngừng phòng khi còn lịch sắp tới chưa hủy.
- Phòng đã ngừng không được đặt lịch mới.
- Phòng đã ngừng vẫn phải tra cứu được lịch sử.
- Phải hiển thị modal xác nhận trước khi ngừng phòng.
- Không sử dụng confirm().
- Backend phải kiểm tra trạng thái phòng.
- Trả HTTP 409 khi vi phạm quy tắc nghiệp vụ trên.