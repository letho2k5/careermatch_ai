# CareerMatch AI — Expo

Phiên bản React Native đang được chuyển từ ứng dụng Flutter. Hiện có bản đầu của ST-01 đến ST-20, gồm xác thực, trang chủ demo, thiết lập hồ sơ và các màn CV. Các biểu mẫu xác thực chỉ là giao diện demo, chưa kết nối backend hay gửi email; hồ sơ chỉ lưu tạm trong phiên. CV được chọn không tải lên và quá trình phân tích chỉ là mô phỏng. Các nhóm màn hình và luồng nghiệp vụ còn lại chưa được chuyển; các nút dẫn tới màn chưa có sẽ thông báo rõ.

Nhóm việc làm hiện có bản đầu JB-01 đến JB-20 với danh sách mẫu cục bộ, tìm kiếm, lưu tạm, so sánh kỹ năng và luồng ứng tuyển demo. Ứng tuyển chỉ tạo bản ghi trong phiên, không gửi CV hay hồ sơ đến nhà tuyển dụng. Các tiêu chí lọc/sắp xếp thiếu dữ liệu và kết quả AI thực tế chưa được hỗ trợ. Chưa đối chiếu screenshot runtime với Figma.

Nhóm định hướng nghề nghiệp có bản đầu CG-01 đến CG-20. Mục tiêu và học liệu là dữ liệu minh họa; việc đối chiếu dùng tên kỹ năng tự nhập, danh sách ưu tiên và tiến độ tự đánh dấu chỉ lưu trong phiên. Bài đánh giá gồm 5 câu mẫu, không cấp chứng chỉ hoặc gửi kết quả lên máy chủ. Luyện phỏng vấn là demo bằng văn bản với phản hồi dựa trên từ khóa và độ dài, không kết nối AI hoặc nhà tuyển dụng.

Nhóm nhà tuyển dụng có bản đầu EM-01 đến EM-20, mở từ màn chọn vai trò. Đăng ký, đăng nhập, hồ sơ và trạng thái thẩm định là minh họa trong phiên; không tạo tài khoản hoặc xác minh doanh nghiệp. Dashboard chưa có dữ liệu thực tế. Tin tuyển dụng chỉ có bản nháp trong phiên, chưa gửi duyệt hoặc đăng tuyển. Hồ sơ ứng viên và điểm khớp là dữ liệu mẫu; shortlist và lịch phỏng vấn chỉ lưu trong phiên, không gửi email.

Nhóm quản trị có bản đầu AD-01 đến AD-20, truy cập bằng liên kết demo trên màn chào mừng. Trạng thái duyệt và xử lý báo cáo chỉ thay đổi dữ liệu mẫu tạm thời và không xác thực, cấp quyền, đăng tuyển hoặc gửi email. Cài đặt chỉ thay đổi giao diện minh họa. Dữ liệu có thể bị xóa khi rời màn hình hoặc đóng ứng dụng.

## Chạy trên Android

1. Cài Expo Go phù hợp với Expo SDK 58 trên điện thoại Android.
2. Trong PowerShell, chạy:

   ```powershell
   cd E:\HOCKY1NAM4\UXUI\careermatch_ai\mobile-expo
   npm install
   npx expo start
   ```

3. Kết nối máy tính và điện thoại vào cùng mạng và mở dự án từ mã QR bằng Expo Go. Nếu mạng LAN không kết nối được, xem hướng dẫn kết nối của Expo CLI.

Ảnh logo, Welcome và ảnh hồ sơ trong onboarding là asset tải từ frame Figma. Roboto Flex được tải từ Google Fonts theo giấy phép OFL và hiện áp dụng cho Splash đến Choose Role. Các màn còn lại, biểu tượng và hiệu ứng nền vẫn cần đối chiếu và hoàn thiện. Chưa có so sánh ảnh chụp runtime với Figma nên chưa xác nhận độ giống pixel.
