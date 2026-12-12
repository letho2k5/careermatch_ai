import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/jobs/matching_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('matching preserves unknown score and sends pagination', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        return jsonResponse(200, {'matchingScore': null});
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repo = MatchingRepository(client);
    await repo.list(page: 2, limit: 10);
    expect(calls.last.path, 'students/me/job-matches');
    expect(calls.last.queryParameters, {'page': 2, 'limit': 10});
    final result = await repo.detail('job-id');
    expect(calls.last.path, 'students/me/job-matches/job-id');
    expect(result['matchingScore'], isNull);
    expect(calls.last.headers['Authorization'], 'Bearer access');
  });
}
