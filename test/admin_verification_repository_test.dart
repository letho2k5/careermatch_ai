import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/admin_verification_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('verification uses separate employer and company endpoints', () async {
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
    final repo = AdminVerificationRepository(client);
    await repo.list(employers: true, status: 'PENDING');
    expect(calls.last.path, 'admin/employers');
    expect(calls.last.queryParameters['status'], 'PENDING');
    await repo.decide(
      employers: true,
      id: 'employer',
      approve: true,
      reason: 'Verified documents',
    );
    expect(calls.last.path, 'admin/employers/employer/verify');
    expect(calls.last.data, {'reason': 'Verified documents'});
    await repo.decide(
      employers: false,
      id: 'company',
      approve: false,
      reason: 'Missing information',
    );
    expect(calls.last.path, 'admin/companies/company/reject');
    expect(calls.last.method, 'POST');
  });
}
