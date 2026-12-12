Châu đã tạo và chạy được project `EDUX-MOBILE` rồi thì bây giờ có thể bắt đầu phát triển Frontend thực tế.

Tôi vừa đối chiếu lại các API service của EDUTRACK trên GitHub, đặc biệt là những API liên quan đến AI Audit Log, AI Rubric, Sanity Check, AI Class Advisor, Flashcard, Study Planner, quản lý trường và thanh toán.

Lần này tôi sẽ mô tả chi tiết hơn ở cấp độ lập trình, bao gồm **cấu trúc source code, từng màn hình, luồng xử lý, API cần gọi, dữ liệu đầu vào, phân quyền và tiêu chí nghiệm thu** để Antigravity không tự suy diễn sai nghiệp vụ.

**Yêu cầu quan trọng nhất: chỉ được code trong&#x20;**`EDUX-MOBILE`**. Backend và Frontend Web hiện tại chỉ được đọc để tham chiếu.**

# **PROMPT PHÁT TRIỂN TOÀN BỘ EDUTRACK MOBILE APP**

Bạn sao chép toàn bộ nội dung dưới đây và đưa cho Antigravity. Nhớ mở thư mục cha `D:\EDU-TRACK` để AI có thể đọc cả ba project.

# EDUTRACK MOBILE — FULL FRONTEND DEVELOPMENT SPECIFICATION

## 1. Vai trò và nhiệm vụ

Bạn là Senior React Native Developer, Mobile UI/UX Designer và Software Architect.

Nhiệm vụ của bạn là phân tích toàn bộ dự án EDUTRACK hiện tại và phát triển ứng dụng Mobile App hoàn chỉnh cho Android và iOS, đảm bảo đầy đủ chức năng của cả 5 vai trò, sử dụng chính xác Backend API, Database, Authentication, Multi-tenant và logic nghiệp vụ hiện có.

Không chỉ xây dựng giao diện minh họa. Phải xây dựng ứng dụng có khả năng hoạt động thực tế, thực hiện các thao tác CRUD, gọi API, xử lý dữ liệu, đồng bộ với Website và đáp ứng đầy đủ luồng nghiệp vụ.

## 2. Source code và phạm vi làm việc

Workspace hiện tại:

- D:\EDU-TRACK\EDUX-BACKEND
- D:\EDU-TRACK\EDUX-FRONTEND
- D:\EDU-TRACK\EDUX-MOBILE

Repository tham chiếu:

