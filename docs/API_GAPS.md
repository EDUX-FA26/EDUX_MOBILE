# EDUX-MOBILE — API Gaps & Constraints Record

Các giới hạn hoặc khác biệt thực tế giữa yêu cầu lý tưởng trên Mobile và API `EDUX-BACKEND` hiện tại (tuyệt đối không tự tạo mock để giả lập):

1. **AI Chat Server-side Conversation History & Streaming**
   - `POST /api/ai-chat` hiện là request/response đơn (`{ message }`), chưa có endpoint lưu lịch sử hội thoại trên server hay SSE streaming.
   - Mobile hiển thị lịch sử phiên chat cục bộ trên thiết bị và ghi chú rõ là lịch sử phiên cục bộ, không giả lập sync server.

2. **Focus Room Multi-tenant Scoping (`focus.routes.js`)**
   - Router `/api/focus/*` hiện dùng `authenticate`, chưa gắn `requireSchoolContext` (khác với `/api/learning/*` và `/api/todos/*`).
   - Mobile gửi đúng spec hiện tại (`schoolScoped: false` cho `/focus/*`) và không tự claim Focus dữ liệu đã tách theo từng trường.

3. **Remote Push Notifications (FCM / APNs)**
   - Backend hiện chỉ hỗ trợ Socket.IO (`user:<userId>` và `user:<userId>:school:<schoolId>`) và endpoint `GET /notifications` / `GET /platform/notifications`. Chưa có API đăng ký Expo Push Token / FCM device token.
   - Mobile chỉ sử dụng realtime Socket.IO khi app foreground + Badge/Notification Center polling, không tuyên bố hỗ trợ remote push notification nền.

4. **Google Login trên Mobile vs Google Identity Services Web**
   - `POST /api/auth/google` yêu cầu `credential` là Google ID Token hợp lệ được verify bằng Google Auth Library trên Backend.
   - Trên Mobile sử dụng `expo-auth-session` (chỉ hoạt động khi cấu hình OAuth Client ID iOS/Android/Web hợp lệ trong `.env` và `app.json` scheme); khi chưa cấu hình Client ID tương thích sẽ hiển thị trạng thái hướng dẫn rõ ràng thay vì giả lập đăng nhập.

5. **Luồng phân công Manager và triển khai cơ sở**
   - Đã có phân công, lịch sử và yêu cầu hỗ trợ theo cơ sở. Xem phần giới hạn ở cuối tài liệu.

6. **PayOS Return URL trên Mobile**
   - Checkout URL mở qua `expo-web-browser`. Backend trả về return/cancel URL của Web (`CLIENT_URL`), do đó sau khi người dùng đóng browser quay về app (hoặc AppState chuyển `active`), Mobile luôn gọi API kiểm tra trạng thái thực tế từ Backend (`GET /public/registrations/:id` hoặc `GET /schools/billing/status/:orderCode`) trước khi xác nhận thanh toán.

7. **Assigned Student Quota Limit (`is_limit_reached`) trên Mobile**
   - Toàn bộ validation hạn mức (`STUDENT_LIMIT_EXCEEDED`) được Backend kiểm soát trong `admin.service.js` / `admin.school-users.repository.js`; Mobile không tự chia nhỏ file Excel hay bỏ qua lỗi để lách hạn mức.

8. **Tự động xếp lớp**
   - `POST /api/admin/classes/auto-assign` có route và controller trả `501`. Mobile dùng `POST /api/admin/classes/import` cho XLSX đã xếp lớp và `POST /api/admin/users/import-list` cho XLSX hoặc CSV UTF-8.

9. **Ghi nhận hoàn tiền**
   - `POST /api/platform/refunds/:id/execute` cập nhật báo cáo và trạng thái giao dịch với mã tham chiếu thanh toán. Màn hình Superadmin dùng thao tác này để ghi nhận khoản đã chuyển.

## Giới hạn đã đối chiếu ở lần tích hợp này

- Đăng ký trường công khai và checkout legacy trả HTTP 410 (`PRIVATE_CAMPUS_ONLY`). Tra cứu đăng ký cũ vẫn cần mã theo dõi; xác minh cơ sở và tiếp nhận School Admin là hai luồng có token riêng.
- Backend có phân công và lịch sử Manager theo cơ sở, đề xuất gói, sửa liên hệ và yêu cầu hỗ trợ. Một số nghiệp vụ hợp đồng nâng cao như phụ lục và nghiệm thu chưa có API tương ứng được kiểm chứng.
- Backend có route khởi tạo vận hành cho Manager. Mobile không đặt bước này thành điều kiện bắt buộc trước khi quản trị viên cơ sở đã nhận lời mời vào thiết lập và mua gói. Xem điều kiện riêng khi xử lý cơ sở cũ.
- Backend có thể trả danh sách gói rỗng khi cơ sở mới chưa có quy mô và chưa có gói được Manager đề xuất. Gói thiếu phiên bản điều khoản đang công bố, thiếu giá theo chu kỳ hoặc thấp hơn giới hạn bắt buộc không đủ điều kiện thanh toán.
- Link xác minh và lời mời trong email dùng URL Backend cấu hình, có thể mở Web. Mobile hỗ trợ dán link/token trong màn tương ứng. App Links và Universal Links cho tên miền thật cần cấu hình và thử riêng.
- Kiểm kê route hoàn tất theo cây router. Đối chiếu schema, response và kiểm thử từng endpoint trong danh sách còn ở mức ghi trong [ma trận](API_INTEGRATION_MATRIX.md).
