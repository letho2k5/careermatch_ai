import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/career_guidance/screens/api_roadmap_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('task update reloads progress returned by backend', (
    tester,
  ) async {
    var completed = false;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.method == 'PATCH') {
          completed = (request.data as Map)['completed'] as bool;
          return jsonResponse(200, {});
        }
        if (request.path.endsWith('/progress')) {
          return jsonResponse(200, {
            'completedTasks': completed ? 1 : 0,
            'totalTasks': 1,
            'percentage': completed ? 100 : 0,
          });
        }
        return jsonResponse(200, {
          'title': 'Roadmap',
          'resourceMappingsTruncated': false,
          'milestones': [
            {
              'title': 'Milestone',
              'tasks': [
                {
                  'id': 'task-id',
                  'title': 'Task',
                  'status': completed ? 'COMPLETED' : 'NOT_STARTED',
                  'learningResources': [],
                },
              ],
            },
          ],
        });
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: const MaterialApp(
          home: ApiRoadmapScreen(initialId: 'roadmap-id'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('0/1 nhiệm vụ'), findsOneWidget);
    await tester.tap(find.text('Task'));
    await tester.pumpAndSettle();
    expect(completed, isTrue);
    expect(find.textContaining('1/1 nhiệm vụ'), findsOneWidget);
  });
}
