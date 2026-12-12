import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/admin/screens/api_admin_dashboard_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('dashboard shows backend counts and range', (tester) async {
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'admin/dashboard');
        expect(request.headers['Authorization'], 'Bearer access');
        return jsonResponse(200, {
          'range': {
            'from': '2026-01-01',
            'to': '2026-01-31',
            'timezone': 'UTC',
          },
          'overview': {
            'users': 42,
            'companies': 3,
            'jobs': 5,
            'applications': 7,
          },
          'userRoles': [],
          'companyStatuses': [],
          'employerStatuses': [],
          'jobStatuses': [],
          'reportStatuses': [],
          'applicationStatuses': [],
          'trends': [],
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
        GoRoute(path: '/', builder: (_, _) => const ApiAdminDashboardScreen()),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('42'), findsOneWidget);
    expect(find.textContaining('2026-01-01'), findsOneWidget);
    expect(find.textContaining('UTC'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
}
