import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/admin_jobs_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('moderation loads detail and sends decision with reason', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        return jsonResponse(200, <String, dynamic>{'id': 'job'});
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repo = AdminJobsRepository(client);
    expect((await repo.detail('job'))['id'], 'job');
    expect(calls.last.path, 'admin/jobs/job');
    await repo.decide('job', 'approve', 'Reviewed');
    expect(calls.last.path, 'admin/jobs/job/approve');
    expect(calls.last.method, 'POST');
    expect(calls.last.data, {'reason': 'Reviewed'});
    await expectLater(
      repo.decide('job', 'unknown', 'reason'),
      throwsArgumentError,
    );
  });
}
