import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final notificationRepositoryProvider = Provider<NotificationRepository>(
  (ref) => NotificationRepository(ref.watch(apiClientProvider)),
);

class NotificationRepository {
  NotificationRepository(this.client);
  final ApiClient client;

  Future<Map<String, dynamic>> list({int page = 1, int limit = 20}) =>
      _request('notifications', query: {'page': page, 'limit': limit});

  Future<int> unreadCount() async {
    final count = (await _request('notifications/unread-count'))['count'];
    if (count is! int) throw const FormatException('Missing unread count');
    return count;
  }

  Future<Map<String, dynamic>> detail(String id) =>
      _request('notifications/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> markRead(String id) => _request(
    'notifications/${Uri.encodeComponent(id)}/read',
    method: 'PATCH',
  );
  Future<Map<String, dynamic>> markAllRead() =>
      _request('notifications/read-all', method: 'PATCH');
  Future<Map<String, dynamic>> delete(String id) =>
      _request('notifications/${Uri.encodeComponent(id)}', method: 'DELETE');

  Future<Map<String, dynamic>> _request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? query,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        method: method,
        query: query,
      )).data ??
      (throw const FormatException('Missing notification response'));
}
