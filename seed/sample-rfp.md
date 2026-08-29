# Yêu cầu phát triển: Hệ thống Quản lý Đặt phòng Khách sạn Nội bộ

## 1. Bối cảnh

Khách hàng là một chuỗi khách sạn vừa và nhỏ (8 chi nhánh) hiện đang quản lý đặt phòng bằng Excel và điện thoại.
Khách hàng muốn có một hệ thống web nội bộ để nhân viên lễ tân quản lý đặt phòng, khách hàng, và báo cáo doanh thu.

## 2. Yêu cầu chức năng

- Đăng nhập cho nhân viên lễ tân và quản lý (phân quyền 2 cấp: Admin, Staff).
- Quản lý danh sách phòng: loại phòng, giá, trạng thái (trống/đang ở/đang dọn/bảo trì).
- Đặt phòng: tạo booking mới, chọn ngày nhận/trả phòng, tính giá tự động theo số đêm và loại phòng.
- Check-in / Check-out: cập nhật trạng thái phòng, ghi nhận thanh toán.
- Quản lý khách hàng: lưu thông tin liên hệ, lịch sử lưu trú.
- Báo cáo doanh thu theo ngày/tháng, tỷ lệ lấp đầy phòng (occupancy rate).
- Thông báo qua email khi có đặt phòng mới hoặc hủy phòng.
- Tìm kiếm phòng trống theo khoảng ngày.
- Xuất báo cáo doanh thu ra Excel.

## 3. Yêu cầu phi chức năng

- Hỗ trợ đồng thời tối thiểu 20 nhân viên lễ tân trên 8 chi nhánh.
- Giao diện tiếng Việt, responsive cho tablet (lễ tân dùng tại quầy).
- Dữ liệu phải được sao lưu hàng ngày.
- Thời gian phản hồi dưới 2 giây cho các thao tác tìm kiếm/tạo booking.

## 4. Ràng buộc

- Ngân sách và timeline: khách hàng ưu tiên triển khai nhanh, chấp nhận MVP trước, các báo cáo nâng cao (BI dashboard) làm giai đoạn sau.
- Không cần tích hợp cổng thanh toán online ở giai đoạn đầu — thanh toán ghi nhận thủ công.
- Cần tích hợp gửi email (SMTP) cho thông báo.

## 5. Ngoài phạm vi

- Ứng dụng di động (mobile app) riêng — chỉ cần web responsive.
- Tích hợp kênh OTA (Booking.com, Agoda) — để giai đoạn 2.
- Đa ngôn ngữ giao diện (chỉ cần tiếng Việt cho MVP).
