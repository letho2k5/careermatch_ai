import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/screens/api_admin_users_screen.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets(
    'account status changes only with a valid reason and backend response',
    (tester) async {
      var status = 'ACTIVE';
      var updates = 0;
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          if (request.path.endsWith('/history')) return jsonResponse(200, []);
          if (request.method == 'PATCH') {
            updates++;
            status = (request.data as Map)['status'] as String;
          }
          return jsonResponse(200, {
            'email': 'user@example.invalid',
            'role': 'STUDENT',
            'status': status,
            'firstName': 'An',
            'lastName': 'Nguyen',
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
            builder: (_, _) => const ApiAdminUserDetailScreen(id: 'user'),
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
      await tester.tap(find.text('Khóa tài khoản'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Xác nhận'));
      expect(updates, 0);
      await tester.enterText(find.byType(TextField), 'Policy reason');
      await tester.tap(find.text('Xác nhận'));
      await tester.pumpAndSettle();
      expect(updates, 1);
      expect(find.text('Trạng thái: SUSPENDED'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      router.dispose();
    },
  );
}
