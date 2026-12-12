import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/jobs/application_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('applications use authenticated routes and server results', () async {
    final calls = <RequestOptions>[];
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        if (request.path.endsWith('/history')) return jsonResponse(200, []);
        return jsonResponse(200, {'id': 'application', 'status': 'SUBMITTED'});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repository = ApplicationRepository(client);
    await repository.list(page: 2, status: 'SUBMITTED');
    await repository.detail('application');
    await repository.history('application');
    await repository.submit(jobId: 'job', cvId: 'cv', coverLetter: 'Hello');
    await repository.withdraw('application');
    expect(calls[0].queryParameters['page'], 2);
    expect(calls[0].queryParameters['status'], 'SUBMITTED');
    expect(calls[2].path, 'students/me/applications/application/history');
    expect(calls[3].data, {
      'jobId': 'job',
      'cvId': 'cv',
      'coverLetter': 'Hello',
    });
    expect(calls[4].path, 'students/me/applications/application/withdraw');
    expect(calls.skip(3).every((r) => r.method == 'POST'), isTrue);
    expect(
      calls.every((r) => r.headers['Authorization'] == 'Bearer access'),
      isTrue,
    );
  });
}
