# Figma design system: ghi nhận ban đầu

Nguồn: Figma file `EFUViGVAFX2YEJhUKPRZSx`, design context ST-01 (`12:93`) và ST-02 (`12:2`). Đây là các giá trị nhìn thấy tại hai frame, chưa phải tập hợp đầy đủ cho toàn bộ thiết kế. `get_variable_defs` tại ST-01 trả `{}`; node design system `451:64` trả 54 biến, được ghi nguyên giá trị trong [bảng biến](figma-variable-inventory.md).

| Thuộc tính | Giá trị quan sát được | Nguồn |
| --- | --- | --- |
| Nền | `#F7F9FB` | ST-01, ST-02 |
| Xanh nhấn | `#0051D5` | ST-01, ST-02 |
| Chữ xanh đậm | `#002549` | ST-01, ST-02 |
| Chữ phụ | `#43474F` | ST-01, ST-02 |
| Chữ mờ | `#73777F` | ST-01 |
| Nền badge | `#ECEEF0` | ST-01 |
| Nền banner | `#DBE1FF` | ST-02 |
| Nền badge SDG | `#96F7B5` với opacity 60% | ST-01 |
| Font | Roboto Flex Regular, Medium, SemiBold, Bold | ST-01, ST-02 |
| Tiêu đề chính | 26 px, line-height 34 px, letter-spacing -0.65 px, bold | ST-01, ST-02 |
| Đệm ngang | 16 px | ST-01, ST-02 |
| Logo container | 112 × 112 px, padding 12 px, radius 16 px | ST-01 |
| Hero hình ảnh | 358 × 208 px tại frame rộng 390 px | ST-02 |
| Padding / radius thẻ | 12 px / 12 px | ST-02 |

Roboto Flex đã được tải từ kho Google Fonts cùng giấy phép OFL và tích hợp qua `expo-font` cho ST-01 đến ST-05. Các màn khác chưa áp dụng font này. Trọng lượng font, cách xuống dòng và tải font trên thiết bị chưa được xác minh runtime. `mobile-expo/assets` có logo và ảnh Welcome đã có sẵn; tám SVG của ST-02 và bốn SVG của ST-05 được tải từ Figma và hiển thị qua `expo-image`. Những vector khác và các lớp blur chưa được tích hợp đầy đủ. Chưa thực hiện phép so sánh screenshot runtime để xác nhận vị trí hoặc kích thước trên iOS / Android.
