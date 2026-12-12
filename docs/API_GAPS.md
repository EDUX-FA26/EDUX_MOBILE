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

5. **Assigned Schools & Extended Contract/Quote/Acceptance SaaS Workflows**
   - Mặc dù DB migration có cột `assigned_manager_id`, các route public `/api/platform/*` hiện chưa có workflow đầy đủ cho hợp đồng riêng, báo giá, Service Request, phụ lục hợp đồng, nghiệm thu, hay phân công Manager theo trường.
   - Theo Section 21 của `mobile.md`, Mobile không tự tạo tính năng giả lưu các thực thể này.

6. **PayOS Return URL trên Mobile**
   - Checkout URL mở qua `expo-web-browser`. Backend trả về return/cancel URL của Web (`CLIENT_URL`), do đó sau khi người dùng đóng browser quay về app (hoặc AppState chuyển `active`), Mobile luôn gọi API kiểm tra trạng thái thực tế từ Backend (`GET /public/registrations/:id` hoặc `GET /schools/billing/status/:orderCode`) trước khi xác nhận thanh toán.

7. **Assigned Student Quota Limit (`is_limit_reached`) trên Mobile**
   - Toàn bộ validation hạn mức (`STUDENT_LIMIT_EXCEEDED`) được Backend kiểm soát trong `admin.service.js` / `admin.school-users.repository.js`; Mobile không tự chia nhỏ file Excel hay bỏ qua lỗi để lách hạn mức.

8. **Tự động xếp lớp**
   - `POST /api/admin/classes/auto-assign` có route và controller trả `501`. Mobile dùng `POST /api/admin/classes/import` cho XLSX đã xếp lớp và `POST /api/admin/users/import-list` cho XLSX hoặc CSV UTF-8.

9. **Ghi nhận hoàn tiền**
   - `POST /api/platform/refunds/:id/execute` cập nhật báo cáo và trạng thái giao dịch với mã tham chiếu thanh toán. Màn hình Superadmin dùng thao tác này để ghi nhận khoản đã chuyển.
