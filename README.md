# EDUX Mobile

Ứng dụng Expo dành cho Student, Lecturer, School Admin, Manager và Superadmin. Xem [mobile.md](mobile.md) để đối chiếu yêu cầu và [tiến độ](docs/DEVELOPMENT_CHECKLIST.md) để biết các luồng đang có.

## Kết nối backend khi phát triển

Chạy EDUX-BACKEND theo cấu hình hiện có của dự án. Mở PowerShell ở thư mục `EDUX-MOBILE` và chạy

```powershell
npm ci
Copy-Item .env.example .env
```

Bỏ qua `Copy-Item` nếu bạn đã có `.env`. Sửa `EXPO_PUBLIC_API_URL` thành địa chỉ backend mà thiết bị truy cập được, có hậu tố `/api`. Ví dụ với backend chạy trên máy phát triển ở cổng 5000

- Expo Web trên cùng máy dùng `http://localhost:5000/api`.
- Android Emulator mặc định của Android Studio dùng `http://10.0.2.2:5000/api`.
- Điện thoại kết nối Wi-Fi cùng máy dùng IP LAN của máy chạy backend, ví dụ `http://192.168.1.100:5000/api`.

Kiểm tra `/health` trên địa chỉ backend, rồi chạy `npx expo start --clear`. `EXPO_PUBLIC_SOCKET_URL` có thể để trống nếu Socket.IO cùng host với API. Điền Google OAuth client ID phù hợp nếu cần đăng nhập Google trên thiết bị.

## Cấu hình APK trên EAS

Trong Expo Dashboard, thêm `EXPO_PUBLIC_API_URL` vào môi trường của profile dùng để build, ví dụ `preview` khi tạo APK nội bộ. Dùng địa chỉ HTTPS mà thiết bị có thể truy cập nếu phát hành APK ngoài Wi-Fi phát triển. Thêm `EXPO_PUBLIC_SOCKET_URL` nếu Socket.IO dùng địa chỉ khác. Các khóa dịch vụ và mật khẩu thuộc cấu hình của EDUX-BACKEND.

Sau khi đặt biến, chạy `npx eas-cli@latest build --platform android --profile preview` để tạo APK mới. EAS sẽ dừng sớm nếu URL API bị thiếu hoặc sai định dạng.

Nếu Backend chỉ chạy trên máy Windows và bạn cần APK cho Android Emulator, dùng profile `preview-emulator`. APK này hiển thị tên **EDUX Emulator** và gọi Backend local qua `10.0.2.2:5000`.

```powershell
npx eas-cli@latest build --platform android --profile preview-emulator
```

## Kiểm tra

```powershell
npm run typecheck
npm test
npm run lint
```

- [Màn hình và điều hướng](docs/SCREEN_INVENTORY.md)
- [Hợp đồng API](docs/API_INTEGRATION_MATRIX.md)
- [Giới hạn backend](docs/API_GAPS.md)
- [Kịch bản kiểm thử](docs/TEST_CASES.md)
