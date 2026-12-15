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

## Kiểm thử hồi quy của lần tích hợp này

Tệp tự động `src/config/api.test.ts` kiểm thử lớp HTTP Mobile với Axios adapter hoặc spy. Các test này không gửi request ghi dữ liệu lên Backend.

- Tenant header chỉ có trên request theo trường; request thiếu cơ sở bị chặn.
- Refresh được đồng bộ trong phiên; đọc có thể retry và import không tự phát lại.
- Phản hồi thành công cũ bị hủy khi đổi trường A → B → A hoặc đổi phiên.
- Checkout gửi đầy đủ giá, hạn mức, phiên bản điều khoản và trạng thái đồng ý.
- Xem trước xác minh cơ sở không gửi Bearer/school header; phân công gửi đúng campus.
- Xuất bảng điểm yêu cầu dữ liệu binary XLSX từ API thực; role navigation không dùng chung portal.

Kịch bản cần thực hiện trên thiết bị và Backend dev có dữ liệu riêng

1. Mở link xác minh và lời mời mới; xác nhận đủ hai ô, dùng đúng tài khoản hoặc tạo mật khẩu theo lời mời.
2. Đổi giữa hai cơ sở và thực hiện truy vấn học vụ; thử lại với cơ sở bị khóa hoặc tài khoản hết quyền.
3. Kiểm tra tạo checkout trong sandbox được phép, quay lại khi đang chờ rồi đợi Backend xác nhận. Kiểm tra hủy, hết hạn, điều khoản đổi và gói không đủ hạn mức.
4. Thử import người dùng theo cơ sở, hết quota, năm bước khai báo AI, nộp bản nháp/nộp lại và tải bảng điểm ở lớp của giảng viên.
5. Gửi hỗ trợ giữa School Admin và Manager được phân công; thử ở phiên Manager khác và kiểm tra thông báo khi app ở tiền cảnh.
6. Xác minh luồng hoàn tiền với dữ liệu fixture dev; thao tác ghi nhận đòi tham chiếu khoản đã chuyển. Không bấm trên giao dịch thật trong QA.

## Kết quả trên workspace

- TypeScript kiểm tra qua với `npm run typecheck`.
- ESLint ghi nhận 0 lỗi và 23 cảnh báo.
- Jest qua 14/14 test ở lớp Mobile.
- Expo Doctor qua 20/20 kiểm tra với các gói SDK 58 có trong workspace.
- Metro đã nối bundle JavaScript cho Android và iOS với `--no-bytecode`. Lần xuất có Hermes bytecode bị Windows từ chối quyền chạy trình biên dịch.
- Chưa xác minh thiết bị Android/iOS hoặc luồng đầu cuối với API dev có account đúng các vai trò. Thanh toán và hoàn tiền thật không được thực hiện trong đợt kiểm tra.
