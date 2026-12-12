import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/jobs/screens/api_job_screens.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('job filters send supported backend parameters', (tester) async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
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
      tokenStore: MemoryStore(),
      dio: dio,
    );
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => const ApiJobResultsScreen(query: 'Dart'),
        ),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();
    expect(calls.last.queryParameters['keyword'], 'Dart');
    await tester.tap(find.text('Tất cả loại'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('INTERNSHIP').last);
    await tester.pumpAndSettle();
    expect(calls.last.queryParameters['employmentType'], 'INTERNSHIP');
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
  testWidgets('job detail loads real response and updates saved status', (
    tester,
  ) async {
    var saved = false;
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path.endsWith('/related')) {
          return jsonResponse(200, [
            {
              'id': 'job-2',
              'title': 'Related Engineer',
              'company': {'displayName': 'Example'},
            },
          ]);
        }
        if (request.path.endsWith('/status')) {
          return jsonResponse(200, {'saved': saved});
        }
        if (request.path.contains('saved-jobs/')) {
          saved = request.method == 'POST';
          return jsonResponse(200, {'saved': saved});
        }
        return jsonResponse(200, {
          'id': 'job-1',
          'title': 'Flutter Engineer',
          'location': 'Hà Nội',
          'company': {'displayName': 'Example'},
          'description': 'Build applications',
          'responsibilities': null,
          'qualifications': null,
          'requiredSkills': [
            {
              'skill': {'name': 'Dart'},
            },
          ],
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: const MaterialApp(home: ApiJobDetailScreen(id: 'job-1')),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Flutter Engineer'), findsOneWidget);
    expect(find.text('Dart'), findsOneWidget);
    expect(find.text('Related Engineer'), findsOneWidget);
    await tester.tap(find.byTooltip('Lưu việc làm'));
    await tester.pumpAndSettle();
    expect(saved, isTrue);
    expect(find.byTooltip('Bỏ lưu việc làm'), findsOneWidget);
  });
}
