# Kiểm tra UI Expo — trạng thái đang thực hiện

Ngày 2026-12-24. Đây không phải báo cáo hoàn thành pixel-perfect.

| Kiểm tra | Kết quả |
| --- | --- |
| Figma | Hai page: `0:1` có 100 frame có mã và một frame design system; `low-fi` có 202 frame trực tiếp khác, gồm các bản sao, wireframe và một container. Tổng 303 frame trực tiếp; không bao gồm các frame con lồng nhau. |
| Mapping | 100 mã / node / state, gồm Splash là trạng thái khởi động; đối chiếu tên file và state trong source. |
| Screenshot runtime | 0 ảnh iOS / Android trong phiên; 0 so sánh pixel. |
| TypeScript | `npx.cmd tsc --noEmit`: exit 0 sau sửa Splash. |
| Expo Doctor | `npx.cmd --yes expo-doctor`: 20/20 checks passed, exit 0, khi chạy với quyền phù hợp để ghi cache. |
| Dependency | `npx.cmd expo install --check`: Dependencies are up to date, exit 0 sau khi thêm `expo-font`. `npm audit --omit=dev`: exit 1, 3 moderate trong chuỗi `expo` → `@expo/fingerprint` → `minimatch`; chưa áp dụng `--force`. |
| Metro | `expo start --offline --port 8091` khởi động; yêu cầu bundle Android và iOS lần lượt trả HTTP 200. Điều này không chứng minh chạy trên thiết bị. |
| Thiết bị / responsive | Android: không có thiết bị ADB; iOS: chưa có ảnh runtime. Chưa xác minh bảy viewport, bàn phím hoặc font scaling. |
| Font | Roboto Flex variable và giấy phép OFL đã được thêm; ST-01 đến ST-05 dùng font qua `expo-font`. Chưa xác minh font được tải và hiển thị trên thiết bị. |
| Asset ST-02 | Tám icon SVG xuất từ Figma được đưa vào `assets/figma-icons` và dùng qua `expo-image`. Chưa xác minh SVG được vẽ đúng trên iOS. |
| Asset ST-05 | Bốn icon SVG xuất từ Figma được đưa vào `assets/figma-icons` và dùng qua `expo-image`. Chưa xác minh trạng thái màu trên iOS. |
| Lint / test | `mobile-expo/package.json` chưa khai báo script lint hoặc test. Chưa có kết quả unit, component, navigation hay API integration test. |
| Backend | Không thấy API client, secure storage hoặc authentication thật trong mã Expo được kiểm tra. Chưa chạy backend regression; dữ liệu Expo hiện là demo. |

Lần chạy đầu `expo install --check` và `expo-doctor` trong sandbox gặp `EPERM` khi ghi cache người dùng; chạy lại bằng quyền phù hợp thành công như trên. Không sửa ACL, dependency hoặc cấu hình nền tảng.
