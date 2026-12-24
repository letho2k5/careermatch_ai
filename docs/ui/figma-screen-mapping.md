# Đối chiếu màn hình Figma và Expo

Kiểm kê từ metadata Figma page `0:1` trong phiên này: 100 frame tên ST/JB/CG/EM/AD, mỗi nhóm 20, cùng một frame design system `451:64`. Page `low-fi` có 202 frame trực tiếp khác, gồm bản sao, biến thể và một container không có mã; xem [kiểm kê low-fi](figma-lowfi-inventory.md). Metadata còn chứa nhiều layer con; số lượng frame trực tiếp không phải tổng số layer.

`UI code` records implementation status only. `Expo runtime screenshot` records device/runtime capture; no screen is marked pixel-perfect without a matched screenshot comparison.

Các route dưới đây là giá trị state nội bộ, không phải URL hoặc Expo Router. Mapping được đối chiếu tên và code hiện có; không xác nhận độ đúng của toàn bộ tương tác hoặc giao diện. Splash là trạng thái khởi động, không phải route riêng. Tất cả các hàng chưa có so sánh screenshot Android/iOS trong phiên này.

| Page Figma | Frame | Node ID | Màn Expo / file | State điều hướng | UI code | Expo runtime screenshot | Sai lệch còn lại |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Page 1 | ST-01 - Splash | `12:93` | `mobile-expo/App.tsx` | `splash (startup)` | IMPLEMENTED | Not captured | Figma screenshot reviewed; runtime screenshot and pixel comparison remain unavailable |
| Page 1 | ST-02 - Welcome | `12:2` | `mobile-expo/App.tsx` | `welcome` | IMPLEMENTED | Not captured | Figma screenshot reviewed; runtime screenshot and pixel comparison remain unavailable |
| Page 1 | ST-03 - Onboarding 1 | `12:285` | `mobile-expo/Onboarding.tsx` | `onboarding-one` | IMPLEMENTED | Not captured | Figma hierarchy retained; all profile and job details are explicitly illustrative; runtime screenshot not captured |
| Page 1 | ST-04 - Onboarding 2 | `12:142` | `mobile-expo/Onboarding.tsx` | `onboarding-two` | IMPLEMENTED | Not captured | Skill values and learning module are labeled illustrative; no real assessment or course verification; runtime screenshot not captured |
| Page 1 | ST-05 - Choose Role | `12:388` | `mobile-expo/Onboarding.tsx` | `choose-role` | IMPLEMENTED | Not captured | Role selection and student/employer paths remain; advisor path reports unavailable; runtime screenshot not captured |
| Page 1 | ST-06 - Student Sign Up | `12:495` | `mobile-expo/Auth.tsx` | `signup` | IMPLEMENTED | Not captured | Signup UI and form checks; no real account creation, campus verification, or email; runtime screenshot not captured |
| Page 1 | ST-07 - Email Verification | `12:727` | `mobile-expo/Auth.tsx` | `verify` | IMPLEMENTED | Not captured | Six-digit demo interaction and resend timer; no email is sent or code authenticated; runtime screenshot not captured |
| Page 1 | ST-08 - Student Login | `12:636` | `mobile-expo/Auth.tsx` | `login` | IMPLEMENTED | Not captured | Input validation and demo navigation remain; no authenticated session or token; runtime screenshot not captured |
| Page 1 | ST-09 - Forgot Password | `12:818` | `mobile-expo/Auth.tsx` | `forgot` | IMPLEMENTED | Not captured | Email syntax validation and reset-demo navigation; no recovery email is sent; runtime screenshot not captured |
| Page 1 | ST-10 - Reset Password | `12:887` | `mobile-expo/Auth.tsx` | `reset` | IMPLEMENTED | Not captured | Password rules and confirmation are local only; password is not persisted; runtime screenshot not captured |
| Page 1 | ST-11 - Student Home First Visit | `12:997` | `mobile-expo/Student.tsx` | `student-home` | PARTIALLY IMPLEMENTED | Chưa chụp | Đã chỉnh bố cục và icon; còn cần đối chiếu runtime và header |
| Page 1 | ST-12 - Profile Setup 1 | `12:1465` | `mobile-expo/Student.tsx` | `profile-one` | PARTIALLY IMPLEMENTED | Chưa chụp | Đã cập nhật header, tiến độ và lựa chọn; còn cần hoàn thiện bố cục |
| Page 1 | ST-13 - Profile Setup 2 | `12:1201` | `mobile-expo/Student.tsx` | `profile-two` | PARTIALLY IMPLEMENTED | Chưa chụp | Đã cập nhật header, tiến độ và lựa chọn; còn cần hoàn thiện bố cục |
| Page 1 | ST-14 - Education Form | `12:1673` | `mobile-expo/Student.tsx` | `education` | PARTIALLY IMPLEMENTED | Chưa chụp | Form được chia khu vực, giữ thông tin nhập trong phiên; chưa so sánh screenshot runtime |
| Page 1 | ST-15 - Skills Form | `12:1877` | `mobile-expo/Student.tsx` | `skills` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout updated from Figma; demo data and runtime visual verification remain |
| Page 1 | ST-16 - Experience Form | `12:2087` | `mobile-expo/Student.tsx` | `experience` | PARTIALLY IMPLEMENTED | Chưa chụp | Form có summary và vùng nhập có cấu trúc; chưa so sánh screenshot runtime |
| Page 1 | ST-17 - Upload CV | `12:2294` | `mobile-expo/Cv.tsx` | `cv-upload` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout updated from Figma; demo data and runtime visual verification remain |
| Page 1 | ST-18 - CV Upload Progress | `12:2483` | `mobile-expo/Cv.tsx` | `cv-progress` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout updated from Figma; demo data and runtime visual verification remain |
| Page 1 | ST-19 - CV Analysis Result | `12:2706` | `mobile-expo/Cv.tsx` | `cv-result` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout updated from Figma; demo data and runtime visual verification remain |
| Page 1 | ST-20 - Edit Extracted Skills | `12:2933` | `mobile-expo/Cv.tsx` | `cv-skills` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout updated from Figma; demo data and runtime visual verification remain |
| Page 1 | JB-01 - Job Home | `13:3180` | `mobile-expo/Jobs.tsx` | `jobs-home` | PARTIALLY IMPLEMENTED | Chưa chụp | Search and card layouts revised; missing assets and native visual verification remain |
| Page 1 | JB-02 - Job Search | `13:3522` | `mobile-expo/Jobs.tsx` | `jobs-search` | PARTIALLY IMPLEMENTED | Chưa chụp | Search and card layouts revised; missing assets and native visual verification remain |
| Page 1 | JB-03 - Search Suggestions | `13:4349` | `mobile-expo/Jobs.tsx` | `jobs-suggestions` | PARTIALLY IMPLEMENTED | Chưa chụp | Search and card layouts revised; missing assets and native visual verification remain |
| Page 1 | JB-04 - Search Results | `13:3759` | `mobile-expo/Jobs.tsx` | `jobs-results` | PARTIALLY IMPLEMENTED | Chưa chụp | Search and card layouts revised; missing assets and native visual verification remain |
| Page 1 | JB-05 - Filter Jobs | `13:4079` | `mobile-expo/Jobs.tsx` | `jobs-filters` | PARTIALLY IMPLEMENTED | Chưa chụp | Search and card layouts revised; missing assets and native visual verification remain |
| Page 1 | JB-06 - Sort Jobs | `13:4759` | `mobile-expo/Jobs.tsx` | `jobs-sort` | PARTIALLY IMPLEMENTED | Chưa chụp | Five options update real local demo sort order; SDG 8 trust ordering remains explicitly illustrative |
| Page 1 | JB-07 - Job Detail | `13:4537` | `mobile-expo/Jobs.tsx` | `job-detail` | PARTIALLY IMPLEMENTED | Chưa chụp | Detail sections, tabs, timeline and working save/apply actions added; company artwork and runtime screenshot comparison remain |
| Page 1 | JB-08 - Company Detail | `13:4911` | `mobile-expo/Jobs.tsx` | `company-detail` | PARTIALLY IMPLEMENTED | Chưa chụp | Company profile hierarchy, tabs, SDG transparency, demo follow state, and job actions added; original office photos and iOS runtime comparison remain unavailable |
| Page 1 | JB-09 - Recommended Jobs | `13:5130` | `mobile-expo/Jobs.tsx` | `jobs-recommended` | PARTIALLY IMPLEMENTED | Chưa chụp | Three recommendation cards, threshold filters, in-session skill overlap reasons, and honest demo score labels added; live ranking API and iOS runtime comparison remain unavailable |
| Page 1 | JB-10 - Match Explanation | `13:5401` | `mobile-expo/Jobs.tsx` | `job-match` | PARTIALLY IMPLEMENTED | Chưa chụp | Skill overlap is computed from current session data; education, career goal and experience are shown as unscored due missing inputs; AI claims removed |
| Page 1 | JB-11 - Compare Skills | `13:5600` | `mobile-expo/Jobs.tsx` | `compare-skills` | PARTIALLY IMPLEMENTED | Chưa chụp | Skill-name overlap and missing skills are derived from current session; proficiency levels and original matching artwork remain unavailable |
| Page 1 | JB-12 - Saved Jobs | `13:5829` | `mobile-expo/Jobs.tsx` | `jobs-saved` | PARTIALLY IMPLEMENTED | Chưa chụp | Shared saved-job state, session filters, removable reminder, and detail/apply actions added; deadlines remain illustrative and unverified |
| Page 1 | JB-13 - Save Confirmation | `13:6075` | `mobile-expo/Jobs.tsx` | `save-confirmation` | PARTIALLY IMPLEMENTED | Chưa chụp | Confirmation appears only after shared saved state updates; reminder toggles are local demo controls, not push notifications |
| Page 1 | JB-14 - Apply Step 1 | `13:6195` | `mobile-expo/Apply.tsx` | `apply-step` | PARTIALLY IMPLEMENTED | Chưa chụp | Progress header, contact fields, in-session validation, availability choices, privacy note and CV navigation added; actual profile autofill and backend submission remain unavailable |
| Page 1 | JB-15 - Select CV | `13:6342` | `mobile-expo/Apply.tsx` | `apply-cv` | PARTIALLY IMPLEMENTED | Chưa chụp | In-session device file picker, local-only selected CV state, 5 MB validation and optional cover note added; no persisted CV library or upload API |
| Page 1 | JB-16 - Application Review | `13:6502` | `mobile-expo/Apply.tsx` | `apply-review` | PARTIALLY IMPLEMENTED | Chưa chụp | Review cards, edit navigation, local CV/cover preview and explicit demo consent added; no backend submission or security claims |
| Page 1 | JB-17 - Apply Success | `13:6714` | `mobile-expo/Apply.tsx` | `apply-success` | PARTIALLY IMPLEMENTED | Chưa chụp | Success view is shown only after a valid local application record is created; displays local reference and clearly states no employer submission occurred |
| Page 1 | JB-18 - My Applications | `13:6812` | `mobile-expo/Apply.tsx` | `applications` | PARTIALLY IMPLEMENTED | Chưa chụp | Lists only application records created in the current session, with empty state and detail/timeline navigation; real employer statuses are not fabricated |
| Page 1 | JB-19 - Application Detail | `13:7058` | `mobile-expo/Apply.tsx` | `application-detail` | PARTIALLY IMPLEMENTED | Chưa chụp | Shows the selected local record, CV, applicant fields and only the known not-submitted status; demo-record deletion and timeline navigation work |
| Page 1 | JB-20 - Application Status Timeline | `13:7253` | `mobile-expo/Apply.tsx` | `application-timeline` | PARTIALLY IMPLEMENTED | Chưa chụp | Shows the created local record as the only completed event; submission, employer review, interview and result remain explicitly pending/unavailable |
| Page 1 | CG-01 - Career Dashboard | `202:2` | `mobile-expo/Career.tsx` | `career-home` | PARTIALLY IMPLEMENTED | Chưa chụp | Dashboard hierarchy aligned to CG-01; Figma screenshot reviewed, but no Expo runtime screenshot or pixel comparison is available |
| Page 1 | CG-02 - Skill Overview | `85:5289` | `mobile-expo/Career.tsx` | `career-skills` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-03 - Skill Gap Summary | `85:6726` | `mobile-expo/Career.tsx` | `career-gap` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-04 - Missing Skill Detail | `85:5951` | `mobile-expo/Career.tsx` | `career-missing` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-05 - Skill Priority | `85:5591` | `mobile-expo/Career.tsx` | `career-priority` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-06 - Learning Resources | `85:6983` | `mobile-expo/CareerLearning.tsx` | `career-resources` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-07 - Learning Resource Detail | `85:6163` | `mobile-expo/CareerLearning.tsx` | `career-resource` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-08 - Career Goal Select | `85:6440` | `mobile-expo/CareerLearning.tsx` | `career-goals` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-09 - Career Goal Detail | `85:7613` | `mobile-expo/CareerLearning.tsx` | `career-goal-detail` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-10 - Roadmap Overview | `85:7276` | `mobile-expo/CareerLearning.tsx` | `career-roadmap` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | CG-11 - Roadmap Milestone | `85:7895` | `mobile-expo/CareerAssessment.tsx` | `career-milestones` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | CG-12 - Milestone Detail | `85:8108` | `mobile-expo/CareerAssessment.tsx` | `career-milestone-detail` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | CG-13 - Progress Tracking | `85:8323` | `mobile-expo/CareerAssessment.tsx` | `career-progress` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | CG-14 - Skill Assessment Intro | `85:8795` | `mobile-expo/CareerAssessment.tsx` | `assessment-intro` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised; original assets and native visual verification remain |
| Page 1 | CG-15 - Skill Assessment Question | `85:8633` | `mobile-expo/CareerAssessment.tsx` | `assessment-question` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised; original assets and native visual verification remain |
| Page 1 | CG-16 - Skill Assessment Result | `85:8964` | `mobile-expo/CareerAssessment.tsx` | `assessment-result` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised; original assets and native visual verification remain |
| Page 1 | CG-17 - Interview Practice Intro | `85:9137` | `mobile-expo/CareerInterview.tsx` | `career-interview` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | CG-18 - Interview Question | `85:9349` | `mobile-expo/CareerInterview.tsx` | `interview-question` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised; original assets and native visual verification remain |
| Page 1 | CG-19 - Interview Feedback | `85:9502` | `mobile-expo/CareerInterview.tsx` | `interview-feedback` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | CG-20 - AI Limitations & Privacy | `85:9727` | `mobile-expo/CareerInterview.tsx` | `career-privacy` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised; original assets and native visual verification remain |
| Page 1 | EM-01 - Employer Sign Up | `50:136` | `mobile-expo/Employer.tsx` | `employer-signup` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-02 - Employer Login | `50:2` | `mobile-expo/Employer.tsx` | `employer-login` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | EM-03 - Company Setup | `50:560` | `mobile-expo/Employer.tsx` | `employer-setup` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-04 - Company Profile | `50:318` | `mobile-expo/Employer.tsx` | `employer-company` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-05 - Company Verification Status | `50:790` | `mobile-expo/Employer.tsx` | `employer-verification` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-06 - Employer Dashboard | `50:1625` | `mobile-expo/Employer.tsx` | `employer-dashboard` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | EM-07 - Job Listings | `50:958` | `mobile-expo/EmployerJobs.tsx` | `employer-jobs` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | EM-08 - Create Job Step 1 | `50:1226` | `mobile-expo/EmployerJobs.tsx` | `employer-create-one` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | EM-09 - Create Job Step 2 | `50:1429` | `mobile-expo/EmployerJobs.tsx` | `employer-create-two` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | EM-10 - Job Preview | `50:1915` | `mobile-expo/EmployerJobs.tsx` | `employer-job-preview` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; assets and native visual verification remain |
| Page 1 | EM-11 - Submit Job | `50:2107` | `mobile-expo/EmployerJobs.tsx` | `employer-job-submit` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | EM-12 - Job Pending Approval | `51:2` | `mobile-expo/EmployerJobs.tsx` | `employer-job-pending` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-13 - Job Detail Employer | `51:434` | `mobile-expo/EmployerJobs.tsx` | `employer-job-detail` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-14 - Edit Job | `50:2222` | `mobile-expo/EmployerJobs.tsx` | `employer-job-edit` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-15 - Candidate List | `51:143` | `mobile-expo/EmployerCandidates.tsx` | `employer-candidates` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | EM-16 - Candidate Filters | `51:860` | `mobile-expo/EmployerCandidates.tsx` | `employer-candidate-filters` | PARTIALLY IMPLEMENTED | Chưa chụp | Kỹ năng, điểm mẫu và trường học lọc được danh sách trong phiên; chưa so sánh screenshot runtime |
| Page 1 | EM-17 - Candidate Detail | `51:617` | `mobile-expo/EmployerCandidates.tsx` | `employer-candidate-detail` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-18 - Shortlist | `51:1610` | `mobile-expo/EmployerCandidates.tsx` | `employer-shortlist` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | EM-19 - Interview Invite | `51:1093` | `mobile-expo/EmployerCandidates.tsx` | `employer-interview-invite` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | EM-20 - Interview Management | `51:1356` | `mobile-expo/EmployerCandidates.tsx` | `employer-interviews` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout and Figma assets revised; native visual verification and remaining fidelity pending |
| Page 1 | AD-01 – Đăng nhập Admin | `123:476` | `mobile-expo/Admin.tsx` | `admin-login` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-02 – Dashboard quản trị | `123:218` | `mobile-expo/Admin.tsx` | `admin-dashboard` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-03 – Doanh nghiệp chờ duyệt | `123:2` | `mobile-expo/Admin.tsx` | `admin-companies` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-04 – Chi tiết xét duyệt doanh nghiệp | `123:683` | `mobile-expo/Admin.tsx` | `admin-company-review` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-05 – Phê duyệt doanh nghiệp | `123:565` | `mobile-expo/Admin.tsx` | `admin-company-approve` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-06 – Từ chối doanh nghiệp | `123:1177` | `mobile-expo/Admin.tsx` | `admin-company-reject` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-07 – Tin tuyển dụng chờ duyệt | `123:937` | `mobile-expo/Admin.tsx` | `admin-jobs` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-08 – Chi tiết xét duyệt tin tuyển dụng | `123:1310` | `mobile-expo/Admin.tsx` | `admin-job-review` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-09 – Phê duyệt tin tuyển dụng | `123:1516` | `mobile-expo/Admin.tsx` | `admin-job-approve` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-10 – Từ chối tin tuyển dụng | `123:1652` | `mobile-expo/Admin.tsx` | `admin-job-reject` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-11 – Quản lý người dùng | `123:1777` | `mobile-expo/AdminMore.tsx` | `admin-users` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; demo-only behavior and native visual verification remain |
| Page 1 | AD-12 - Chi tiết người dùng | `123:3237` | `mobile-expo/AdminMore.tsx` | `admin-user-detail` | PARTIALLY IMPLEMENTED | Chưa chụp | Thông tin mẫu được chia thành các thẻ; thao tác quản trị vẫn chưa kết nối backend |
| Page 1 | AD-13 – Danh sách báo cáo | `123:2201` | `mobile-expo/AdminMore.tsx` | `admin-reports` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; demo-only behavior and native visual verification remain |
| Page 1 | AD-14 – Chi tiết báo cáo | `123:1996` | `mobile-expo/AdminMore.tsx` | `admin-report-detail` | PARTIALLY IMPLEMENTED | Chưa chụp | Ghi chú và lựa chọn xử lý lưu trong phiên demo; chưa so sánh screenshot runtime |
| Page 1 | AD-15 – Danh mục kỹ năng | `123:2441` | `mobile-expo/AdminMore.tsx` | `admin-skills` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; demo-only behavior and native visual verification remain |
| Page 1 | AD-16 – Trung tâm thông báo | `123:2864` | `mobile-expo/AdminMore.tsx` | `admin-notifications` | PARTIALLY IMPLEMENTED | Chưa chụp | Layout revised from Figma; demo-only behavior and native visual verification remain |
| Page 1 | AD-17 – Cài đặt hệ thống | `123:2631` | `mobile-expo/AdminMore.tsx` | `admin-settings` | PARTIALLY IMPLEMENTED | Chưa chụp | Các công tắc chỉ điều khiển trạng thái hiển thị trong phiên demo |
| Page 1 | AD-18 – Empty State Template | `123:3025` | `mobile-expo/AdminMore.tsx` | `admin-empty` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-19 – Error State Template | `123:3177` | `mobile-expo/AdminMore.tsx` | `admin-error` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
| Page 1 | AD-20- Success State Template | `130:3497` | `mobile-expo/AdminMore.tsx` | `admin-success` | Bản đầu | Chưa chụp | Chưa so sánh runtime |
