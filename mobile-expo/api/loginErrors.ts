type LoginFailure = { kind?: string; code?: string; status?: number };

/** Do not display raw response messages, credentials or token values. */
export function loginErrorMessage(error: unknown): string {
  const failure: LoginFailure = typeof error === 'object' && error !== null ? error : {};
  if (failure.kind === 'configuration') return 'Ứng dụng chưa có cấu hình địa chỉ API phù hợp. Hãy tải lại Expo sau khi cấu hình.';
  if (failure.kind === 'network' || failure.kind === 'timeout') return 'Ứng dụng không kết nối được máy chủ. Kiểm tra Wi-Fi và tải lại Expo Go.';
  if (failure.code === 'INVALID_CREDENTIALS') return 'Email hoặc mật khẩu không đúng. Hãy dùng tài khoản Web đã được tạo thật.';
  if (failure.code === 'EMAIL_NOT_VERIFIED') return 'Email chưa được xác minh trên Web. Hãy xác minh email trước khi đăng nhập.';
  if (failure.code === 'ACCOUNT_SUSPENDED') return 'Tài khoản đang bị tạm khóa. Hãy liên hệ quản trị viên.';
  if (failure.code === 'VALIDATION_ERROR') return 'Thông tin chưa đúng định dạng. Backend yêu cầu mật khẩu từ 12 đến 128 ký tự.';
  if (failure.code === 'RATE_LIMITED' || failure.status === 429) return 'Đã thử quá nhiều lần. Hãy đợi một lúc trước khi thử lại.';
  if (failure.status && failure.status >= 500) return 'Máy chủ đang gặp lỗi. Hãy thử lại sau.';
  return 'Không thể hoàn tất đăng nhập hoặc lưu phiên. Hãy thử lại và kiểm tra kết nối.';
}
