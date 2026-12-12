import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/auth/data/auth_session.dart';
import 'package:careermatch_ai/features/notifications/notification_bell.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  for (final role in [AccountRole.student, AccountRole.employer]) {
    testWidgets('$role notification bell opens own backend inbox', (
      tester,
    ) async {
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          if (request.path.endsWith('unread-count')) {
            return jsonResponse(200, {'count': 2});
          }
          return jsonResponse(200, {'data': [], 'totalPages': 0});
        });
      final store = MemoryStore()
        ..value = const SessionTokens('access', 'refresh');
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      await client.restore();
      final session = AuthSession(client, AuthRepository(client))
        ..phase = SessionPhase.signedIn
        ..account = CurrentAccount(
          id: 'id',
          email: 'a@example.invalid',
          role: role,
        );
      final container = ProviderContainer(
        overrides: [
          apiClientProvider.overrideWithValue(client),
          authSessionProvider.overrideWithValue(session),
        ],
      );
      container.read(authSessionProvider);
      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: MaterialApp(
            home: Scaffold(
              appBar: AppBar(actions: [NotificationBell(onUnavailable: () {})]),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('2'), findsOneWidget);
      await tester.tap(find.byTooltip('Thông báo'));
      await tester.pumpAndSettle();
      expect(find.text('Không có thông báo.'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      container.dispose();
      session.dispose();
    });
  }
}
