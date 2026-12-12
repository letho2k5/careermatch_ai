import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/notifications/admin_api_notifications_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('notification read updates server state and unread count', (
    tester,
  ) async {
    var read = false;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path.endsWith('/read')) {
          read = true;
          return jsonResponse(200, {});
        }
        if (request.path.endsWith('/unread-count')) {
          return jsonResponse(200, {'count': read ? 0 : 1});
        }
        if (request.path.endsWith('/notice')) {
          return jsonResponse(200, {'title': 'Test notice', 'body': 'Message'});
        }
        return jsonResponse(200, {
          'data': [
            {
              'id': 'notice',
              'title': 'Test notice',
              'body': 'Message',
              'readAt': read ? '2026-01-01' : null,
            },
          ],
          'totalPages': 1,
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
          builder: (_, _) => const AdminApiNotificationsScreen(),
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
    expect(find.text('Chưa đọc: 1'), findsOneWidget);
    await tester.tap(find.text('Test notice'));
    await tester.pumpAndSettle();
    expect(read, isTrue);
    await tester.tap(find.text('Đóng'));
    await tester.pumpAndSettle();
    expect(find.text('Chưa đọc: 0'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });
}
