import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/employer/screens/api_recruitment_screens.dart';
import 'package:careermatch_ai/features/employer/screens/api_job_form_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('employer job search sends the entered query', (tester) async {
    final queries = <String?>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        queries.add(request.queryParameters['search'] as String?);
        return jsonResponse(200, {'data': [], 'total': 0, 'limit': 20});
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
        GoRoute(path: '/', builder: (_, _) => const ApiEmployerJobsScreen()),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextField, 'Tìm tin tuyển dụng'),
      'Flutter',
    );
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pumpAndSettle();
    expect(queries.last, 'Flutter');
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
  testWidgets('employer changes candidate status only after confirmation', (
    tester,
  ) async {
    var status = 'SUBMITTED';
    var updates = 0;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path.endsWith('/history')) return jsonResponse(200, []);
        if (request.method == 'PATCH') {
          updates++;
          status = (request.data as Map)['status'] as String;
        }
        return jsonResponse(200, {
          'id': 'application',
          'status': status,
          'cv': null,
          'coverLetter': null,
          'job': {'title': 'Developer'},
          'studentProfile': {
            'university': 'University',
            'major': 'Software',
            'user': {'firstName': 'An', 'lastName': 'Nguyen'},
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
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) =>
              const ApiEmployerCandidateDetailScreen(id: 'application'),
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
    expect(find.text('Nguyen An'), findsOneWidget);
    await tester.tap(find.text('Chuyển sang UNDER_REVIEW'));
    await tester.pumpAndSettle();
    expect(updates, 0);
    await tester.tap(find.text('Xác nhận'));
    await tester.pumpAndSettle();
    expect(updates, 1);
    expect(find.textContaining('UNDER_REVIEW'), findsWidgets);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
  testWidgets('employer creates draft with backend fields', (tester) async {
    Map<String, dynamic>? submitted;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        submitted = Map<String, dynamic>.from(request.data as Map);
        return jsonResponse(201, {'id': 'new-job', 'status': 'DRAFT'});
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
        GoRoute(path: '/', builder: (_, _) => const ApiEmployerJobFormScreen()),
        GoRoute(
          path: '/employer/jobs/:id',
          builder: (_, state) =>
              Scaffold(body: Text('Job ${state.pathParameters['id']}')),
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
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Tên công việc'),
      'Backend Developer',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Mô tả'),
      'Develop APIs',
    );
    tester.testTextInput.hide();
    await tester.pumpAndSettle();
    final save = find.text('Lưu tin nháp');
    await tester.scrollUntilVisible(
      save,
      300,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(save);
    await tester.pumpAndSettle();
    await tester.tap(save);
    await tester.pumpAndSettle();
    expect(submitted?['title'], 'Backend Developer');
    expect(submitted?['description'], 'Develop APIs');
    expect(submitted?['employmentType'], 'INTERNSHIP');
    expect(find.text('Job new-job'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
  testWidgets('employer submits server draft for review', (tester) async {
    var status = 'DRAFT';
    var submissions = 0;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path.endsWith('/submit')) {
          submissions++;
          status = 'PENDING_REVIEW';
        }
        return jsonResponse(200, {
          'id': 'job',
          'title': 'Flutter Developer',
          'description': 'Build apps',
          'status': status,
          'requiredSkills': [],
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
    final router = GoRouter(
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => const ApiEmployerJobDetailScreen(id: 'job'),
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
    expect(find.text('Trạng thái: DRAFT'), findsOneWidget);
    await tester.ensureVisible(find.text('Gửi duyệt'));
    await tester.tap(find.text('Gửi duyệt'));
    await tester.pumpAndSettle();
    expect(submissions, 1);
    expect(find.text('Trạng thái: PENDING_REVIEW'), findsOneWidget);
    expect(find.text('Gửi duyệt'), findsNothing);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
}
