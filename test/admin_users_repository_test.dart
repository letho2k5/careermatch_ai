import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/admin_users_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('admin user filters and status update use backend contract', () async {
    final requests = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        requests.add(request);
        if (request.path.endsWith('/history')) return jsonResponse(200, []);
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
    final repo = AdminUsersRepository(client);
    await repo.list(page: 2, search: 'user', role: 'STUDENT', status: 'ACTIVE');
    expect(requests.last.queryParameters, {
      'page': 2,
      'limit': 20,
      'search': 'user',
      'role': 'STUDENT',
      'status': 'ACTIVE',
    });
    await repo.changeStatus('id', 'SUSPENDED', 'Policy violation');
    expect(requests.last.method, 'PATCH');
    expect(requests.last.path, 'admin/users/id/status');
    expect(requests.last.data, {
      'status': 'SUSPENDED',
      'reason': 'Policy violation',
    });
    await repo.history('id');
    expect(requests.last.path, 'admin/users/id/history');
  });
}
