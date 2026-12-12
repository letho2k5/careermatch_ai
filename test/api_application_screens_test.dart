import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/jobs/screens/api_application_screens.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('apply submits selected server CV before navigating', (
    tester,
  ) async {
    Map<String, dynamic>? submission;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'students/me/cvs') {
          return jsonResponse(200, [
            {'id': 'cv-1', 'name': 'resume.pdf', 'isDefault': true},
          ]);
        }
        submission = Map<String, dynamic>.from(request.data as Map);
        return jsonResponse(201, {'id': 'application-1'});
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => const ApiApplyScreen(jobId: 'job-1'),
        ),
        GoRoute(
          path: '/applications/:id',
          builder: (_, state) =>
              Scaffold(body: Text('Application ${state.pathParameters['id']}')),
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
    await tester.tap(find.text('resume.pdf'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Gửi hồ sơ'));
    await tester.tap(find.text('Gửi hồ sơ'));
    await tester.pumpAndSettle();
    expect(submission, {'jobId': 'job-1', 'cvId': 'cv-1'});
    expect(find.text('Application application-1'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
  testWidgets('withdraw requires confirmation and reloads server status', (
    tester,
  ) async {
    var status = 'SUBMITTED';
    var withdrawals = 0;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path.endsWith('/withdraw')) {
          withdrawals++;
          status = 'WITHDRAWN';
        }
        return jsonResponse(200, {
          'id': 'application',
          'status': status,
          'cv': {'name': 'cv.pdf'},
          'job': {
            'title': 'Developer',
            'company': {'displayName': 'Company'},
          },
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
          home: ApiApplicationDetailScreen(id: 'application'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Trạng thái: SUBMITTED'), findsOneWidget);
    await tester.tap(find.text('Rút hồ sơ'));
    await tester.pumpAndSettle();
    expect(withdrawals, 0);
    await tester.tap(find.widgetWithText(FilledButton, 'Rút hồ sơ').last);
    await tester.pumpAndSettle();
    expect(withdrawals, 1);
    expect(find.text('Trạng thái: WITHDRAWN'), findsOneWidget);
    expect(find.text('Rút hồ sơ'), findsNothing);
  });
}
