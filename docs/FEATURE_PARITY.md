# EDUX-MOBILE — Feature Parity Matrix

Đối chiếu chức năng giữa `EDUX-FRONTEND` (Web), `EDUX-BACKEND` (API) và `EDUX-MOBILE` (React Native / Expo).

Các bảng bên dưới mô tả mục tiêu đối chiếu với Web. Đường dẫn đang dùng và mức triển khai hiện tại được ghi trong [Screen Inventory](SCREEN_INVENTORY.md) và [Development Checklist](DEVELOPMENT_CHECKLIST.md).

> Ký hiệu trạng thái:
> - `Planned / Implementing` — Sẽ triển khai đầy đủ theo API thật
> - `Read-only / Partial` — Triển khai đúng phạm vi Backend hiện có
> - `API Gap` — Chưa có API Backend tương ứng (xem `API_GAPS.md`)

## 1. Public & Authentication
| Feature | Web Route | Mobile Route (`src/app/`) | Backend Endpoints | Status |
|---|---|---|---|---|
| Splash & Bootstrap | `/` | `/index` | Token + `/schools/mine` + `/platform/me` | Implementing |
| Login (Identifier/Password) | `/login` | `/(auth)/login` | `POST /api/auth/login` | Implementing |
| Google Login (OAuth ID Token) | `/login` | `/(auth)/login` | `POST /api/auth/google` | Implementing |
| Forgot & Reset Password | `/login` | `/(auth)/forgot-password` | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Implementing |
| First Login Change Password | `/first-login-change-password` | `/(auth)/first-login-change-password` | `POST /api/auth/first-login-change-password` | Implementing |
| School Selection & Context Verify | `/select-school` | `/(auth)/select-school` | `GET /api/schools/mine`, `GET /api/schools/context` | Implementing |
| Public School Registration | `/register-school` | `/(public)/register-school` | `GET /api/public/plans`, `POST /api/public/registrations` | Implementing |
| Public Payment & Email Verify | `/register-school/payment/:id`, `/verify-school-email` | `/(public)/registration-payment/[id]`, `/(public)/verify-email` | `GET /api/public/registrations/:id`, `POST .../checkout`, `POST /api/public/verify-school-email` | Implementing |
| School Admin Activation | `/school-admin-activation` | `/(public)/school-admin-activation` | `GET / POST /api/public/school-admin-activation` | Implementing |

