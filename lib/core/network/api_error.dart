import 'package:dio/dio.dart';

enum ApiErrorKind {
  validation,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  rateLimited,
  server,
  network,
  timeout,
  cancelled,
  invalidResponse,
  unknown,
}

class ApiError {
  const ApiError(this.kind, this.message);
  final ApiErrorKind kind;
  final String message;

  factory ApiError.fromException(Object error) {
    if (error is FormatException || error is TypeError) {
      return const ApiError(
        ApiErrorKind.invalidResponse,
        'Phản hồi không hợp lệ.',
      );
    }
    if (error is! DioException) {
      return const ApiError(ApiErrorKind.unknown, 'Đã xảy ra lỗi.');
    }
    final kind = switch (error.type) {
      DioExceptionType.connectionTimeout ||
      DioExceptionType.receiveTimeout ||
      DioExceptionType.sendTimeout => ApiErrorKind.timeout,
      DioExceptionType.connectionError => ApiErrorKind.network,
      DioExceptionType.cancel => ApiErrorKind.cancelled,
      _ => switch (error.response?.statusCode ?? 0) {
        400 => ApiErrorKind.validation,
        401 => ApiErrorKind.unauthorized,
        403 => ApiErrorKind.forbidden,
        404 => ApiErrorKind.notFound,
        409 => ApiErrorKind.conflict,
        429 => ApiErrorKind.rateLimited,
        >= 500 => ApiErrorKind.server,
        _ => ApiErrorKind.unknown,
      },
    };
    final body = error.response?.data;
    final details = body is Map ? body['message'] : null;
    final message = kind != ApiErrorKind.server && details is String
        ? details
        : kind != ApiErrorKind.server &&
              details is List &&
              details.every((item) => item is String)
        ? details.join('\n')
        : 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
    return ApiError(kind, message);
  }
}
