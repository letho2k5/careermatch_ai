import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/career_guidance/skill_gap_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test(
    'skill gap uses authenticated summary, job and goal endpoints',
    () async {
      final requests = <RequestOptions>[];
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          requests.add(request);
          return jsonResponse(200, {'skillCoverage': null});
        });
      final store = MemoryStore()
        ..value = const SessionTokens('access', 'refresh');
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      await client.restore();
      final repo = SkillGapRepository(client);
      expect((await repo.summary())['skillCoverage'], isNull);
      await repo.job('job');
      await repo.goal('goal');
      expect(requests.map((request) => request.path), [
        'students/me/skill-gap/summary',
        'students/me/skill-gap/jobs/job',
        'students/me/skill-gap/career-goals/goal',
      ]);
      expect(requests.last.headers['Authorization'], 'Bearer access');
    },
  );
}