## 2. Student Core & Learning Ecosystem
| Feature | Web Page | Mobile Screen | Backend Endpoints | Status |
|---|---|---|---|---|
| Student Dashboard | `DashboardPage.jsx` | `/(student)/index` | `GET /api/dashboards`, `GET /api/dashboards/notifications` | Implementing |
| Enrolled Classes & Slots | `StudentClassesPage.jsx`, `StudentClassDetailPage.jsx` | `/(student)/classes/index`, `/(student)/classes/[classId]` | `GET /api/classes`, `GET /api/classes/:id`, `GET /api/classes/:id/slots`, `GET /api/classes/:id/members` | Implementing |
| Class & Slot Materials | `ClassMaterialsPage.jsx` | `/(shared)/materials/[classId]` | `GET /api/classes/:classId/materials`, `GET /api/materials/classes/:id/download` | Implementing |
| Assignment Detail & Submission (Draft/Final/Files/Resubmit) | `StudentAssignmentDetailPage.jsx` | `/(student)/assignments/[assignmentId]` | `GET /api/assignments/:id`, `POST /api/submissions/:id/draft`, `POST .../draft-file`, `DELETE .../draft-file`, `POST .../submit-final` | Implementing |
| 5-Stage Computational Thinking AI Audit Declaration & Supplement | `StudentAssignmentFlow.tsx` | `/(student)/assignments/[assignmentId]` (AI Declaration tab/modal) | `PATCH /api/submissions/:id/draft-declarations`, `PATCH .../supplement-declarations` | Implementing |
| Pre-Submission AI Sanity Check | `StudentAssignmentFlow.tsx` | `/(student)/assignments/[assignmentId]` | `POST /api/submissions/:id/sanity-check` | Implementing |
| AI Tutor Chat Assistant | `AiChatWidget` | `/(student)/ai-chat` | `POST /api/ai-chat` | Implementing |
| Flashcards Browse, SRS Study & Completion | `FlashcardsPage.jsx`, `FlashcardStudyPage.jsx` | `/(student)/flashcards/index`, `[deckId]`, `study/[deckId]` | `GET /api/flashcards/decks`, `GET .../study`, `POST /cards/:id/reviews`, `POST .../complete` | Implementing |
| Flashcard Timed/MC Test & Result | `FlashcardTestPage.jsx`, `FlashcardTestResultPage.jsx` | `/(student)/flashcards/test/[deckId]` | `POST .../tests`, `GET /tests/:id`, `POST .../submit`, `GET .../result` | Implementing |
| 7-Day Personalized Study Planner, Daily Quiz & AI Insights/Feedback | `PersonalizedLearningPage.jsx`, `StudyPlannerPage.jsx`, `StudyDayPage.jsx`, `StudyResultPage.jsx` | `/(student)/learning/study-planner`, `study-day/[planDayId]` | `GET /api/learning/profile`, `topics/performance`, `review-topics`, `study-plan*`, `POST .../generate`, `days/:id/*` | Implementing |
| Learning Streak & Activity Heatmap | `StreakDetailPage.jsx`, `StreakDetailBySubjectPage.jsx` | `/(student)/learning/streak` | `GET /api/learning/streak*`, `POST .../recover`, `GET .../heatmap`, `GET .../activity` | Implementing |
| Focus Room (Timestamp-based Pomodoro & Preferences) | `FocusRoomPage.jsx` | `/(student)/learning/focus` | `/api/focus/sessions*`, `/api/focus/stats/*`, `/api/focus/preferences` | Implementing |
| Smart Todo & Study Plan Suggestions | `SmartTodoPage.jsx` | `/(student)/learning/todos` | `/api/todos*`, `GET /api/todos/study-plan-suggestions`, `POST /api/todos/from-study-plan` | Implementing |
| Student Projects & Kanban Tasks | `StudentProjectsPage.jsx` | `/(shared)/projects/index`, `[projectId]` | `/api/projects/my`, `invitations/*`, `/:projectId/tasks*` | Implementing |

## 3. Lecturer Core
| Feature | Web Page | Mobile Screen | Backend Endpoints | Status |
|---|---|---|---|---|
| Lecturer Dashboard | `lecturer/DashboardPage.jsx` | `/(lecturer)/index` | `GET /api/dashboards`, `GET /api/dashboards/notifications` | Implementing |
| Lecturer Classes & Detail | `LecturerClassesPage.jsx`, `LecturerClassDetailPage.jsx` | `/(lecturer)/classes/index`, `[classId]` | `GET /api/classes`, `/:id`, `/:id/members`, `/:id/slots` | Implementing |
| Class & Slot Materials Upload/Manage | `LecturerClassDetailPage.jsx` | `/(shared)/materials/[classId]` | `POST /api/classes/:id/materials`, `DELETE /api/materials/classes/:id` | Implementing |
| Assignment Management CRUD & Publish | `LecturerAssignmentDetailPage.jsx` | `/(lecturer)/assignments/manage`, `[assignmentId]` | `GET/POST/PATCH/DELETE /api/assignments`, `PATCH .../publish-status` | Implementing |
| Submissions List & Review / Request Resubmit | `SubmissionReviewPage.jsx` | `/(lecturer)/grading/index` | `GET /api/submissions/assignments/:id`, `PATCH /api/submissions/:id/review` | Implementing |
| AI Rubric Audit + Computational Thinking Grading + Review Topics | `LecturerGradingPage.tsx` | `/(lecturer)/grading/[submissionId]` | `GET /api/submissions/:id`, `POST /api/submissions/:id/ai-rubric`, `POST/PATCH /api/grades`, `GET/PATCH .../review-topics`, `GET /api/gradebooks/:classId` | Implementing |
| AI Class Advisor | `LecturerClassDetailPage.jsx` | `/(lecturer)/ai-insights/advisor` | `GET /api/classes/:id/ai-advisor`, `POST .../refresh` | Implementing |
| Class Health Snapshot & Bulk Notify | `LecturerClassDetailPage.jsx` | `/(lecturer)/ai-insights/health` | `GET /api/classes/:id/health/snapshot`, `POST .../notify` | Implementing |
| Lecturer Flashcards & Deck Access | `LecturerFlashcardsPage.jsx` | `/(lecturer)/flashcards/manage` | `POST/PUT/DELETE /api/flashcards/decks*`, `cards*`, `class-access` | Implementing |
| Lecturer Topic Proposals & View | `LecturerClassDetailPage.jsx` | `/(lecturer)/ai-insights/topics` | `GET /api/topics`, `POST /api/topics/proposals` | Implementing |

