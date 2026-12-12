import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/admin_reports_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('reports use backend query and update contract', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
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
    final repo = AdminReportsRepository(client);
    await repo.list(page: 2, status: 'OPEN');
    expect(calls.last.queryParameters, {
      'page': 2,
      'limit': 20,
      'status': 'OPEN',
    });
    await repo.update('report', 'RESOLVED', 'Reviewed evidence');
    expect(calls.last.path, 'admin/reports/report');
    expect(calls.last.method, 'PATCH');
    expect(calls.last.data, {
      'status': 'RESOLVED',
      'note': 'Reviewed evidence',
    });
  });
}
