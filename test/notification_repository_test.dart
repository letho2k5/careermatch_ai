import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/notifications/notification_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('notification operations use authenticated backend routes', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        if (request.path.endsWith('unread-count')) {
          return jsonResponse(200, {'count': 3});
        }
        return jsonResponse(200, <String, dynamic>{});
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repo = NotificationRepository(client);
    await repo.list(page: 2);
    expect(calls.last.queryParameters['page'], 2);
    expect(await repo.unreadCount(), 3);
    await repo.detail('id');
    expect(calls.last.path, 'notifications/id');
    await repo.markRead('id');
    expect(calls.last.method, 'PATCH');
    expect(calls.last.path, 'notifications/id/read');
    await repo.markAllRead();
    expect(calls.last.path, 'notifications/read-all');
    await repo.delete('id');
    expect(calls.last.method, 'DELETE');
    expect(calls.last.headers['Authorization'], 'Bearer access');
  });
}
