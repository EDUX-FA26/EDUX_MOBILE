import { isAxiosError } from 'axios';

type Translate = (vi: string, en: string) => string;

export function describeApiError(error: unknown, copy: Translate) {
  const result = isAxiosError<{ code?: string; message?: string; errors?: { message?: string }[] }>(error) ? error.response : undefined;
  const code = result?.data?.code ?? (error instanceof Error && 'code' in error ? error.code : undefined);
  const status = result?.status;
  if (code === 'ERR_NETWORK' || code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
    return { title: copy('Không kết nối được với EDUX', 'Could not connect to EDUX'),
      message: copy('Kiểm tra Wi-Fi và thử lại. Nếu đang chạy Backend trên máy tính, điện thoại cần truy cập được địa chỉ API của máy đó.',
        'Check Wi-Fi and try again. If the Backend runs on your computer, make sure your phone can reach its API address.'), retryable: true };
  }
  if (code === 'UNEXPECTED_API_RESPONSE') {
    return { title: copy('Địa chỉ API chưa đúng', 'Incorrect API address'),
      message: copy('Kiểm tra cấu hình địa chỉ Backend EDUX rồi mở lại ứng dụng.', 'Check the EDUX Backend address and reopen the app.'), retryable: false };
  }
  if (code === 'FILE_STORAGE_LOCAL_ONLY') {
    return { title: copy('Thiết bị chưa truy cập được kho tệp', 'File storage is unreachable'),
      message: copy('Liên kết tải đang dùng địa chỉ nội bộ của máy chủ. Liên hệ quản trị viên để kiểm tra cấu hình kho tệp.', 'The download link uses a server-local address. Ask an administrator to check file storage configuration.'), retryable: false };
  }
  if (code === 'SCHOOL_CONTEXT_REQUIRED' || code === 'SCHOOL_ACCESS_DENIED') {
    return { title: copy('Cần kiểm tra cơ sở đang chọn', 'Check the selected campus'),
      message: copy('Chọn lại cơ sở từ menu tài khoản hoặc liên hệ quản trị viên để kiểm tra quyền.', 'Select the campus again from your account menu or ask an administrator to check your access.'), retryable: false };
  }
  if (code === 'SCHOOL_LOCKED' || code === 'SCHOOL_SUSPENDED') {
    return { title: copy('Cơ sở đang tạm khóa', 'Campus temporarily unavailable'),
      message: copy('Liên hệ quản trị viên cơ sở để kiểm tra trạng thái dịch vụ.', 'Contact the campus administrator to check its service status.'), retryable: false };
  }
  if (status === 401) {
    return { title: copy('Cần đăng nhập lại', 'Sign-in required'),
      message: copy('Mở lại phiên đăng nhập rồi thực hiện lại thao tác.', 'Sign in again and retry the action.'), retryable: false };
  }
  if (status === 403) {
    return { title: copy('Tài khoản chưa có quyền', 'Access denied'),
      message: copy('Kiểm tra vai trò và cơ sở đang chọn để truy cập nội dung này.', 'Check your role and selected campus to access this content.'), retryable: false };
  }
  if (status === 404) {
    return { title: copy('Không tìm thấy nội dung', 'Content not found'),
      message: copy('Quay lại danh sách rồi chọn mục cần mở.', 'Go back to the list and select the item again.'), retryable: false };
  }
  if (status && status >= 500) {
    return { title: copy('EDUX chưa xử lý được yêu cầu', 'EDUX could not complete the request'),
      message: copy('Vui lòng thử lại sau ít phút.', 'Try again in a moment.'), retryable: true };
  }
  const details = result?.data?.errors?.[0]?.message ?? result?.data?.message ?? (error instanceof Error ? error.message : undefined);
  return { title: copy('Có lỗi xảy ra', 'Something went wrong'), message: details, retryable: true };
}
