# EDUX-MOBILE — Test Cases Matrix

`npm run typecheck` đạt, Jest đạt 6 kiểm thử và lint báo 0 lỗi. Kiểm tra trực tiếp với backend cấu hình trong `.env` nhận HTTP 200 từ `GET /health` và `GET /api/public/plans` với 3 gói. Các ca xác thực trên thiết bị, import và PayOS vẫn ở danh sách kiểm thử thủ công bên dưới.

## 1. Automated Unit & Contract Tests (Jest)
| ID | Category | Test Case | Expected Result |
|---|---|---|---|
| `TC-01` | Auth | Lưu và xóa phiên trên thiết bị, đổi mật khẩu lần đầu | Kiểm thử thiết bị |
| `TC-02` | School context | School API tự gắn `X-School-Id`, platform API bỏ qua, thiếu trường thì chặn request | Jest |
| `TC-03` | Tenant isolation | Request GET hết hạn có thể thử lại trong cùng trường. Request chờ sau khi đổi trường bị từ chối | Jest |
| `TC-04` | Role guard | Ba vai trò quản trị có đường dẫn riêng. Manager và Student bị chặn khi kiểm tra quyền truy cập sai vai trò | Jest |
| `TC-05` | Import | Khi import nhận 401, client làm mới phiên và giữ nguyên kết quả lỗi của thao tác đầu | Jest |
| `TC-06` | Student quota | Gói đầy chặn thêm hoặc import sinh viên, giao diện hiển thị kết quả backend | Kiểm thử với backend |
| `TC-07` | Focus | Đếm thời gian từ trạng thái đồng bộ và giữ đúng thời gian khi tạm dừng | Kiểm thử thiết bị |
| `TC-08` | i18n | Đổi VI/EN và theme ở từng vai trò, kiểm tra văn bản trên màn hình nhỏ | Kiểm thử thiết bị |

## 2. E2E / Manual Device Verification Checklist
- **Auth**: Login đúng, sai mật khẩu, tài khoản bị khóa, hết hạn phiên (`401`), First Login Change Password, Logout.
- **Multi-tenant**: User thuộc 1 trường tự chọn trường; User thuộc >=2 trường hiện Selector; role khác nhau ở 2 trường chuyển ngữ cảnh đúng UI.
- **Core AI Flow (Cross-platform Web ↔ Mobile)**:
  1. Lecturer tạo bài tập trên Mobile/Web -> Student thấy trên Mobile.
  2. Student upload draft file + khai báo 5 bước AI (hoặc chọn không dùng AI + ghi chú) -> chạy Sanity Check -> Nộp bài chính thức (`submit-final`).
  3. Lecturer xem bài nộp + khai báo AI trên Mobile -> chạy `POST /submissions/:id/ai-rubric` -> chỉnh 5 tiêu chí Rubric + Feedback + Review Topics -> Publish grade (`POST /grades`).
  4. Student tải lại màn hình bài tập thấy điểm, feedback & Review Topics -> mở Personalized Study Planner -> tạo lộ trình 7 ngày -> làm bài ngày 1 -> xem AI Feedback.
- **Flashcards**: Lecturer tạo Deck/Card/Class Access/Publish -> Student lật thẻ SRS & làm Flashcard Test (`>=50%` tăng streak).
- **School Admin**: Import danh sách SV (bao gồm case vượt `student_limit` gặp `STUDENT_LIMIT_EXCEEDED`), tạo/sửa lớp, học kỳ, môn học, nâng cấp gói PayOS.
- **Platform Manager & Superadmin**: Khóa/mở/mời trường, nhắc gia hạn, quản lý Manager/Plan, Approve/Reject/Execute Refund có confirmation chống double-click.
