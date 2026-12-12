# Màn hình EDUX Mobile

Thư mục route của Expo Router là `src/app`. Các route trong nhóm ngoặc dùng layout và guard của vai trò tương ứng.

| Phạm vi | Route | Tính năng đang có |
| --- | --- | --- |
| Công khai | `/login`, `/forgot-password`, `/first-login-change-password`, `/select-school` | Đăng nhập, đặt lại mật khẩu, đổi mật khẩu lần đầu, xác thực trường |
| Công khai | `/register-school`, `/school-admin-activation` | Chọn gói, theo dõi xác minh email, mở checkout PayOS, kiểm tra trạng thái, đặt mật khẩu kích hoạt |
| Student | `/(student)/(tabs)`, `/(student)/classes/[classId]`, `/(student)/assignments/[assignmentId]` | Tổng quan, lớp, bài tập, AI Chat và hồ sơ |
| Student | `/flashcards`, `/flashcards/[deckId]`, `/flashcards/test/[testId]` | Danh sách bộ thẻ, ôn SRS và bài kiểm tra |
| Student | `/learning/study-planner`, `/learning/day/[dayId]`, `/learning/streak`, `/learning/focus`, `/learning/todos` | Lộ trình 7 ngày, bài luyện tập, chuỗi học, Focus và Todo |
| Lecturer | `/(lecturer)/(tabs)`, `/(lecturer)/classes/[classId]`, `/assignments/manage`, `/grading/[submissionId]`, `/flashcards/manage` | Tổng quan, lớp, AI Insights, bài tập, chấm điểm và bộ thẻ |
| School Admin | `/school-admin` | Thống kê trường và học kỳ hiện tại |
| School Admin | `/school-admin/users`, `/school-admin/classes`, `/school-admin/departments`, `/school-admin/semesters`, `/school-admin/subjects` | Người dùng, nhập tệp, lớp và danh mục đào tạo |
| School Admin | `/school-admin/reports`, `/school-admin/settings`, `/school-admin/billing`, `/school-admin/broadcast`, `/school-admin/profile` | Báo cáo CSV, hồ sơ trường, gói dịch vụ, gửi thông báo và tài khoản |
| Manager | `/manager`, `/manager/schools`, `/manager/subscriptions`, `/manager/transactions`, `/manager/refunds`, `/manager/profile` | Vận hành trường, hợp đồng, giao dịch, hoàn tiền và tài khoản |
| Superadmin | `/superadmin`, `/superadmin/schools`, `/superadmin/managers`, `/superadmin/plans`, `/superadmin/subscriptions`, `/superadmin/transactions`, `/superadmin/refunds`, `/superadmin/audit`, `/superadmin/broadcast`, `/superadmin/profile` | Doanh thu, trường, tài khoản Manager, gói, giao dịch, hoàn tiền, nhật ký, gửi thông báo và tài khoản |
| Dùng chung | `/notifications`, `/profile-edit` | Hộp thông báo theo vai trò và cập nhật tài khoản |
| Thành viên trường | `/search`, `/forum`, `/forum/[postId]`, `/projects`, `/projects/[projectId]`, `/materials/[classId]` | Tìm kiếm, thảo luận, dự án và tài liệu |

Xem [Development Checklist](DEVELOPMENT_CHECKLIST.md) để kiểm tra thao tác còn thiếu và phần cần thử trên thiết bị.
