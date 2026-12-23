# Báo cáo đối chiếu giao diện

Ngày 2026-12-24: metadata Figma page `0:1` có 100 frame mang mã ST/JB/CG/EM/AD và một frame design system. Page `low-fi` có 202 frame trực tiếp khác, gồm các bản sao, wireframe và một container không có mã; xem `figma-lowfi-inventory.md`. Bảng node Page 1 và state React Native nằm trong `figma-screen-mapping.md`.

## Phương pháp và phạm vi

- Đã lấy design context và screenshot Figma cho ST-01 đến ST-05 trong phiên rà soát này.
- Đã đọc trực tiếp `mobile-expo/App.tsx`; chưa có screenshot runtime từ thiết bị Android hoặc iOS để căn kích thước và so sánh.
- Các nhận xét bên dưới là đối chiếu mã nguồn với thiết kế, không phải đo sai lệch pixel. Không có màn hình nào được chứng nhận pixel-perfect.

| Màn hình | Figma | Trước | Thay đổi trong phiên | Sai lệch hoặc giới hạn | Xác minh |
| --- | --- | --- | --- | --- | --- |
| ST-01 Splash | `12:93`, 390 × 884 | Footer dùng `marginTop: 120`; splash không cuộn được trên màn thấp. | Dùng kích thước vùng hero và footer tối thiểu theo context Figma; bọc nội dung trong `ScrollView`; tải Roboto Flex. | Thiếu nền blur, đường trang trí và icon gốc; font, safe area và vị trí thực tế chưa đo. | Chưa so sánh runtime. |
| ST-02 Welcome | `12:2`, 390 × 891.5 | Ảnh hero và các khối nội dung đã có; dùng ký tự thay icon. | Áp dụng Roboto Flex và tám SVG xuất từ Figma qua `expo-image`. | Cần xác minh SVG và font trên iOS; có thêm lối vào quản trị demo để giữ khả năng truy cập hiện tại, không có trong frame Figma. | Chưa so sánh runtime. |
| ST-03, ST-04 | `12:285`, `12:142` | Bản đầu dùng font hệ thống và ký hiệu thay icon. | Áp dụng Roboto Flex. | Icon và nhiều chi tiết bố cục còn cần đối chiếu; chưa xác minh font runtime. | Chưa so sánh runtime. |
| ST-05 | `12:388` | Bản đầu dùng font hệ thống và ký hiệu thay icon vai trò. | Áp dụng Roboto Flex; thêm bốn SVG Figma cho nút quay lại và ba vai trò. | Còn các icon khác, sai lệch bố cục và trạng thái cần đối chiếu runtime. | Chưa so sánh runtime. |
| 95 frame còn lại | Xem bảng mapping | Đã có bản dựng đầu. | Chưa chỉnh sửa trong phiên. | Chưa kiểm tra chi tiết theo screenshot runtime trong phiên này. | Chưa so sánh runtime. |

Trên Windows, `adb devices -l` không thấy thiết bị. Người dùng hiện dùng iPhone; máy chưa có `idevice_id`, `idevicescreenshot` hoặc `xcrun`. Expo Web không được dùng làm bằng chứng thay cho ảnh iOS. Muốn hoàn thành đối chiếu từng màn cần nguồn ảnh iOS thực tế hoặc môi trường iOS có thể chụp tự động.
