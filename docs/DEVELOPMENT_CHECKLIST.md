# EDUX-MOBILE — Development Checklist

Tiến độ thực hiện 12 giai đoạn xây dựng `EDUX-MOBILE`. Mục chưa đánh dấu có thể đã có màn hình chính và vẫn còn phần chưa triển khai hoặc chưa kiểm thử thiết bị.

## Luồng đã nối vào ứng dụng

- Student có danh sách Flashcard, ôn tập SRS, bài kiểm tra, lộ trình 7 ngày, bài luyện tập và phản hồi AI, chuỗi học tập, Focus Room cơ bản và Todo.
- Thông báo dùng API phù hợp với vai trò. Socket.IO nhận sự kiện `new_notification` để tải lại hộp thư. Tìm kiếm, hồ sơ, tài liệu và diễn đàn dùng các service hiện có. Student tạo dự án và công việc, Lecturer và School Admin xem dự án theo lớp.
- School Admin có tổng quan theo trường và lịch học kỳ hiện tại, quản lý người dùng, import tài khoản Excel/CSV, import khung đào tạo XLSX, tạo danh mục và lớp, danh sách lớp, báo cáo CSV, hồ sơ trường, thanh toán gói và gửi thông báo.
- Manager có tổng quan, danh sách trường, tạo trường và mời School Admin, danh sách hợp đồng, nhắc gia hạn, giao dịch, hoàn tiền ở chế độ xem, hộp thư và gửi thông báo theo quyền nền tảng.
- Superadmin có tổng quan doanh thu, danh sách Manager, tạo/bật/tắt Manager, tạo/sửa gói, giao dịch, duyệt/từ chối và ghi nhận khoản hoàn tiền đã chuyển, nhật ký và gửi thông báo.
- Form công khai có chọn gói, đăng ký trường, theo dõi email xác minh qua trình duyệt, mở PayOS và kích hoạt School Admin.

## Phần còn lại

- Hoàn thiện thao tác quản trị chi tiết trên thiết bị, gồm chỉnh lịch slot, danh mục nâng cao, bộ lọc/báo cáo nâng cao và giao diện xuất giao dịch nền tảng.
- Bổ sung Kanban kéo thả và cộng tác dự án, thống kê/lịch sử Focus, các phần đối chiếu màn hình Student/Lecturer với Web và bản dịch còn thiếu.
- Kiểm thử trực tiếp đăng nhập năm vai trò, đổi trường, import tệp, Google OAuth, luồng AI và PayOS với backend hoạt động cùng tài khoản thử nghiệm.

- [x] **00. Discovery & Docs Baseline** — Đối chiếu Backend (`src/app.js`, routes, validations) và Frontend services; khởi tạo 6 tài liệu kiến trúc trong `docs/`
- [ ] **01. Foundation & Design System** — Config `env.ts`, Axios API client (`Authorization` + `X-School-Id`), SecureStore token storage, Zustand Auth/School stores, React Query, Theme tokens (Warm Amber/Slate light+dark), Localization `vi`/`en`, UI kit
- [ ] **02. Authentication** — Login, Google OAuth, Forgot/Reset Password, First-login Change Password, Token refresh/401 session reset
- [x] **03. Multi-tenant & Role Guard** — `GET /schools/mine`, `GET /schools/context`, `GET /platform/me`, strict tenant cache clearing on switch/logout, Expo Router guards cho 5 roles
- [ ] **04. Student Core (AI Flow)** — Dashboard, Classes, Assignment Detail, Draft upload/auto-save, 5-stage AI Audit Declaration & Supplement, Sanity Check, Submit Final, Grade & Feedback
- [ ] **05. Student Learning** — AI Chat Assistant, Flashcards SRS Study & Timed Test, 7-Day Personalized Study Planner + Daily Quiz + AI Insights/Feedback, Learning Streak & Heatmap
- [ ] **06. Lecturer Core** — Dashboard, Class Detail/Roster/Gradebook, Assignment CRUD & Publish, Submissions Review, AI Rubric Audit + 5-Criterion Computational Thinking Grading + Review Topics, AI Class Advisor, Class Health, Flashcards Management
- [ ] **07. Learning Tools & Shared** — Focus Room (timestamp sync), Smart Todo CRUD + Study Plan Suggestions, Projects & Kanban Board, Academic Forum, Global Search, Notifications Center, File Materials
- [ ] **08. School Admin** — Dashboard + Charts, Users + Student Quota + Excel Import, Departments, Semesters, Subjects & Topics, Classes + Slots + Import, School Reports & Export, Profile/Setup/PayOS Billing, Broadcast Notifications
- [ ] **09. Manager** — Operational Dashboard, Schools Lifecycle & Invitations, Subscriptions & Renewal Reminder, Payments & Refunds Overview, Platform Notifications & Broadcast
- [ ] **10. Superadmin** — Revenue & Cashflow Analytics Dashboard, Managers CRUD, Subscription Plans CRUD, Transactions, Refunds (Approve/Reject/Execute), Platform Audit Logs, Platform Broadcast
- [ ] **11. Public Registration & Integration** — Select Plan, School Info, Email Verification, PayOS Checkout & Status Polling, School Admin Activation, Socket.IO (`learning:streak-updated` / notifications), Deep Linking
- [ ] **12. Final Quality Assurance** — `npx tsc --noEmit`, `npx expo lint`, Jest unit & API contract tests (`npm test`), Parity & Gap verification
