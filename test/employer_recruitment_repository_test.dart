import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/employer/employer_recruitment_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('employer recruitment uses owned-resource routes', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        if (request.path.endsWith('/history')) return jsonResponse(200, []);
        if (request.path.endsWith('/download')) {
          return ResponseBody.fromBytes([1, 2], 200);
        }
        return jsonResponse(200, {'id': 'server-id', 'status': 'DRAFT'});
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repo = EmployerRecruitmentRepository(client);
    await repo.jobs(page: 2);
    await repo.createJob({'title': 'Developer'});
    await repo.submitJob('job');
    await repo.candidates(jobId: 'job');
    await repo.updateCandidate('application', 'UNDER_REVIEW');
    await repo.candidateHistory('application');
    expect(await repo.downloadCandidateCv('application'), [1, 2]);
    expect(calls[0].queryParameters['page'], 2);
    expect(calls[2].path, 'employers/me/jobs/job/submit');
    expect(calls[3].path, 'employers/me/jobs/job/applications');
    expect(calls[4].data, {'status': 'UNDER_REVIEW'});
    expect(
      calls.every((r) => r.headers['Authorization'] == 'Bearer access'),
      isTrue,
    );
  });
}