## 4. School Admin
| Feature | Web Page | Mobile Screen | Backend Endpoints | Status |
|---|---|---|---|---|
| School Admin Dashboard & Quota/Reports | `AdminDashboardPage.jsx` | `/(school-admin)/index` | `GET /api/dashboards`, `/reports/system`, `/reports/ai-usage`, `/schools/settings` | Implementing |
| User Management + Student Quota + Excel Import | `UserManagementPage.jsx` | `/(school-admin)/users` | `GET/POST /api/admin/users`, `PATCH /:id`, `suspend`, `activate`, `POST .../import-list` | Implementing |
| Department Management | `SubjectManagementPage.jsx` / Departments | `/(school-admin)/academic/departments` | `GET/POST/PATCH/DELETE /api/admin/departments` | Implementing |
| Semester Management & Lifecycle | `SemesterManagementPage.jsx` | `/(school-admin)/academic/semesters` | `/api/semesters*` | Implementing |
| Subject & Topic Catalog Management | `SubjectManagementPage.jsx` | `/(school-admin)/academic/subjects`, `topics` | `/api/subjects*`, `/api/topics*` | Implementing |
| Class Management + Students + Slots + Import | `ClassManagementPage.jsx` | `/(school-admin)/academic/classes` | `/api/admin/classes*` | Implementing |
| School Reports & Export | `AdminReportsPage.jsx` | `/(school-admin)/reports` | `/api/reports/*` | Implementing |
| School Profile, Initial Setup & Billing (PayOS) | `SchoolProfilePage.jsx`, `SchoolSetupPage.jsx` | `/(school-admin)/school/index`, `setup`, `billing` | `GET/PATCH /api/schools/settings`, `PUT /api/schools/setup`, `/schools/billing/*` | Implementing |
| School Broadcast Notifications | `AdminNotificationsPage.jsx` | `/(school-admin)/school/notifications` | `GET /api/admin/notifications`, `POST /api/admin/notifications/broadcast` | Implementing |