- [https://github.com/EDUX-FA26/EDUX-BACKEND](https://github.com/EDUX-FA26/EDUX-BACKEND)
- [https://github.com/EDUX-FA26/EDUX-FRONTEND](https://github.com/EDUX-FA26/EDUX-FRONTEND)

Project EDUX-MOBILE đã được khởi tạo bằng Expo và có thể chạy bằng lệnh npx expo start. Expo Router hiện sử dụng src/app làm root directory.

### Quy định bắt buộc

- Chỉ tạo và chỉnh sửa file trong EDUX-MOBILE.
- EDUX-BACKEND và EDUX-FRONTEND chỉ được đọc để tham chiếu.
- Không sửa Backend.
- Không sửa Website hiện tại.
- Không tạo Backend hoặc Database mới.
- Không chạy migration trên Database hiện tại.
- Không tự tạo API endpoint không tồn tại.
- Không thay đổi Request Body hoặc Response Body của API.
- Không hard-code dữ liệu, role, tài khoản, school_id hoặc kết quả AI.
- Không sử dụng Mock API thay thế API thật.
- Không đưa Database credentials hoặc AI API Key vào Mobile.
- Không xóa chức năng hiện có để đơn giản hóa quá trình phát triển.
- Không xây dựng ứng dụng bằng cách nhúng toàn bộ Website vào WebView.
- Không khởi tạo lại project Expo nếu project hiện tại đã hoạt động.

Nếu phát hiện API không tương thích Mobile hoặc Backend chưa hỗ trợ một nghiệp vụ, phải ghi rõ trong tài liệu API_GAPS.md. Không tự ý sửa Backend hoặc giả lập kết quả thành công.

## 3. Định vị nghiệp vụ

EDUTRACK là nền tảng ứng dụng AI hỗ trợ giảng dạy, đánh giá quá trình học tập, minh bạch việc sử dụng AI và cá nhân hóa lộ trình học của sinh viên.

### Core Business

Student và Lecturer là hai vai trò trọng tâm:

- AI Audit Log.
- AI Rubric Assessment.
- AI Pre-submission Sanity Check.
- AI Class Advisor.
- AI Learning Assistant.
- Flashcard Learning.
- Personalized Study Planner.
- Learning Analytics.
- Learning Streak.
- Focus Room.
- Smart Todo.

### Supporting Business

Superadmin, Manager và School Admin hỗ trợ vận hành nền tảng Multi-tenant:

- Quản lý trường.
- Quản lý tài khoản.
- Quản lý đào tạo.
- Quản lý gói dịch vụ.
- Thanh toán.
- Thống kê.
- Hỗ trợ triển khai hệ thống.

Không biến EDUTRACK Mobile thành ứng dụng quản lý hợp đồng hoặc ERP. Các chức năng SaaS chỉ hỗ trợ cung cấp môi trường học tập AI cho nhiều trường.

## 4. Phân tích source trước khi code

Trước khi triển khai, phải kiểm tra các khu vực sau.

### EDUX-FRONTEND

- src/routes/AppRoutes.jsx
- src/config/axios.config.js
- src/config/socket.js
- src/contexts/AuthContext.jsx
- src/contexts/SchoolContext.jsx
- src/contexts/SocketContext.jsx
- src/contexts/ThemeContext.jsx
- src/contexts/LanguageContext.jsx
- src/services/
- src/pages/
- src/components/
- src/routes/
- Các file constants, locales và utility liên quan.

### EDUX-BACKEND

- src/app.js
- src/server.js
- src/middlewares/
- src/modules/
- Các file routes, controller, service, repository, validation và schema.
- Các test case liên quan đến Authentication, Multi-tenant, AI, Submission, Grading và Learning.

### Kết quả phân tích cần tạo

Tạo thư mục docs trong EDUX-MOBILE, bao gồm:

- FEATURE_PARITY.md: đối chiếu toàn bộ chức năng Web và Mobile.
- API_INTEGRATION_MATRIX.md: endpoint, method, params, payload, response, role và tenant scope.
- SCREEN_INVENTORY.md: toàn bộ màn hình cần phát triển.
- DEVELOPMENT_CHECKLIST.md: tiến độ triển khai.
- API_GAPS.md: API thiếu hoặc không tương thích Mobile.
- TEST_CASES.md: các trường hợp kiểm thử.

Phải đối chiếu API từ cả Frontend service và Backend route thực tế trước khi sử dụng.

Không coi API được khai báo trong service là chắc chắn hoạt động nếu Backend không có route tương ứng.

## 5. Công nghệ sử dụng

Kiểm tra phiên bản Expo SDK và package.json hiện tại trước khi cài thư viện.

| Thành phần             | Công nghệ                              |
| ---------------------- | -------------------------------------- |
| Framework              | React Native                           |
| Platform               | Expo                                   |
| Language               | TypeScript                             |
| Routing                | Expo Router                            |
| HTTP Client            | Axios                                  |
| Server State           | TanStack Query                         |
| Authentication Storage | Expo SecureStore                       |
| UI State               | Zustand hoặc React Context             |
| Form                   | React Hook Form                        |
| Validation             | Zod                                    |
| Animation              | React Native Reanimated                |
| Gestures               | React Native Gesture Handler           |
| Icons                  | Lucide React Native                    |
| Realtime               | Socket.IO Client                       |
| Document Upload        | Expo Document Picker                   |
| Image Upload           | Expo Image Picker                      |
| File Management        | Expo FileSystem                        |
| File Sharing           | Expo Sharing                           |
| External Browser       | Expo WebBrowser                        |
| Localization           | Tái sử dụng nội dung VI/EN từ Web      |
| Charts                 | Thư viện tương thích Expo SDK hiện tại |

Ưu tiên dùng npx expo install cho các package native để đảm bảo tương thích SDK.

Không cài các thư viện phụ thuộc Browser như React Router DOM hoặc các component sử dụng trực tiếp DOM.

Phân biệt rõ những thư viện có thể chạy trên Expo Go và những thư viện cần Development Build.

## 6. Cấu trúc source code Mobile

Giữ src/app làm thư mục Expo Router hiện tại.

```
EDUX-MOBILE/
├── assets/
├── docs/
├── src/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── (auth)/
│   │   ├── (public)/
│   │   ├── (student)/
│   │   ├── (lecturer)/
│   │   ├── (school-admin)/
│   │   ├── (manager)/
│   │   ├── (superadmin)/
│   │   └── (shared)/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── forms/
│   │   ├── charts/
│   │   ├── feedback/
│   │   ├── navigation/
│   │   └── layout/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── tenant/
│   │   ├── student/
│   │   ├── lecturer/
│   │   ├── school-admin/
│   │   ├── manager/
│   │   ├── superadmin/
│   │   ├── assignments/
│   │   ├── submissions/
│   │   ├── grading/
│   │   ├── ai-audit/
│   │   ├── ai-chat/
│   │   ├── flashcards/
│   │   ├── learning/
│   │   ├── projects/
│   │   ├── forum/
│   │   ├── notifications/
│   │   └── billing/
│   │
│   ├── services/
│   ├── hooks/
│   ├── store/
│   ├── providers/
│   ├── config/
│   ├── types/
│   ├── schemas/
│   ├── constants/
│   ├── utils/
│   ├── theme/
│   └── locales/
│       ├── vi/
│       └── en/
│
├── tests/
├── .env.example
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

Các route group phải có layout và route guard riêng. Đảm bảo URL không xung đột giữa các role có màn hình trùng tên, bằng các segment role rõ ràng hoặc cấu trúc Expo Router phù hợp.

Mỗi feature nên tách thành:

- screens/
- components/
- hooks/
- services/
- types/
- schemas/

Các file trong src/app chủ yếu điều phối navigation và render màn hình.

Không viết toàn bộ logic API và UI trong một file lớn.

## 7. Environment Configuration

Tạo .env.example:

```
EXPO_PUBLIC_API_URL=https://your-backend-domain/api
EXPO_PUBLIC_SOCKET_URL=https://your-backend-domain
EXPO_PUBLIC_WEB_URL=https://your-web-domain
EXPO_PUBLIC_GOOGLE_CLIENT_ID=
```

Đọc cấu hình API hiện tại của EDUX-FRONTEND để xác định URL Backend chính xác.

Website hiện tại có thể sử dụng Vite proxy hoặc Vercel rewrite thông qua đường dẫn tương đối /api. Mobile phải sử dụng URL tuyệt đối có khả năng truy cập từ điện thoại.

Không mặc định rằng domain Website cũng là domain Backend nếu chưa xác minh.

Nếu Backend chạy local:

- Điện thoại thật sử dụng địa chỉ IP LAN của máy tính.
- Không sử dụng localhost trên iPhone để kết nối Backend máy tính.
- Android Emulator có thể cần địa chỉ host riêng.
- Kiểm tra firewall, Wi-Fi và địa chỉ Backend đang listen.

Mọi URL phải được quản lý tập trung tại config/env.ts.

Các biến EXPO_PUBLIC không được chứa secret.

## 8. Design System và UI/UX

Thiết kế hiện đại, chuyên nghiệp, thống nhất với nhận diện EDUTRACK.

### Màu sắc đề xuất

| Thành phần     | Light Mode | Dark Mode |
| -------------- | ---------- | --------- |
| Primary        | #F97316    | #FB923C   |
| Background     | #F8FAFC    | #0F172A   |
| Surface        | #FFFFFF    | #1E293B   |
| Primary Text   | #0F172A    | #F8FAFC   |
| Secondary Text | #64748B    | #94A3B8   |
| Border         | #E2E8F0    | #334155   |
| Success        | #16A34A    | #4ADE80   |
| Warning        | #D97706    | #FBBF24   |
| Danger         | #DC2626    | #F87171   |
| AI Accent      | #7C3AED    | #A78BFA   |

### Typography

- Heading chính: 24–28px.
- Section heading: 18–20px.
- Card title: 15–17px.
- Body text: 14–16px.
- Caption: 12–13px.
- Hỗ trợ tiếng Việt đầy đủ dấu.
- Hỗ trợ khả năng tăng kích thước chữ của thiết bị.
- Không sử dụng màu chữ cố định gây mất chữ khi bật Dark Mode.

### Components dùng chung

Xây dựng các component:

- AppButton.
- AppText.
- AppInput.
- AppTextArea.
- AppSelect.
- AppDatePicker.
- AppCheckbox.
- AppSwitch.
- AppCard.
- AppBadge.
- AppAvatar.
- AppModal.
- AppBottomSheet.
- AppHeader.
- AppSearchBar.
- AppTabs.
- AppListItem.
- AppSkeleton.
- EmptyState.
- ErrorState.
- LoadingOverlay.
- ConfirmDialog.
- FilePicker.
- FilePreview.
- ProgressBar.
- CircularProgress.
- StatisticCard.
- ChartCard.
- PaginationList.
- NotificationItem.
- AIInsightCard.
- MarkdownRenderer.
- CodeBlock.
- RubricCard.

Thiết kế bảng dữ liệu Desktop thành danh sách card trên Mobile. Các bảng lớn có thể cuộn ngang hoặc mở trang chi tiết.

Không ép toàn bộ cột Excel hoặc bảng điểm vào một màn hình điện thoại.

### Animation

- Animation mở modal và bottom sheet.
- Animation chuyển tab.
- Animation lật Flashcard.
- Animation tiến độ học tập.
- Skeleton loading.
- Hiệu ứng phản hồi khi nhấn button.
- Haptic feedback khi phù hợp.

Animation không được làm chậm thao tác, gây giật hoặc ảnh hưởng khả năng đọc.

## 9. API Client Architecture

Tạo src/config/api.ts.

Sử dụng Axios instance với baseURL từ EXPO_PUBLIC_API_URL.

Request Interceptor phải:

1. Đọc Access Token từ Auth Store.
2. Gắn Authorization: Bearer accessToken.
3. Kiểm tra request có yêu cầu schoolScoped hay không.
4. Nếu schoolScoped = true, lấy schoolId đã được xác minh.
5. Gắn header X-School-Id.
6. Nếu không có school context hợp lệ, từ chối gửi request.
7. Không truyền schoolId cho Platform API khi không được yêu cầu.

Giữ đúng nguyên tắc phân biệt API toàn nền tảng và API theo trường của axios.config.js hiện tại.

Không tự động gắn schoolId vào mọi request.

### Timeout

- API thông thường: tham chiếu timeout 60 giây của Web.
- AI Rubric và Sanity Check: tham chiếu timeout 120 giây của Web.
- Upload: cấu hình phù hợp dung lượng file và giới hạn Backend.

### Response Interceptor

Xử lý:

| HTTP Status | Cách xử lý                                        |
| ----------- | ------------------------------------------------- |
| 400         | Hiển thị lỗi dữ liệu từ Backend                   |
| 401         | Xử lý phiên đăng nhập hết hạn                     |
| 403         | Hiển thị lỗi quyền hoặc nghiệp vụ                 |
| 404         | Hiển thị dữ liệu không tồn tại                    |
| 409         | Hiển thị xung đột hoặc trùng dữ liệu              |
| 413         | Hiển thị lỗi dung lượng file                      |
| 429         | Hiển thị thông báo giới hạn request               |
| 500–503     | Hiển thị lỗi hệ thống và cho phép thử lại phù hợp |

Backend có endpoint refresh-token. Chỉ triển khai tự động refresh nếu tương thích chính xác với response và cơ chế token hiện tại.

Nếu triển khai refresh:

- Dùng single-flight để nhiều request không đồng thời refresh token.
- Chỉ retry request tối đa một lần sau refresh thành công.
- Không tạo vòng lặp refresh.
- Khi refresh thất bại phải đăng xuất và xóa session.
- Không tự động gửi lại các thao tác thanh toán, nộp bài hoặc mutation không an toàn nếu chưa xác định request trước đó thành công hay thất bại.

Hiển thị message và error code thực tế của Backend, không thay thế toàn bộ bằng thông báo chung.

## 10. Authentication

### Màn hình

- Splash.
- Login.
- Forgot Password.
- Reset Password.
- First Login Change Password.
- Change Password.
- Select School.
- Account Settings.

### API hiện có

| Method | Endpoint                          | Payload                                          |
| ------ | --------------------------------- | ------------------------------------------------ |
| POST   | /auth/login                       | identifier, password                             |
| POST   | /auth/google                      | credential                                       |
| POST   | /auth/refresh-token               | refreshToken                                     |
| POST   | /auth/forgot-password             | email                                            |
| POST   | /auth/reset-password              | token, new_password                              |
| PATCH  | /auth/change-password             | old_password, new_password                       |
| POST   | /auth/first-login-change-password | current_password, new_password, confirm_password |
| POST   | /auth/logout                      | Theo service hiện tại                            |

Các endpoint trong tài liệu được tính tương đối với API Base URL đã bao gồm /api.

### Luồng đăng nhập

- Người dùng nhập tài khoản và mật khẩu.
- Validate form.
- Gọi API login.
- Lấy user, accessToken và refreshToken theo response thực tế.
- Lưu token bằng SecureStore.
- Kiểm tra must_change_password theo logic hiện tại.
- Xác định platform role hoặc school role.
- Xác minh school context.
- Điều hướng đúng Dashboard.

Không sử dụng role do người dùng tự chọn trên màn hình Login.

### Google Login

Backend hiện hỗ trợ:

POST /auth/google

Payload:

```
{
  "credential": "google-id-token"
}
```

Google Login chỉ dành cho tài khoản tồn tại trong EDUTRACK, đang hoạt động và thuộc Google Workspace domain được Backend cho phép.

Không truyền OAuth access token vào trường credential thay cho ID Token.

Không tự động tạo tài khoản từ Google Profile.

Phải kiểm tra Google OAuth client configuration và phương thức đăng nhập tương thích Android/iOS.

Nếu Google Login cần native SDK hoặc OAuth redirect configuration không chạy trong Expo Go, phải ghi rõ yêu cầu Development Build và cấu hình cần thiết. Có thể tiếp tục kiểm thử đăng nhập mật khẩu trên Expo Go.

Không bypass xác minh Google của Backend.

## 11. Multi-tenant và Role Guard

Tạo AuthProvider, SchoolProvider và các route guard.

Backend hiện phân biệt:

- Platform roles: superadmin, manager.
- School roles: school_admin, lecturer, student.

Frontend Web sử dụng tên hoặc hằng số ADMIN trong điều hướng. Mobile phải đối chiếu mapping role chính xác từ Backend và AuthContext hiện tại.

Không nhầm platform role với school membership role.

### API

| Method | Endpoint               | Mục đích                                  |
| ------ | ---------------------- | ----------------------------------------- |
| GET    | /platform/me           | Xác minh quyền Platform                   |
| GET    | /schools/mine          | Danh sách trường của tài khoản            |
| GET    | /schools/context       | Xác minh trường và quyền truy cập         |
| GET    | /schools/admin/context | Xác minh School Admin theo route hiện tại |

Khi gọi /schools/context phải truyền X-School-Id của trường cần xác minh.

### Quy tắc điều hướng

- Superadmin → Superadmin Dashboard.
- Manager → Manager Dashboard.
- School Admin → School Selection hoặc School Setup/Dashboard.
- Lecturer → School Selection hoặc Lecturer Dashboard.
- Student → School Selection hoặc Student Dashboard.

Phải xử lý trường hợp một tài khoản thuộc nhiều trường và có role khác nhau tại từng trường.

Không lấy role của trường A để truy cập trường B.

### Query Cache

Mọi query thuộc tenant phải được phân tách theo ít nhất:

- userId.
- schoolId.
- role hoặc phạm vi quyền khi cần.
- resource identifier.

Ví dụ query key:

```
['school', userId, schoolId, 'classes']
['school', userId, schoolId, 'assignment', assignmentId]
['school', userId, schoolId, 'study-plan', subjectId]
```

Khi chuyển trường:

- Hủy request thuộc trường cũ.
- Ngăn request cũ cập nhật màn hình trường mới.
- Xóa hoặc phân tách cache.
- Xác minh school context mới.
- Khởi tạo navigation theo role mới.
- Kết nối lại socket theo cấu hình Backend.

Khi logout phải xóa token, school context, cache nhạy cảm và navigation stack.

## 12. STUDENT — Toàn bộ chức năng

### 12.1. Student Dashboard

Hiển thị:

- Tên sinh viên.
- Avatar nếu dữ liệu hỗ trợ.
- Trường đang tham gia.
- Học kỳ.
- Lịch học.
- Lớp học.
- Bài tập sắp đến hạn.
- Bài tập chưa hoàn thành.
- Kết quả học tập.
- Learning Streak.
- Thông báo.
- AI Learning Assistant.
- Flashcard.
- Study Planner.
- Focus Room.

API chính:

- GET /dashboards
- GET /dashboards/notifications
- GET /classes
- GET /assignments
- GET /learning/streak

Sử dụng params và response tương ứng với Student Dashboard hiện tại, không tự tính số liệu giả.

### 12.2. Class List và Class Detail

Màn hình danh sách lớp:

- Tìm kiếm.
- Lọc.
- Thông tin lớp và môn học.
- Tên giảng viên.
- Lịch học.
- Trạng thái lớp.

Màn hình chi tiết lớp chia thành các tab phù hợp:

- Overview.
- Assignments.
- Materials.
- Schedule.
- Projects.

API:

- GET /classes
- GET /classes/:classId
- GET /classes/:classId/members
- GET /classes/:classId/slots
- GET /classes/:classId/materials
- GET /assignments

Không hiển thị danh sách thành viên hoặc dữ liệu cá nhân ngoài phạm vi quyền được cấp.

### 12.3. Learning Materials

- Hiển thị tài liệu theo lớp và buổi học.
- Phân biệt PDF, Word, Excel, hình ảnh, tài liệu khác.
- Xem tên file, dung lượng và thông tin có sẵn.
- Tải file qua API có xác thực.
- Mở file bằng viewer phù hợp hoặc chia sẻ sang ứng dụng hỗ trợ.
- Hiển thị lỗi khi tài liệu bị xóa hoặc không có quyền.

API chính:

- GET /classes/:classId/materials
- GET /materials/classes/:id
- GET /materials/classes/:id/download

Đọc classMaterial.service.js để tích hợp các endpoint tài liệu theo slot.

Không truyền access token qua URL công khai để mở tài liệu.

### 12.4. Assignment List và Assignment Detail

Hiển thị:

- Tiêu đề.
- Nội dung.
- Yêu cầu.
- Deadline.
- Điểm tối đa.
- Tài liệu đính kèm.
- Trạng thái bài nộp.
- Thông tin khai báo AI.
- Các thao tác được phép.

API:

- GET /assignments
- GET /assignments/:assignmentId
- GET /submissions/assignments/:assignmentId/my-submission
- GET /submissions/my-submissions

Trạng thái phải sử dụng enum thực tế của Backend, không tự tạo trạng thái khác.

### 12.5. Submission Draft và File Upload

Đây là một luồng trọng tâm.

Quy trình:

1. Sinh viên mở bài tập.
2. Lấy bài nộp hiện tại.
3. Chọn file hoặc nhập thông tin được hỗ trợ.
4. Upload bản nháp.
5. Hiển thị tiến độ upload.
6. Khai báo việc sử dụng AI.
7. Lưu khai báo.
8. Thực hiện Sanity Check nếu phù hợp.
9. Kiểm tra các điều kiện nộp bài.
10. Xác nhận nộp chính thức.
11. Tải lại trạng thái từ Backend.

API:

| Method | Endpoint                                           | Nội dung                       |
| ------ | -------------------------------------------------- | ------------------------------ |
| POST   | /submissions/:assignmentId/draft                   | Lưu bài nháp                   |
| POST   | /submissions/:assignmentId/draft-file              | Upload file nháp               |
| DELETE | /submissions/:assignmentId/draft-file              | Xóa file nháp                  |
| PATCH  | /submissions/:assignmentId/draft-declarations      | Lưu khai báo AI                |
| POST   | /submissions/:assignmentId/sanity-check            | Phân tích bài nháp             |
| POST   | /submissions/:assignmentId/submit-final            | Nộp chính thức                 |
| PATCH  | /submissions/:assignmentId/supplement-declarations | Bổ sung khai báo khi được phép |

Chú ý tên multipart field:

- API draft-file sử dụng file.
- API draft và submit-final sử dụng files.
- note nếu có.
- is_draft theo API draft.
- no_ai_used nếu có.
- no_ai_note nếu có.

Không đổi file thành files hoặc ngược lại.

React Native FormData phải chuyển file URI, name và MIME type phù hợp với Backend.

Không dùng trực tiếp Browser File object.

Lưu khai báo bằng debounce phù hợp với Website hiện tại, nhưng phải đảm bảo bản khai báo cuối được lưu thành công trước khi submit-final.

Không hiển thị đã lưu nếu request chưa hoàn thành.

### 12.6. AI Audit Declaration

Phải đọc StudentAssignmentDetailPage.jsx, các component khai báo AI và submission validation của Backend trước khi xây dựng.

Giao diện nên chia từng nhóm nội dung khai báo thành các bước dễ đọc trên Mobile.

Hỗ trợ:

- Khai báo có sử dụng AI.
- Khai báo không sử dụng AI.
- Nội dung khai báo theo schema hiện tại.
- Xem và chỉnh sửa bản nháp.
- Lưu tự động.
- Kiểm tra trường bắt buộc.
- Bổ sung khai báo khi giảng viên cho phép.
- Xem lại lịch sử.

Không tự đặt thêm tiêu chí khai báo không tồn tại.

Không sửa 5 tiêu chí Rubric hiện có.

Không tự chuyển văn bản khai báo của sinh viên thành kết quả đánh giá AI.

### 12.7. AI Pre-submission Sanity Check

Sử dụng:

POST /submissions/:assignmentId/sanity-check

Đọc payload chính xác từ submission.service.js và component gọi API trên Web.

Giao diện:

- Nút phân tích bài nháp.
- Trạng thái AI đang xử lý.
- Kết quả chẩn đoán.
- Các vấn đề cần xem lại.
- Gợi ý cải thiện.
- Thông tin kết quả theo response thật.

Timeout phù hợp với tác vụ AI.

Không gửi đồng thời nhiều request phân tích khi người dùng nhấn liên tục.

Không tự xác định bài nộp đạt yêu cầu nếu Backend trả về lỗi hoặc chưa có kết quả.

Không thay đổi file bài làm của sinh viên.

### 12.8. Submission Result

Hiển thị:

- Trạng thái nộp bài.
- Thời gian nộp.
- File đã nộp.
- Điểm.
- Rubric.
- Phản hồi giảng viên.
- Chủ đề cần ôn tập nếu đã được cung cấp.
- Yêu cầu nộp lại nếu có.
- Lịch sử theo quyền.

API:

- GET /submissions/:id
- GET /submissions/:id/files/:fileId
- GET /submissions/:id/file-content
- GET /submissions/assignments/:assignmentId/my-submission

Không gọi Lecturer-only API bằng tài khoản Student để lấy dữ liệu điểm.

Chỉ sử dụng response mà Backend cho phép Student truy cập.

### 12.9. AI Chat Assistant

Sử dụng:

POST /ai-chat

Payload:

```
{
  "message": "Nội dung câu hỏi"
}
```

Gắn schoolScoped: true.

Giao diện:

- Chat bubble của người dùng và AI.
- Ô nhập tin nhắn.
- Suggested prompts mang tính gợi ý thao tác.
- Trạng thái đang trả lời.
- Markdown.
- Code block.
- Sao chép nội dung.
- Công thức toán học nếu thư viện hỗ trợ.
- Cuộn đến tin nhắn mới.
- Xử lý bàn phím.
- Nút thử lại khi thất bại.

Không gọi Gemini hoặc AI Provider trực tiếp.

Nếu API không hỗ trợ streaming hoặc lưu conversation history, không giả lập chúng thành tính năng Backend đã có.

Có thể hiển thị lịch sử phiên chat trên thiết bị nhưng phải phân biệt với lịch sử được lưu trên server.

### 12.10. Flashcards

Màn hình:

- Chọn môn học.
- Danh sách Flashcard Deck.
- Chi tiết Deck.
- Study Session.
- Review Statistics.
- Flashcard Test.
- Test Result.

API:

- GET /flashcards/decks
- GET /flashcards/decks/:deckId
- GET /flashcards/decks/:deckId/cards
- GET /flashcards/decks/:deckId/study
- POST /flashcards/cards/:cardId/reviews
- GET /flashcards/decks/:deckId/reviews/stats
- POST /flashcards/decks/:deckId/complete

Giao diện học:

- Lật thẻ.
- Xem mặt trước và mặt sau.
- Điều hướng giữa các thẻ.
- Thanh tiến độ.
- Đánh giá mức độ ghi nhớ.
- Hiển thị thống kê sau phiên học.

Payload review sử dụng result theo giá trị Backend cho phép.

Không tự tạo thuật toán Spaced Repetition khác với Backend.

### 12.11. Flashcard Test

API:

- POST /flashcards/decks/:deckId/tests
- GET /flashcards/tests/:testId
- POST /flashcards/tests/:testId/submit
- GET /flashcards/tests/:testId/result

Payload nộp bài có answers, cấu trúc từng câu trả lời phải đọc schema Backend.

Giao diện:

- Câu hỏi.
- Đáp án theo dữ liệu trả về.
- Số câu đã làm.
- Điều hướng câu hỏi.
- Xác nhận nộp.
- Kết quả.
- Nội dung cần cải thiện theo dữ liệu thực.

Không đưa đáp án đúng lên giao diện trước khi Backend cho phép.

### 12.12. Personalized Study Planner

Đây là một trong những nghiệp vụ AI quan trọng nhất.

Màn hình:

- Learning Profile.
- Subject Selection.
- Topic Performance.
- Review Topics.
- Study Plan Preview.
- Active Study Plan.
- Daily Learning.
- Daily Quiz.
- Daily Result.
- AI Feedback.
- AI Insights.

API:

| Method | Endpoint                                         |
| ------ | ------------------------------------------------ |
| GET    | /learning/profile                                |
| GET    | /learning/topics/performance                     |
| GET    | /learning/review-topics                          |
| GET    | /learning/study-plan                             |
| GET    | /learning/study-plan/preview                     |
| GET    | /learning/study-plan/mistakes                    |
| POST   | /learning/study-plan/generate                    |
| GET    | /learning/study-plan/days/:planDayId             |
| POST   | /learning/study-plan/days/:planDayId/generate    |
| POST   | /learning/study-plan/days/:planDayId/submit      |
| GET    | /learning/study-plan/days/:planDayId/result      |
| GET    | /learning/study-plan/ai-insights                 |
| GET    | /learning/study-plan/days/:planDayId/ai-feedback |

Lưu ý:

- API tạo Study Plan sử dụng subjectId trong query params và body rỗng theo service hiện tại.
- force=true chỉ sử dụng khi người dùng xác nhận tạo lại và đúng điều kiện Backend.
- API nộp bài theo ngày sử dụng body chứa answers.
- API AI Insights sử dụng planId trong query params.

Luồng nghiệp vụ:

1. Lấy hồ sơ học tập.
2. Lấy hiệu suất theo chủ đề.
3. Lấy chủ đề cần ôn tập.
4. Hiển thị lộ trình dự kiến.
5. Tạo hoặc tải lại lộ trình 7 ngày.
6. Sinh viên chọn ngày học hợp lệ.
7. Tải nội dung hoặc tạo câu hỏi theo API.
8. Làm bài.
9. Nộp kết quả.
10. Hiển thị kết quả và AI Feedback.
11. Đồng bộ tiến độ.

Không hard-code nội dung kế hoạch học 7 ngày.

Không tự mở khóa ngày học trái với Backend.

Không tự đánh dấu hoàn thành lộ trình.

### 12.13. Learning Streak

API:

- GET /learning/streak
- GET /learning/streak/:subjectId
- POST /learning/streak/:subjectId/recover
- GET /learning/activity
- GET /learning/heatmap
- POST /learning/activity

Giao diện:

- Tổng chuỗi học tập.
- Chuỗi theo môn.
- Lịch học tập.
- Heatmap hoạt động.
- Thống kê.
- Khôi phục streak theo quy định.

Không tự tăng streak chỉ vì mở ứng dụng.

### 12.14. Focus Room

API:

- POST /focus/sessions
- GET /focus/sessions/current
- GET /focus/sessions
- GET /focus/sessions/history
- GET /focus/sessions/:id
- PATCH /focus/sessions/:id
- POST /focus/sessions/:id/pause
- POST /focus/sessions/:id/resume
- POST /focus/sessions/:id/adjust
- POST /focus/sessions/:id/finish
- GET /focus/preferences
- PUT /focus/preferences

API thống kê sử dụng nhóm /focus/stats theo service hiện tại.

Focus Service hiện không gắn schoolScoped như Learning Service. Phải giữ đúng phạm vi Backend đang thực thi, không tự tuyên bố Focus đã được tách theo trường nếu Backend chưa hỗ trợ.

Giao diện:

- Bộ đếm tập trung.
- Bắt đầu phiên học.
- Tạm dừng.
- Tiếp tục.
- Điều chỉnh thời gian.
- Kết thúc.
- Thống kê.
- Lịch sử.
- Cài đặt phiên học.

Không chỉ dùng setInterval để lưu trạng thái thời gian.

Tính thời gian dựa trên timestamp và trạng thái phiên học thực tế để đồng bộ khi app chuyển background hoặc mở lại.

### 12.15. Smart Todo

API:

- GET /todos
- POST /todos
- GET /todos/:id
- PATCH /todos/:id
- PATCH /todos/:id/status
- DELETE /todos/:id
- GET /todos/stats
- GET /todos/study-plan-suggestions
- POST /todos/from-study-plan

Giao diện:

- Danh sách công việc.
- Thêm, sửa, xóa.
- Cập nhật trạng thái.
- Deadline.
- Mức độ ưu tiên theo schema thực tế.
- Công việc gợi ý từ Study Planner.

### 12.16. Projects và Teamwork

- Xem dự án theo lớp.
- Xem dự án của mình.
- Tạo dự án nếu được phép.
- Xem thành viên.
- Gửi hoặc phản hồi lời mời.
- Quản lý nhiệm vụ.
- Cập nhật trạng thái.
- Theo dõi tiến độ.
- Kanban board dạng Mobile.

Sử dụng các API:

- GET /projects/my
- GET /projects/class/:classId
- GET /projects/:projectId
- POST /projects
- GET /projects/invitations/my
- POST /projects/:projectId/invitations
- POST /projects/invitations/:invitationId/accept
- POST /projects/invitations/:invitationId/reject

Các endpoint Tasks:

- GET /projects/:projectId/tasks
- POST /projects/:projectId/tasks
- GET /projects/:projectId/tasks/:taskId
- PATCH /projects/:projectId/tasks/:taskId
- PATCH /projects/:projectId/tasks/:taskId/assignee
- PATCH /projects/:projectId/tasks/:taskId/status
- PATCH /projects/:projectId/tasks/:taskId/move
- PATCH /projects/:projectId/tasks/reorder
- DELETE /projects/:projectId/tasks/:taskId

Thực thi đúng quyền Project và Task hiện có. Không cho sinh viên tự sửa nhiệm vụ của người khác nếu không có quyền.

### 12.17. Student Navigation

Bottom Navigation gồm:

- Home.
- Classes.
- AI Assistant.
- Learning.
- Profile.

Learning chứa Flashcards, Study Planner, Focus Room, Smart Todo và Streak.

Forum, Search, Projects và Notifications phải được truy cập dễ dàng từ Dashboard hoặc màn hình liên quan.

## 13. LECTURER — Toàn bộ chức năng

### 13.1. Dashboard

- Thông tin giảng viên.
- Danh sách lớp phụ trách.
- Lịch giảng dạy.
- Bài tập đang mở.
- Bài nộp cần chấm.
- Tỷ lệ nộp bài.
- Thông báo.
- Class Health.
- AI Insights.

API:

- GET /dashboards
- GET /classes
- GET /assignments
- GET /dashboards/notifications

### 13.2. Lecturer Classes

Màn hình chi tiết lớp chia thành:

- Overview.
- Students.
- Assignments.
- Materials.
- Projects.
- Gradebook.
- AI Advisor.

API:

- GET /classes
- GET /classes/:classId
- GET /classes/:classId/members
- GET /classes/:classId/slots

### 13.3. Assignment Management

Cho phép tạo, xem, sửa, thay đổi publish status và xóa bài tập theo quyền Backend.

API:

- GET /assignments
- POST /assignments
- GET /assignments/:assignmentId
- PATCH /assignments/:assignmentId
- PATCH /assignments/:assignmentId/publish-status
- DELETE /assignments/:assignmentId

Form phải sử dụng đúng field, enum và validation của assignment module.

Hỗ trợ tài liệu đính kèm, thời hạn và các thiết lập AI Audit hiện có.

Không thay đổi cách mở hoặc đóng khai báo AI so với Website.

### 13.4. Assignment Submissions

API:

- GET /submissions/assignments/:assignmentId
- GET /submissions/:submissionId
- GET /submissions/:submissionId/file-content
- GET /submissions/:submissionId/files/:fileId

Giao diện:

- Danh sách sinh viên.
- Trạng thái nộp.
- Lọc bài đã nộp, chưa nộp và cần xử lý.
- Xem bài nộp.
- Xem file.
- Xem khai báo AI.
- Xem kết quả đánh giá.
- Yêu cầu sinh viên nộp lại.

API review:

PATCH /submissions/:submissionId/review

Ví dụ yêu cầu nộp lại theo service hiện tại:

```
{
  "status": "resubmission_requested",
  "resubmit_reason": "Lý do",
  "note": "Lý do"
}
```

### 13.5. AI Audit Review và AI Rubric

Đây là chức năng trọng tâm của Lecturer.

Màn hình phải hỗ trợ:

- Xem bài nộp.
- Xem toàn bộ khai báo AI.
- Xem từng tiêu chí Rubric hiện hành.
- Xem nhận xét và kết quả AI.
- Xem căn cứ hoặc thông tin đánh giá nếu Backend trả về.
- Đánh giá và phản hồi của giảng viên.
- Xem lịch sử.

API:

- POST /submissions/:submissionId/ai-rubric
- GET /submissions/:submissionId/ai-rubric

Payload của POST phải lấy từ màn hình chấm điểm và Backend validation hiện tại.

Không tự định nghĩa 5 Rubric mới.

Không tự tính kết quả AI trên Mobile.

Phân biệt rõ:

- Đánh giá/gợi ý do AI tạo.
- Điểm và phản hồi do giảng viên xác nhận.

Không tự lưu kết quả AI thành điểm chính thức nếu luồng hiện tại yêu cầu giảng viên xác nhận.

### 13.6. Grading

API:

- POST /grades
- PATCH /grades/:gradeId
- GET /grades/:gradeId
- GET /gradebooks/:classId
- GET /gradebooks/:classId/export
- GET /grades/submissions/:submissionId/review-topics
- PATCH /grades/submissions/:submissionId/review-topics

Giao diện chấm điểm:

- Thông tin sinh viên.
- Thông tin bài nộp.
- Nội dung bài làm.
- Rubric.
- Điểm.
- Nhận xét.
- Chủ đề cần ôn tập.
- Xác nhận lưu điểm.

Phải đọc LecturerGradingPage.tsx để giữ nguyên cấu trúc đánh giá, cách mapping Rubric và payload.

Nếu giảng viên thay đổi chủ đề cần ôn tập, chỉ gửi danh sách đúng schema Backend.

Sau khi chấm điểm thành công, invalidate các query bài nộp, gradebook và dữ liệu liên quan.

### 13.7. AI Class Advisor

API:

- GET /classes/:classId/ai-advisor
- POST /classes/:classId/ai-advisor/refresh

Hiển thị theo dữ liệu thực tế:

- Tỷ lệ sinh viên đã nộp bài.
- Phân tích tiến độ lớp.
- Các vấn đề thường gặp.
- Phân tích khai báo AI.
- Đề xuất cải thiện.
- Gợi ý cho buổi học tiếp theo.

Backend có logic phân tích phụ thuộc số lượng bài nộp. Không tự đặt ngưỡng hoặc thay đổi cách phân tích.

Khi chưa đủ dữ liệu, hiển thị đúng chế độ phân tích hoặc thông báo Backend trả về.

Không tạo nhận xét giả để lấp phần trống.

### 13.8. Class Health

API:

- GET /classes/:classId/health/snapshot
- POST /classes/:classId/health/notify

Giao diện:

- Tổng quan tình trạng lớp.
- Các nhóm sinh viên cần theo dõi theo response thực tế.
- Chỉ số học tập.
- Cảnh báo.
- Chọn đối tượng nhận thông báo.
- Xác nhận gửi thông báo.

### 13.9. Lecturer Flashcards

API:

- GET /flashcards/decks
- POST /flashcards/decks
- PUT /flashcards/decks/:deckId
- DELETE /flashcards/decks/:deckId
- PUT /flashcards/decks/:deckId/publish
- GET /flashcards/decks/:deckId/cards
- POST /flashcards/decks/:deckId/cards
- PUT /flashcards/decks/:deckId/cards/:cardId
- DELETE /flashcards/decks/:deckId/cards/:cardId
- GET /flashcards/decks/:deckId/class-access
- PUT /flashcards/decks/:deckId/class-access
- POST /flashcards/decks/:deckId/import/preview
- POST /flashcards/decks/:deckId/import/confirm
- POST /flashcards/decks/:deckId/cards/import-excel
- POST /flashcards/decks/:deckId/topic-suggestions

Chức năng:

- Tạo deck.
- Thêm và sửa Flashcard.
- Import Excel.
- Xem trước dữ liệu.
- Phân loại chủ đề.
- Phân quyền lớp được sử dụng.
- Publish deck.
- Quản lý thẻ.

API class-access sử dụng class_ids theo service hiện tại.

### 13.10. Topics Management

Đọc topic.service.js, Backend topic routes và các component thực tế để chuyển đầy đủ chức năng quản lý chủ đề đúng role.

Các API hiện có bao gồm:

- GET /topics
- GET /topics/:topicId
- POST /topics
- PATCH /topics/:topicId
- POST /topics/:topicId/confirm-legacy
- PUT /topics/:topicId/review
- POST /topics/proposals
- PATCH /topics/:topicId/status
- GET /topics/:topicId/aliases
- POST /topics/:topicId/aliases
- DELETE /topics/:topicId/aliases/:aliasId
- GET /topics/template/excel
- POST /topics/import-excel
- POST /topics/batch

Không cho mọi role truy cập toàn bộ các API này. Chỉ hiển thị hành động tương ứng với quyền đã được Backend hỗ trợ.

### 13.11. Materials và Projects

Lecturer được quản lý tài liệu lớp, tài liệu theo slot, dự án nhóm và các thao tác tương ứng với Website.

Tái sử dụng:

- classMaterial.service.js.
- projects.service.js.
- assignment.service.js.
- communications.service.js.

Hỗ trợ upload, preview, download, thông báo bài tập và các chức năng hiện có.

### 13.12. Lecturer Navigation

- Home.
- Classes.
- Grading.
- AI Insights.
- Profile.

Flashcards, Forum, Projects, Search và Notifications phải có lối truy cập rõ ràng.

## 14. SCHOOL ADMIN — Toàn bộ chức năng

### 14.1. Dashboard

- Tổng số sinh viên.
- Tổng số giảng viên.
- Tổng số lớp.
- Tổng số môn học.
- Thống kê đào tạo.
- Biểu đồ.
- Trạng thái hệ thống trường.
- Hạn mức sinh viên.
- Số sinh viên đang hoạt động.
- Thời hạn gói.

API:

- GET /dashboards
- GET /reports/system
- GET /reports/ai-usage
- GET /schools/settings

### 14.2. Student và Lecturer Management

API chính:

- GET /admin/users
- POST /admin/users
- PATCH /admin/users/:id
- PATCH /admin/users/:id/suspend
- PATCH /admin/users/:id/activate
- POST /admin/users/import-list

Tái sử dụng các endpoint quản lý người dùng thực tế trong admin.service.js.

Không tự lựa chọn endpoint từ adminService.js cũ nếu màn hình hiện tại đã chuyển sang API Multi-tenant mới.

Giao diện:

- Danh sách người dùng.
- Tab sinh viên và giảng viên.
- Tìm kiếm.
- Lọc.
- Phân trang.
- Thêm.
- Sửa.
- Kích hoạt.
- Vô hiệu hóa.
- Import Excel.
- Hiển thị thông tin lỗi.

### 14.3. Student Quota

Lấy hạn mức từ Backend.

Ví dụ các dữ liệu hiện có trong Subscription Usage:

- student_limit.
- active_students.
- remaining_student_slots.
- student_usage_percent.
- is_limit_reached.
- is_expired.

Hiển thị thanh tiến độ số lượng sinh viên.

Khi gói giới hạn 100 sinh viên nhưng import 150 sinh viên mới hợp lệ, ứng dụng phải hiển thị kết quả từ Backend.

Nếu Backend trả STUDENT_LIMIT_EXCEEDED, hiển thị:

- Hạn mức.
- Số sinh viên hiện có.
- Số lượng yêu cầu thêm.
- Số suất còn trống.
- Hướng dẫn giảm số lượng hoặc nâng cấp.

Không tự bỏ qua lỗi hoặc chia batch để lách hạn mức.

Không tự xác nhận import thành công khi Backend từ chối.

### 14.4. Department Management

API:

- GET /admin/departments
- POST /admin/departments
- PATCH /admin/departments/:id
- DELETE /admin/departments/:id

Hiển thị danh sách khoa/ngành theo đúng mô hình dữ liệu thực tế.

### 14.5. Semester Management

API:

- GET /semesters
- GET /semesters/current
- POST /semesters
- PATCH /semesters/:id
- POST /semesters/:id/activate
- POST /semesters/:id/close
- POST /semesters/:id/reopen
- POST /semesters/:id/lock

Giao diện quản lý học kỳ, thông tin thời gian và trạng thái.

Chỉ hiển thị các hành động phù hợp với trạng thái Backend.

### 14.6. Subject Management

API:

- GET /subjects
- POST /subjects
- PATCH /subjects/:id
- DELETE /subjects/:id
- POST /subjects/:id/restore

Tích hợp quản lý topic theo quyền hiện có.

### 14.7. Class Management

API:

- GET /admin/classes
- POST /admin/classes
- PATCH /admin/classes/:id
- DELETE /admin/classes/:id
- GET /admin/lecturers
- GET /admin/classes/:id/students
- GET /admin/classes/:id/slots
- POST /admin/classes/:classId/students
- DELETE /admin/classes/:classId/students/:studentId
- POST /admin/classes/import
- POST /admin/classes/auto-assign

Chức năng:

- Tạo lớp.
- Gán môn học.
- Gán học kỳ.
- Phân công giảng viên.
- Thêm hoặc xóa sinh viên.
- Quản lý lịch.
- Import Excel.
- Phân lớp tự động.

Các thao tác lịch học và slot chưa được liệt kê đầy đủ trong prompt phải được xác minh từ admin routes và component Web.

Không tự định nghĩa slot hoặc mô hình đào tạo khác Backend.

### 14.8. Reports

API:

- GET /reports/system
- GET /reports/ai-usage
- GET /reports/audit-logs
- GET /reports/learning-activity/export
- GET /reports/ai-transparency/export

Hiển thị báo cáo theo dữ liệu thực tế và quyền School Admin.

Các biểu đồ có bộ lọc thời gian, môn, lớp hoặc học kỳ nếu API hỗ trợ.

Cho phép tải và chia sẻ file báo cáo qua hệ thống file của Mobile.

Không sử dụng Browser Blob download, document.createElement hoặc window\.URL.createObjectURL.

### 14.9. School Profile

API:

- GET /schools/settings
- PUT /schools/setup
- PATCH /schools/settings

Giao diện:

- Tên trường.
- Tên hiển thị.
- Logo.
- Địa chỉ.
- Email liên hệ.
- Điện thoại.
- Website.
- Mô tả.
- Trạng thái setup.

Chỉ gửi những field mà API hiện tại hỗ trợ.

Không tạo form cấu hình thang điểm, academic model hoặc feature flags mới nếu Backend chưa xử lý.

### 14.10. Billing và Subscription

API:

- GET /schools/settings
- GET /schools/billing/plans
- POST /schools/billing/checkout
- GET /schools/billing/status/:orderCode

Chức năng:

- Xem gói đang sử dụng.
- Xem hạn mức sinh viên.
- Xem thời hạn.
- Xem chu kỳ thanh toán.
- Xem danh sách gói.
- Nâng cấp.
- Gia hạn.
- Thanh toán PayOS.
- Kiểm tra trạng thái giao dịch.

Giá tiền, ngày hết hạn và quyền sử dụng phải lấy từ Backend.

Không tự tính số tiền thanh toán dựa trên giá hiển thị nếu Backend có logic tính riêng.

### 14.11. School Admin Notifications

Tái sử dụng admin.service.js và notification.service.js.

Hỗ trợ:

- Xem thông báo.
- Gửi thông báo trong trường.
- Chọn đối tượng hợp lệ.
- Xem lịch sử.
- Đánh dấu đã đọc.

### 14.12. School Admin Navigation

- Home.
- Users.
- Academic.
- Reports.
- School.

Academic chứa Departments, Semesters, Subjects, Classes và các chức năng đào tạo.

School chứa Profile, Setup, Billing, Subscription và Settings.

## 15. MANAGER — Toàn bộ chức năng

### 15.1. Dashboard

Hiển thị:

- Tổng số trường trong phạm vi Backend cho phép.
- Trường đang hoạt động.
- Trường chờ setup.
- Trường bị khóa hoặc tạm ngưng.
- Gói đang sử dụng.
- Gói sắp hết hạn.
- Thống kê giao dịch.
- Thông báo.

Sử dụng Platform Dashboard API tương ứng với ManagerDashboardPage.jsx.

Không tự áp dụng cơ chế assigned schools nếu Backend hiện chưa thực thi phân công.

Ghi nhận đây là API gap nếu cần.

### 15.2. School Management

API:

- GET /platform/schools
- POST /platform/schools
- POST /platform/schools/:schoolId/invitations
- POST /platform/schools/:schoolId/lock
- POST /platform/schools/:schoolId/unlock
- POST /platform/schools/:schoolId/suspend
- POST /platform/schools/:schoolId/restore
- POST /platform/schools/:schoolId/delete

Giao diện:

- Danh sách trường.
- Tìm kiếm.
- Lọc trạng thái.
- Chi tiết trường.
- Tạo trường.
- Gửi lời mời School Admin.
- Quản lý trạng thái.

Các thao tác khóa, tạm ngưng hoặc xóa trường phải có xác nhận và lý do khi Backend yêu cầu.

Không thêm quyền cho Manager vượt quá API hiện tại.

### 15.3. Subscription Management

API:

- GET /platform/plans
- GET /platform/subscriptions
- POST /platform/subscriptions/:subscriptionId/remind

Hiển thị:

- Trường.
- Gói.
- Hạn mức.
- Số sinh viên thực tế.
- Chu kỳ.
- Giá.
- Thời hạn.
- Trạng thái.
- Nhắc gia hạn.

Không cho Manager sửa giá gói vì API mutation gói thuộc Superadmin.

### 15.4. Payment Management

API:

- GET /platform/transactions
- GET /platform/refunds

Giao diện:

- Danh sách giao dịch.
- Tìm kiếm.
- Lọc trường.
- Lọc thời gian.
- Lọc trạng thái.
- Chi tiết giao dịch.
- Xem thông tin hoàn tiền.
- Xuất dữ liệu theo chức năng Web hỗ trợ.

Manager chỉ được xem hoặc thao tác theo quyền API thực tế.

### 15.5. Manager Inbox và Notifications

API:

- GET /platform/notifications
- PUT /platform/notifications/:id/read
- PUT /platform/notifications/read-all
- POST /platform/notifications/broadcast

Tích hợp Inbox và các thông báo theo ManagerInboxPage.jsx và ManagerNotificationsPage.jsx.

Không giả lập hệ thống ticket hoặc phân công trường nếu chưa có API.

### 15.6. Manager Navigation

- Dashboard.
- Schools.
- Subscriptions.
- Payments.
- More.

More chứa Inbox, Notifications, Account Settings và các chức năng phù hợp.

## 16. SUPERADMIN — Toàn bộ chức năng

### 16.1. Platform Dashboard

API:

- GET /platform/me
- GET /platform/revenue
- GET /platform/transactions
- GET /platform/schools
- GET /platform/managers
- GET /platform/plans

Sử dụng đúng các query, bộ lọc và API được gọi trong PlatformRevenuePage.jsx.

Giao diện:

- Thống kê trường.
- Thống kê Manager.
- Doanh thu.
- Giao dịch.
- Hoàn tiền.
- Biểu đồ.
- Gói dịch vụ.
- Dòng tiền.
- Cảnh báo và thông báo.

Không tự tính doanh thu từ dữ liệu chưa đầy đủ hoặc chỉ từ một trang pagination.

### 16.2. Manager Management

API:

- GET /platform/managers
- POST /platform/managers
- PATCH /platform/managers/:userId
- PATCH /platform/managers/:userId/status
- DELETE /platform/managers/:userId

Giao diện:

- Danh sách.
- Tìm kiếm.
- Tạo tài khoản.
- Chỉnh sửa.
- Kích hoạt.
- Vô hiệu hóa.
- Xem thông tin.

### 16.3. Subscription Plans

API:

- GET /platform/plans
- POST /platform/plans
- PATCH /platform/plans/:planId
- DELETE /platform/plans/:planId

Form:

- id.
- name.
- description.
- price_monthly.
- price_yearly.
- student_limit.
- features.
- is_active nếu API cho phép cập nhật.

Tên field và validation phải giữ đúng SubscriptionPlansPage.jsx và Backend.

Gói dịch vụ được trình bày là gói sử dụng nền tảng AI hỗ trợ giảng dạy và học tập theo quy mô sinh viên.

Không thêm giới hạn lượt AI nếu Backend chưa thực thi.

Không dùng features để vô hiệu hóa các chức năng AI cốt lõi nếu Backend hiện không kiểm soát quyền theo feature.

### 16.4. Revenue và Transactions

API:

- GET /platform/revenue
- GET /platform/transactions

Hiển thị:

- Doanh thu tổng.
- Doanh thu theo kỳ.
- Giao dịch.
- Số tiền.
- Trạng thái.
- Phương thức thanh toán.
- Trường.
- Gói dịch vụ.
- Thông tin hoàn tiền.

Tái sử dụng logic thống kê và chart data transformation của Website khi tương thích Mobile.

### 16.5. Refund Management

API:

- GET /platform/refunds
- POST /platform/refunds/:id/approve
- POST /platform/refunds/:id/reject
- POST /platform/refunds/:id/execute

Giao diện:

- Chi tiết yêu cầu.
- Lý do.
- Số tiền.
- Trạng thái.
- Phê duyệt.
- Từ chối.
- Thực hiện hoàn tiền.

Không tự cập nhật giao dịch thành refunded khi Backend chưa xác nhận.

Mọi thao tác tài chính phải có confirmation, ngăn double-click và xử lý kết quả thực tế.

### 16.6. Platform Notifications

API:

- GET /platform/notifications
- POST /platform/notifications/broadcast
- PUT /platform/notifications/:id/read
- PUT /platform/notifications/read-all

Hỗ trợ chọn đối tượng nhận đúng enum Backend cho phép.

### 16.7. Audit Logs

API:

- GET /platform/audit-logs

Giao diện:

- Danh sách nhật ký.
- Người thực hiện.
- Hành động.
- Thời gian.
- Đối tượng.
- Metadata được phép xem.
- Bộ lọc.
- Chi tiết.

Không hiển thị token, secret hoặc dữ liệu nhạy cảm không cần thiết.

### 16.8. Superadmin Navigation

- Dashboard.
- Managers.
- Plans.
- Transactions.
- More.

More chứa Refunds, Notifications, Audit Logs, School Management nếu Web hiện hỗ trợ và Account Settings.

## 17. Public School Registration và PayOS

Phát triển đầy đủ luồng đăng ký trường hiện tại.

### API

| Method | Endpoint                                            |
| ------ | --------------------------------------------------- |
| GET    | /public/plans                                       |
| POST   | /public/registrations                               |
| GET    | /public/registrations/:id                           |
| POST   | /public/registrations/:id/resend-email-verification |
| POST   | /public/verify-school-email                         |
| POST   | /public/registrations/:id/checkout                  |
| POST   | /public/registrations/:id/resend-activation         |
| GET    | /public/school-admin-activation                     |
| POST   | /public/school-admin-activation                     |

Payload đăng ký theo Web:

- school_name.
- admin_email.
- plan_id.
- billing_cycle.
- terms_accepted.

Phải giữ đúng X-Registration-Token khi truy vấn hồ sơ, tạo checkout hoặc gửi lại email nếu API yêu cầu.

### Màn hình

- Select Plan.
- School Information.
- Terms Acceptance.
- Email Verification.
- Checkout.
- QR Payment.
- Payment Status.
- Account Activation.
- School Setup.

### Quy trình

1. Lấy gói từ Backend.
2. Người dùng chọn gói.
3. Nhập thông tin trường.
4. Chấp thuận điều khoản.
5. Tạo registration.
6. Xác thực email.
7. Tạo PayOS checkout.
8. Mở trang thanh toán hoặc hiển thị QR.
9. Kiểm tra trạng thái giao dịch.
10. Nhận email kích hoạt.
11. Thiết lập mật khẩu.
12. Đăng nhập School Admin.
13. Hoàn thành setup.

Khi thanh toán trên chính điện thoại, cung cấp nút mở checkout phù hợp thay vì chỉ hiển thị QR để người dùng tự quét.

Sử dụng Expo WebBrowser và deep linking khi Backend, Website hoặc PayOS configuration hỗ trợ.

Nếu Return URL hiện tại là Website, tiếp tục dùng URL đó và cho phép người dùng quay lại app để kiểm tra trạng thái.

Không tự ý thay đổi Backend Return URL.

Không tin query parameter từ URL trả về là bằng chứng giao dịch thành công.

Phải lấy trạng thái từ Backend trước khi hiển thị đã thanh toán hoặc kích hoạt quyền sử dụng.

## 18. Forum, Search và Notifications dùng chung

### Forum

API:

- GET /forum/schools
- GET /forum/stats/me
- GET /forum/posts
- GET /forum/posts/:id
- POST /forum/posts
- PATCH /forum/posts/:id
- DELETE /forum/posts/:id
- POST /forum/posts/:id/like
- POST /forum/posts/:id/comments
- DELETE /forum/comments/:commentId

Giao diện:

- Feed.
- Tìm kiếm.
- Lọc bài viết.
- Tạo bài.
- Xem chi tiết.
- Bình luận.
- Like.
- Chỉnh sửa hoặc xóa theo quyền.

Giữ nguyên school scope và quyền truy cập của Forum.

### Search

API:

GET /search

Phải đối chiếu query params và các loại kết quả theo search.service.js và SearchPage.jsx.

Không tự tạo kết quả tìm kiếm ngoài phạm vi trường.

### Notifications

API:

- GET /notifications
- GET /notifications/unread
- PUT /notifications/:id/read
- PUT /notifications/read-all
- GET /dashboards/notifications

Giao diện:

- Badge số thông báo chưa đọc.
- Notification Center.
- Lọc thông báo.
- Đánh dấu đã đọc.
- Điều hướng đến nội dung liên quan nếu route tương ứng tồn tại.

## 19. Socket.IO và đồng bộ dữ liệu

Đọc socket configuration trên Website và socket server hiện tại.

Kết nối Socket.IO theo đúng:

- URL.
- Authentication.
- schoolId hoặc tenant context.
- Event name.
- Event payload.

Không tự tạo tên event.

Khi nhận event:

- Invalidate query liên quan.
- Tải dữ liệu mới.
- Cập nhật badge.
- Hiển thị thông báo phù hợp.

Khi đổi trường hoặc logout phải disconnect socket cũ.

Khi app trở lại foreground phải kiểm tra lại kết nối và dữ liệu đã stale.

Không tuyên bố có remote push notification khi Backend chưa có chức năng đăng ký device token hoặc gửi push.

## 20. File Upload và Export

Phải chuyển đổi các xử lý file chỉ dành cho Web sang xử lý phù hợp React Native.

### Upload

- Chọn file bằng Document Picker.
- Lấy URI, tên, MIME type và size.
- Validate theo giới hạn Backend.
- Tạo Multipart FormData đúng field.
- Hiển thị tiến độ upload.
- Xử lý hủy hoặc thất bại.
- Không lưu file nhạy cảm lâu hơn cần thiết.

### Download

- Gọi endpoint với Authorization và X-School-Id khi cần.
- Lưu file vào thư mục cache hoặc thư mục ứng dụng.
- Xác định tên và định dạng file.
- Mở bằng viewer phù hợp.
- Chia sẻ bằng Expo Sharing.
- Xóa file cache nhạy cảm khi đổi tài khoản hoặc logout.

### Import Excel

- Chọn đúng định dạng file.
- Tải template nếu hệ thống có endpoint hoặc chức năng tương ứng.
- Upload đúng multipart field hoặc cấu trúc dữ liệu mà Backend nhận.
- Xem preview nếu API hỗ trợ.
- Xác nhận import.
- Hiển thị lỗi theo dòng nếu Backend trả về.
- Không tự sửa dữ liệu trong file để vượt qua validation.

## 21. Luồng SaaS mở rộng và hợp đồng

Luồng mở rộng đã trao đổi trước đó chỉ là nghiệp vụ hỗ trợ.

Nếu Backend chưa có API hoàn chỉnh cho:

- Hợp đồng riêng.
- Báo giá.
- Phân công Manager theo trường.
- Service Request.
- Tùy chỉnh biểu mẫu.
- Phụ lục hợp đồng.
- Nghiệm thu.

Thì không được xây dựng chúng thành chức năng giả có thể lưu dữ liệu hoặc xác nhận thanh toán.

Chỉ giữ đúng luồng Subscription, Registration, School Setup, Payment và Management hiện có.

Tạo ghi chú API_GAPS.md để tích hợp các chức năng mở rộng sau khi Backend thực sự hỗ trợ.

## 22. Bảo mật

- Lưu token bằng SecureStore.
- Không lưu mật khẩu.
- Không log token.
- Không log nội dung bài nộp nhạy cảm.
- Không lưu Database URL.
- Không nhúng AI Provider API Key.
- Không thay đổi role từ client.
- Không bỏ qua tenant scope.
- Không sử dụng cache chung giữa các trường.
- Không truy cập file qua URL không được cấp quyền.
- Không tin giá tiền hoặc trạng thái thanh toán từ client.
- Không tạo tài khoản test giả trong source code.
- Không hiển thị nội dung lỗi chứa secret.

Route guard chỉ hỗ trợ điều hướng. Backend vẫn là nơi quyết định quyền truy cập thực tế.

## 23. Quản lý Loading, Error và Mutation

Mọi màn hình cần có:

- Initial Loading.
- Refreshing.
- Empty State.
- Error State.
- Success State.

Mọi mutation quan trọng cần:

- Validate input.
- Disable button trong quá trình xử lý.
- Hiển thị lỗi Backend.
- Invalidate cache tương ứng.
- Xác minh kết quả sau mutation nếu cần.
- Không tự cập nhật thành công trước response.

Không dùng optimistic update cho thanh toán, hoàn tiền, kích hoạt tài khoản, nộp bài chính thức hoặc chấm điểm nếu chưa có cơ chế xử lý an toàn.

## 24. Responsive và Accessibility

- Hỗ trợ Android và iOS.
- Hỗ trợ điện thoại kích thước nhỏ và lớn.
- Hỗ trợ Safe Area.
- Hỗ trợ Keyboard Avoiding.
- Hỗ trợ Dynamic Text.
- Hỗ trợ accessibility labels.
- Button có vùng chạm đủ lớn.
- Không phụ thuộc hoàn toàn vào màu sắc để truyền đạt trạng thái.
- Không để nội dung bị che dưới Bottom Navigation.
- Dùng FlatList hoặc SectionList với danh sách dài.
- Hạn chế render lại toàn bộ màn hình.
- Có pagination hoặc tải thêm nếu Backend hỗ trợ.

## 25. Kiểm thử bắt buộc

### Authentication

- Đăng nhập đúng.
- Đăng nhập sai.
- Tài khoản bị khóa.
- Phiên hết hạn.
- First Login Change Password.
- Logout.
- Google Login khi cấu hình tương thích.

### Multi-tenant

- Tài khoản thuộc một trường.
- Tài khoản thuộc nhiều trường.
- Role khác nhau tại hai trường.
- Chuyển trường không còn dữ liệu trường cũ.
- Truy cập route sai role.
- API bị Backend từ chối do school scope.

### Luồng AI trọng tâm

- Lecturer tạo bài tập.
- Student xem bài tập.
- Student upload bài nháp.
- Student khai báo AI.
- Student thực hiện Sanity Check.
- Student nộp bài.
- Lecturer xem AI Audit.
- Lecturer yêu cầu AI Rubric.
- Lecturer chấm điểm.
- Student xem kết quả.
- Lecturer xem AI Class Advisor.
- Student xem chủ đề cần ôn tập.
- Student tạo Study Planner.
- Student hoàn thành bài luyện tập.
- Student xem AI Feedback.

### Flashcard

- Lecturer tạo deck.
- Thêm thẻ.
- Publish.
- Phân quyền lớp.
- Student học deck được cấp.
- Review.
- Test.
- Xem kết quả.

### School Admin

- Thêm sinh viên.
- Import Excel.
- Import vượt hạn mức.
- Quản lý giảng viên.
- Quản lý học kỳ.
- Quản lý môn.
- Quản lý lớp.
- Xuất báo cáo.

### Platform

- Superadmin tạo gói.
- Superadmin quản lý Manager.
- Manager xem trường và subscription.
- Manager gửi nhắc gia hạn.
- Superadmin quản lý giao dịch và hoàn tiền.

### Payment

- Đăng ký trường.
- Xác thực email.
- Tạo checkout.
- Giao dịch thành công.
- Giao dịch thất bại hoặc hủy.
- Kiểm tra trạng thái khi app quay lại foreground.
- Nâng cấp.
- Gia hạn.

Sử dụng môi trường và tài khoản kiểm thử được cấp. Không tự thực hiện thao tác tạo, xóa dữ liệu hoặc thanh toán trên môi trường production.

## 26. Thứ tự phát triển

### Phase 1 — Foundation

- Kiểm tra Expo project.
- Cài dependency tương thích.
- Design System.
- API Client.
- Auth Store.
- SecureStore.
- School Context.
- Role Guard.
- Navigation.
- Theme.
- Localization.

### Phase 2 — Student Core

- Dashboard.
- Classes.
- Assignments.
- Submission.
- AI Audit.
- Sanity Check.
- AI Chat.
- Flashcard.
- Study Planner.

### Phase 3 — Lecturer Core

- Dashboard.
- Classes.
- Assignments.
- Submission Review.
- Grading.
- Rubric.
- AI Class Advisor.
- Class Health.
- Flashcard Management.

### Phase 4 — Student/Lecturer Supporting Features

- Focus Room.
- Todo.
- Learning Streak.
- Projects.
- Forum.
- Materials.
- Search.
- Notifications.

### Phase 5 — School Admin

- Dashboard.
- Users.
- Departments.
- Semesters.
- Subjects.
- Classes.
- Import.
- Reports.
- Profile.
- Billing.

### Phase 6 — Platform

- Manager.
- Superadmin.
- Plans.
- Schools.
- Subscriptions.
- Transactions.
- Refunds.
- Audit Logs.
- Notifications.

### Phase 7 — Registration và Integration

- Public Registration.
- Email Verification.
- PayOS.
- Activation.
- Socket.IO.
- File Download.
- Deep Linking.

### Phase 8 — Final Quality Assurance

- TypeScript check.
- Lint.
- Android test.
- iOS test.
- API integration test.
- UI review.
- Dark Mode.
- Language.
- Multi-tenant regression.
- Feature parity.

Không dừng sau khi tạo một số màn hình Dashboard minh họa. Phải tiếp tục triển khai đầy đủ các chức năng theo kế hoạch trong phạm vi API hiện có.

Sau mỗi phase, cập nhật DEVELOPMENT_CHECKLIST.md.

## 27. Tiêu chí hoàn thành

Một chức năng chỉ được đánh dấu hoàn thành khi:

- Có màn hình hoạt động.
- Có route chính xác.
- Có API service thật.
- Có xử lý request và response.
- Có validation.
- Có Loading/Error/Empty State.
- Có phân quyền.
- Có xử lý tenant scope nếu cần.
- Có test hoặc kết quả kiểm thử.
- Không sử dụng dữ liệu giả.

Không đánh dấu hoàn thành nếu chỉ có giao diện.

Website và Mobile phải sử dụng chung Backend và Database.

Ví dụ:

- Student nộp bài trên Mobile, Lecturer xem được trên Website.
- Lecturer chấm điểm trên Website, Student tải lại kết quả trên Mobile.
- School Admin tạo lớp trên Mobile, dữ liệu xuất hiện trên Website.
- Superadmin cập nhật gói trên Website, Mobile lấy được gói mới.
- Flashcard được publish trên Website, Student sử dụng được trên Mobile.

Đồng bộ tức thời chỉ được yêu cầu ở nơi Backend có sự kiện realtime tương ứng; các dữ liệu khác đồng bộ bằng refetch, invalidation hoặc refresh.

## 28. Yêu cầu bàn giao

- Source code EDUX-MOBILE hoàn chỉnh.
- README.md.
- .env.example.
- API_INTEGRATION_MATRIX.md.
- FEATURE_PARITY.md.
- SCREEN_INVENTORY.md.
- DEVELOPMENT_CHECKLIST.md.
- API_GAPS.md.
- TEST_CASES.md.
- Hướng dẫn chạy Expo Go.
- Hướng dẫn Development Build nếu cần.
- Hướng dẫn build Android và iOS.
- Danh sách dependency.
- Kết quả kiểm thử thực tế.
- Danh sách chức năng chưa thể hoàn thành do giới hạn Backend hoặc môi trường.

Hãy bắt đầu bằng việc phân tích project Expo hiện tại, đối chiếu mã nguồn EDUX-FRONTEND và EDUX-BACKEND, sau đó trực tiếp triển khai source code trong EDUX-MOBILE theo từng phase.

Không chỉ trả về bản kế hoạch. Phải thực hiện tạo file, viết code, tích hợp API, chạy kiểm tra và sửa lỗi trong phạm vi Mobile.

Mục tiêu cuối cùng: xây dựng một EDUTRACK Mobile App chuyên nghiệp, có đầy đủ chức năng của 5 role, giữ nguyên toàn bộ nghiệp vụ Backend, dùng dữ liệu thực tế và tập trung vào giá trị cốt lõi AI-assisted Teaching and Learning.

# **Gợi ý bố cục Mobile App thực tế**

Tôi đề xuất thiết kế giao diện theo hướng này, tránh bê nguyên Dashboard của Web vào điện thoại.

**EDUTRACK**

STUDENT PORTAL

## **Xin chào, Châu!**

Hôm nay bạn muốn học gì?

Lộ trình học của bạn

# **Ngày 3 / 7**

Tiếp tục học tập

AI Chat

Flashcard

Focus

Smart Todo

**Bài tập sắp đến hạn**

Web Application

Assignment 03

Chưa nộp bài

Home

Class

AI

Learn

Me

Student Dashboard

**EDUTRACK**

LECTURER PORTAL

## **Tổng quan**

Hoạt động giảng dạy

## **4**

Lớp học

## **12**

Cần chấm

## **125**

Sinh viên

## **8**

Bài tập

AI Class Advisor

Tổng quan tiến độ và đề xuất cải thiện giảng dạy.

Xem phân tích

**Lớp phụ trách**

SE1901

Software Engineering

Home

Class

Grade

AI

Me

Lecturer Dashboard

AI Assistant

Trợ lý học tập EDUTRACK

Bạn cần hỗ trợ kiến thức gì hôm nay?

REST API là gì?

EDUTRACK AI

REST API là một cách xây dựng giao diện giao tiếp giữa các ứng dụng thông qua tài nguyên và các phương thức HTTP.

GET /api/classes

POST /api/assignments

Nhập câu hỏi...

AI Learning Assistant

Study Planner

Lộ trình cá nhân hóa

## **7-Day Study Plan**

Software Engineering

Ngày 1

Kiến thức nền tảng

Ngày 2

Ôn tập chủ đề

3

Ngày 3

Luyện tập kiến thức

4

Ngày 4

Củng cố nội dung

5

Ngày 5

Bài luyện tập

6

Ngày 6

Ôn tập tổng hợp

7

Ngày 7

Đánh giá kết quả

Personalized Study Planner

Các bố cục và số liệu trên chỉ minh họa thiết kế UI. Khi lập trình phải thay bằng dữ liệu thật từ API; chỉ hiện các điều khiển như đọc văn bản hoặc khóa ngày học nếu đã có logic hỗ trợ.

# **API quan trọng nhất cần tái sử dụng đúng**

Tôi đã kiểm tra được các endpoint trọng tâm sau từ mã nguồn hiện tại. Bạn cần đặc biệt yêu cầu Antigravity không tự đổi những API này.

| Chức năng          | API hiện tại                                              |
| ------------------ | --------------------------------------------------------- |
| Đăng nhập          | `POST /api/auth/login`                                    |
| Google Login       | `POST /api/auth/google`                                   |
| Danh sách trường   | `GET /api/schools/mine`                                   |
| Xác minh trường    | `GET /api/schools/context`                                |
| AI Chat            | `POST /api/ai-chat`                                       |
| Lưu khai báo AI    | `PATCH /api/submissions/:assignmentId/draft-declarations` |
| AI Sanity Check    | `POST /api/submissions/:assignmentId/sanity-check`        |
| Nộp bài            | `POST /api/submissions/:assignmentId/submit-final`        |
| AI Rubric          | `POST /api/submissions/:submissionId/ai-rubric`           |
| Chấm điểm          | `POST /api/grades`                                        |
| AI Class Advisor   | `GET /api/classes/:classId/ai-advisor`                    |
| Làm mới AI Advisor | `POST /api/classes/:classId/ai-advisor/refresh`           |
| Tạo Study Planner  | `POST /api/learning/study-plan/generate`                  |
| AI Study Insights  | `GET /api/learning/study-plan/ai-insights`                |
| Flashcard          | `GET /api/flashcards/decks`                               |
| Import sinh viên   | `POST /api/admin/users/import-list`                       |
| Quản lý gói        | `GET /api/platform/plans`                                 |
| Đăng ký trường     | `POST /api/public/registrations`                          |
| Thanh toán đăng ký | `POST /api/public/registrations/:id/checkout`             |

Nguồn đối chiếu:

- [Backend – app.js](https://github.com/EDUX-FA26/EDUX-BACKEND/blob/main/src/app.js?utm_source=chatgpt.com)
- [Backend – Submission Routes](https://github.com/EDUX-FA26/EDUX-BACKEND/blob/main/src/modules/submissions/submission.routes.js?utm_source=chatgpt.com)
- [Frontend – AppRoutes.jsx](https://github.com/EDUX-FA26/EDUX-FRONTEND/blob/main/src/routes/AppRoutes.jsx?utm_source=chatgpt.com)
- [Frontend – Toàn bộ API Services](https://github.com/EDUX-FA26/EDUX-FRONTEND/tree/main/src/services?utm_source=chatgpt.com)
- [Frontend – Axios Configuration](https://github.com/EDUX-FA26/EDUX-FRONTEND/blob/main/src/config/axios.config.js?utm_source=chatgpt.com)

# **Checklist theo dõi tiến độ code**

## **EDUX-MOBILE**

0/12 giai đoạn

# **0%**

**01. Foundation & Design System**

Expo, TypeScript, UI Components, Theme, Navigation

**02. Authentication**

Login, Google, SecureStore, Change Password

**03. Multi-tenant**

School Context, Role Guard, Tenant Cache

**04. Student Core**

Assignment, Submission, AI Audit, Sanity Check

**05. Student Learning**

AI Chat, Flashcard, Study Planner, AI Feedback

**06. Lecturer Core**

Grading, Rubric, AI Class Advisor, Class Health

**07. Learning Tools**

Focus, Todo, Streak, Projects, Forum

**08. School Admin**

Users, Academic, Import Excel, Reports, Billing

**09. Manager**

Schools, Subscriptions, Payments, Inbox

**10. Superadmin**

Plans, Managers, Revenue, Refunds, Logs

**11. Public Registration**

Email Verification, PayOS, Activation

**12. Final Integration & Testing**

Realtime, File, Android/iOS, Feature Parity

&#x20;Sao chép tiến độ

# **Giờ bạn thao tác như sau**

Trong Antigravity, mở thư mục:

```
D:\EDU-TRACK
```

Sau đó mở Agent, chọn chế độ lập trình và dán toàn bộ prompt trên.

Khi Agent cài dependency hoặc chạy lệnh, cần đảm bảo Terminal đang ở:

```
cd D:\EDU-TRACK\EDUX-MOBILE
```

Chạy ứng dụng để kiểm tra:

```
npx expo start --clear
```

Nếu cần kiểm tra lỗi dependency:

```
npx expo-doctor
```

**Lưu ý:** Tôi đã đối chiếu danh sách routes, các API service và những module nghiệp vụ quan trọng trên GitHub, nhưng chưa trực tiếp kiểm thử toàn bộ endpoint trên iPhone của bạn. Những phần Google Login, PayOS, upload/download file và các API chưa hỗ trợ Mobile cần được xác minh khi triển khai.

Điểm quan trọng nhất là yêu cầu Antigravity **làm hoàn chỉnh luồng Student nộp bài và khai báo AI → Lecturer đánh giá Rubric → Student nhận kết quả và tạo lộ trình học cá nhân hóa trước**, rồi mới mở rộng các role quản trị. Đây mới là giá trị cốt lõi của EDUTRACK.