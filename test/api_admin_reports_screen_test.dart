import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/screens/api_admin_reports_screen.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('report action requires note and refreshes server state', (
    tester,
  ) async {
    var status = 'OPEN';
    var updates = 0;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.method == 'PATCH') {
          updates++;
          status = (request.data as Map)['status'] as String;
        }
        return jsonResponse(200, {
          'category': 'SPAM',
          'targetType': 'JOB',
          'targetId': 'job',
          'reason': 'Report reason',
          'status': status,
          'resolutionNote': null,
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
          builder: (_, _) => const ApiAdminReportDetailScreen(id: 'report'),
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
    await tester.tap(find.text('Đã xử lý'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Xác nhận'));
    expect(updates, 0);
    await tester.enterText(find.byType(TextField), 'Reviewed evidence');
    await tester.tap(find.text('Xác nhận'));
    await tester.pumpAndSettle();
    expect(updates, 1);
    expect(find.text('Trạng thái: RESOLVED'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
}
