import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/admin/screens/api_verification_screens.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('company approval requires a reason and waits for backend', (
    tester,
  ) async {
    var status = 'PENDING';
    var decisions = 0;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.method == 'POST') {
          decisions++;
          status = 'VERIFIED';
        }
        return jsonResponse(200, {
          'displayName': 'Example',
          'verificationStatus': status,
          'legalName': null,
          'businessNumber': null,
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
        child: const MaterialApp(home: ApiVerificationDetail(id: 'company')),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Phê duyệt'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Xác nhận'));
    expect(decisions, 0);
    await tester.enterText(find.byType(TextField), 'Verified documents');
    await tester.tap(find.text('Xác nhận'));
    await tester.pumpAndSettle();
    expect(decisions, 1);
    expect(find.text('Trạng thái: VERIFIED'), findsOneWidget);
  });
}