## 5. Platform Manager & Superadmin
| Feature | Web Page | Mobile Screen | Backend Endpoints | Status |
|---|---|---|---|---|
| Manager Dashboard | `ManagerDashboardPage.jsx` | `/(manager)/index` | `GET /api/platform/schools`, `/subscriptions`, `/transactions`, `/notifications` | Implementing |
| School Lifecycle & Invitations | `ManagerSchoolsPage.jsx` | `/(manager)/schools` | `/api/platform/schools`, `invitations`, `lock`, `unlock`, `suspend`, `restore`, `delete` | Implementing |
| Subscriptions & Renewal Reminder | `ManagerSubscriptionsPage.jsx` | `/(manager)/subscriptions` | `GET /api/platform/plans`, `/subscriptions`, `POST .../remind` | Implementing |
| Payments & Refunds Overview | `ManagerPaymentsPage.jsx` | `/(manager)/payments` | `GET /api/platform/transactions`, `GET /api/platform/refunds` | Implementing |
| Platform Notifications & Inbox | `ManagerInboxPage.jsx`, `ManagerNotificationsPage.jsx` | `/(manager)/more/notifications` | `/api/platform/notifications*`, `POST .../broadcast` | Implementing |
| Superadmin Platform Dashboard & Revenue Analytics | `PlatformRevenuePage.jsx` | `/(superadmin)/index` | `GET /api/platform/me`, `/revenue`, `/transactions`, `/schools`, `/managers`, `/plans` | Implementing |
| Manager Account Management | `ManagersPage.jsx` | `/(superadmin)/managers` | `GET/POST /api/platform/managers`, `PATCH /:userId`, `status`, `DELETE` | Implementing |
| Subscription Plans Management | `SubscriptionPlansPage.jsx` | `/(superadmin)/plans` | `GET/POST/PATCH/DELETE /api/platform/plans` | Implementing |
| Refund Approval & Execution | `PlatformRefundsPage.jsx` | `/(superadmin)/more/refunds` | `POST /api/platform/refunds/:id/{approve,reject,execute}` | Implementing |
| Platform Audit Logs & Schools Oversight | `PlatformLogsPage.jsx`, `SuperadminNotificationsPage.jsx` | `/(superadmin)/more/audit-logs`, `notifications`, `schools` | `GET /api/platform/audit-logs`, `POST /api/platform/notifications/broadcast` | Implementing |

## 6. Shared Cross-Role Features
| Feature | Web Page | Mobile Screen | Backend Endpoints | Status |
|---|---|---|---|---|
| Global Search | `SearchPage.jsx` | `/(shared)/search` | `GET /api/search` | Implementing |
| Notification Center | `NotificationCenterPage.jsx` | `/(shared)/notifications` | `GET /api/notifications*`, `PUT .../read*` | Implementing |
| Academic Forum Feed, Like, Comment & Create | `ForumPage.jsx`, `ForumPostPage.jsx`, `ForumCreatePage.jsx` | `/(shared)/forum/index`, `[postId]`, `create` | `/api/forum/*` | Implementing |
| Profile & Password Settings | Profile / Account Modal | `/(shared)/profile` | `GET/PATCH /api/users/me`, `PATCH /api/users/me/password`, `PATCH /api/auth/change-password` | Implementing |

## Luồng bổ sung trên Mobile

| Vai trò | Luồng có màn hình hoặc hành vi mới | Phạm vi đã xác minh |
| --- | --- | --- |
| Student | Bài nộp cá nhân phân trang, vào chi tiết bài tập theo mã bài. | Method, quyền và response đọc từ Backend; cần test trên tài khoản Student. |
| Lecturer | Bảng điểm theo hợp đồng camelCase và điểm từng bài; tải tệp XLSX do Backend dựng. | Unit test request/bytes; còn cần thử chia sẻ tệp trên thiết bị. |
| School Admin | Hoàn tất hồ sơ rồi chọn gói, đọc điều khoản, thanh toán và theo dõi PayOS; tạo và xem yêu cầu hỗ trợ. | Kiểm tra hợp đồng request; chưa tạo thanh toán thật. |
| Manager | Danh sách cơ sở theo quyền server, liên hệ, đề xuất gói, yêu cầu hỗ trợ và gửi thông báo đúng cơ sở được phân công. | Đối chiếu quyền và đường dẫn; cần test hai Manager có phân công khác nhau. |
| Superadmin | Xác minh cơ sở, phân công và xem lịch sử, sửa hồ sơ, quản lý phiên bản điều khoản, theo dõi trạng thái. | Test request phân công ở lớp client; chưa thực hiện mutation trên Backend thật. |
| Công khai | Xác minh cơ sở, nhận lời mời, tiếp tục đăng nhập hoặc đặt mật khẩu. | Test endpoint xem trước ở lớp client; cần thử email và token thật trong môi trường dev. |
