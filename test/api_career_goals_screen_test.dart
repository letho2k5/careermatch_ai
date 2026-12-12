import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/career_guidance/screens/api_career_goals_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('creates a goal with the selected backend category', (
    tester,
  ) async {
    final goals = <Map<String, dynamic>>[];
    Map<String, dynamic>? posted;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'career-categories') {
          return jsonResponse(200, [
            {'id': 'category-id', 'name': 'Technology'},
          ]);
        }
        if (request.method == 'POST') {
          posted = Map<String, dynamic>.from(request.data as Map);
          goals.add({'id': 'goal-id', ...posted!, 'status': 'ACTIVE'});
          return jsonResponse(201, goals.last);
        }
        return jsonResponse(200, goals);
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
        GoRoute(path: '/', builder: (_, _) => const ApiCareerGoalsScreen()),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tạo mục tiêu'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Tên mục tiêu'),
      'Kỹ sư phần mềm',
    );
    await tester.tap(find.text('Danh mục nghề nghiệp'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Technology').last);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Lưu'));
    await tester.pumpAndSettle();
    expect(posted?['categoryId'], 'category-id');
    expect(posted?['title'], 'Kỹ sư phần mềm');
    expect(find.text('Kỹ sư phần mềm'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
}
