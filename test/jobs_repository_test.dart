import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/jobs/jobs_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('search and saved jobs use the server contract', () async {
    final calls = <RequestOptions>[];
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        if (request.path.endsWith('/related')) return jsonResponse(200, []);
        if (request.path.contains('saved-jobs/') && request.method != 'GET') {
          return jsonResponse(200, {'saved': request.method == 'POST'});
        }
        if (request.path.endsWith('/status')) {
          return jsonResponse(200, {'saved': true});
        }
        return jsonResponse(200, {
          'data': [],
          'total': 0,
          'page': 1,
          'limit': 20,
          'totalPages': 0,
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repo = JobsRepository(client);
    await repo.search(
      keyword: ' dart ',
      skillIds: ['a', 'b'],
      page: 2,
      sortBy: 'salaryMin',
    );
    await repo.detail('job-id');
    await repo.related('job-id');
    await repo.saved();
    expect(await repo.savedStatus('job-id'), isTrue);
    expect(await repo.setSaved('job-id', true), isTrue);
    expect(await repo.setSaved('job-id', false), isFalse);
    expect(calls.first.queryParameters['keyword'], 'dart');
    expect(calls.first.queryParameters['skillIds'], 'a,b');
    expect(calls.first.queryParameters['page'], 2);
    expect(calls.first.queryParameters['sortBy'], 'salaryMin');
    expect(
      calls.take(3).every((r) => !r.headers.containsKey('Authorization')),
      isTrue,
    );
    expect(
      calls.skip(3).every((r) => r.headers['Authorization'] == 'Bearer access'),
      isTrue,
    );
    expect(calls.last.method, 'DELETE');
  });
}
