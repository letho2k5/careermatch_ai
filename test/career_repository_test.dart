import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/career_guidance/career_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('assessment saves actual IDs and goals use backend methods', () async {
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
    final repo = CareerRepository(client);
    await repo.start('assessment-id');
    expect(calls.last.data, {'assessmentId': 'assessment-id'});
    await repo.saveAnswers('attempt-id', [
      {'questionId': 'question-id', 'optionId': 'option-id'},
    ]);
    expect(calls.last.method, 'PUT');
    expect(
      calls.last.path,
      'students/me/career-assessments/attempt-id/answers',
    );
    expect(calls.last.data, {
      'answers': [
        {'questionId': 'question-id', 'optionId': 'option-id'},
      ],
    });
    await repo.submit('attempt-id');
    expect(calls.last.path, 'students/me/career-assessments/attempt-id/submit');
    await repo.updateGoal('goal-id', {'status': 'PAUSED'});
    expect(calls.last.method, 'PATCH');
    expect(calls.last.path, 'students/me/career-goals/goal-id');
  });
}
