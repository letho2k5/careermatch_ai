import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/reports/my_reports_screen.dart';
import 'package:careermatch_ai/features/reports/report_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('reports repository uses owned list and real target ID', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        return jsonResponse(200, <String, dynamic>{});
      });
    final store = MemoryStore()..value = const SessionTokens('a', 'r');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repository = ReportRepository(client);
    await repository.mine(2);
    expect(calls.last.path, 'reports/mine');
    expect(calls.last.queryParameters, {'page': 2, 'limit': 20});
    await repository.create(
      targetType: 'JOB',
      targetId: 'real-id',
      category: 'FRAUD',
      reason: 'Invalid job posting',
    );
    expect(calls.last.method, 'POST');
    expect(calls.last.path, 'reports');
    expect(calls.last.data, {
      'targetType': 'JOB',
      'targetId': 'real-id',
      'category': 'FRAUD',
      'reason': 'Invalid job posting',
    });
  });

  testWidgets(
    'report submission validates and never reports success on API failure',
    (tester) async {
      var calls = 0;
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          calls++;
          return jsonResponse(500, {'message': 'failed'});
        });
      final store = MemoryStore()..value = const SessionTokens('a', 'r');
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      await client.restore();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [apiClientProvider.overrideWithValue(client)],
          child: const MaterialApp(home: ReportJobScreen(jobId: 'real-id')),
        ),
      );
      await tester.tap(find.text('Gửi báo cáo'));
      await tester.pump();
      expect(calls, 0);
      expect(find.text('Nhập lý do từ 10 đến 1000 ký tự.'), findsOneWidget);
      await tester.enterText(
        find.byType(TextField),
        'A sufficiently long reason',
      );
      await tester.tap(find.text('Gửi báo cáo'));
      await tester.pumpAndSettle();
      expect(calls, 1);
      expect(
        find.text('Không gửi được báo cáo. Vui lòng thử lại.'),
        findsOneWidget,
      );
      expect(find.text('Đã gửi báo cáo.'), findsNothing);
    },
  );

  testWidgets('my reports shows the owned server record and detail', (
    tester,
  ) async {
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'reports/mine');
        return jsonResponse(200, {
          'data': [
            {
              'id': 'owned-report',
              'targetType': 'JOB',
              'targetId': 'job-id',
              'category': 'FRAUD',
              'status': 'OPEN',
              'reason': 'Actual report reason',
              'createdAt': '2026-12-12T00:00:00Z',
            },
          ],
          'total': 1,
          'page': 1,
          'limit': 20,
        });
      });
    final store = MemoryStore()..value = const SessionTokens('a', 'r');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: const MaterialApp(home: MyReportsScreen()),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('FRAUD · JOB'));
    await tester.pumpAndSettle();
    expect(find.textContaining('owned-report'), findsOneWidget);
    expect(find.textContaining('Actual report reason'), findsWidgets);
  });
}
