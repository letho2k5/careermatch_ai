import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/career_guidance/roadmap_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('roadmap sends real target and task completion payloads', () async {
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
    final repo = RoadmapRepository(client);
    await repo.create(goalId: 'goal');
    expect(calls.last.data, {'careerGoalId': 'goal'});
    await repo.create(jobId: 'job');
    expect(calls.last.data, {'targetJobId': 'job'});
    await repo.task('roadmap', 'task', true);
    expect(calls.last.method, 'PATCH');
    expect(calls.last.path, 'students/me/roadmaps/roadmap/tasks/task');
    expect(calls.last.data, {'completed': true});
    await repo.progress('roadmap');
    expect(calls.last.path, 'students/me/roadmaps/roadmap/progress');
  });
}
