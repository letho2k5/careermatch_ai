import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/auth/data/auth_session.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('education screen loads and saves the primary server record', (
    tester,
  ) async {
    var record = <String, dynamic>{
      'id': 'education-id',
      'institution': 'University',
      'degree': 'Bachelor',
      'major': 'Computing',
      'startMonth': '09/2024',
      'endMonth': '06/2028',
      'gpa': '3.5',
      'thesis': null,
      'showGpa': true,
      'isPrimary': true,
    };
    var patched = false;
    Map<String, dynamic>? history;
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'auth/me') {
          return jsonResponse(200, {
            'id': 'student',
            'email': 'student@example.invalid',
            'role': 'STUDENT',
          });
        }
        if (request.path == 'students/me/education' && request.method == 'GET') {
          final records = <Map<String, dynamic>>[record];
          if (history != null) records.add(history!);
          return jsonResponse(200, records);
        }
        if (request.path == 'students/me/education' &&
            request.method == 'POST') {
          history = {
            'id': 'history-id',
            'isPrimary': false,
            ...Map<String, dynamic>.from(request.data as Map),
          };
          return jsonResponse(201, history!);
        }
        if (request.path == 'students/me/education/history-id' &&
            request.method == 'PATCH') {
          history = {
            ...history!,
            ...Map<String, dynamic>.from(request.data as Map),
          };
          return jsonResponse(200, history!);
        }
        if (request.path == 'students/me/education/history-id' &&
            request.method == 'DELETE') {
          history = null;
          return jsonResponse(200, {});
        }
        if (request.path == 'students/me/education/education-id' &&
            request.method == 'PATCH') {
          patched = true;
          record = {
            ...record,
            ...Map<String, dynamic>.from(request.data as Map),
          };
          return jsonResponse(200, record);
        }
        if (request.path == 'students/me/skills') return jsonResponse(200, []);
        return jsonResponse(404, {'message': 'Not found'});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    final session = AuthSession(client, AuthRepository(client));
    await tester.runAsync(session.restore);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(client),
          authSessionProvider.overrideWithValue(session),
        ],
        child: Consumer(
          builder: (_, ref, _) {
            ref.read(authSessionProvider);
            return CareerMatchApp(router: appRouter);
          },
        ),
      ),
    );
    appRouter.go('/education');
    await tester.pumpAndSettle();
    expect(find.text('University'), findsOneWidget);
    await tester.enterText(
      find.widgetWithText(TextFormField, 'University'),
      'New University',
    );
    await tester.tap(find.text('Thêm mới'));
    await tester.pumpAndSettle();
    var dialogFields = find.descendant(
      of: find.byType(AlertDialog),
      matching: find.byType(TextField),
    );
    await tester.enterText(dialogFields.at(0), 'Previous school');
    await tester.enterText(dialogFields.at(1), 'Diploma');
    await tester.enterText(dialogFields.at(2), '2018–2022');
    await tester.tap(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.byType(FilledButton),
      ),
    );
    await tester.pumpAndSettle();
    expect(history?['institution'], 'Previous school');
    await tester.ensureVisible(find.byTooltip('Sửa học vấn'));
    await tester.tap(find.byTooltip('Sửa học vấn'));
    await tester.pumpAndSettle();
    dialogFields = find.descendant(
      of: find.byType(AlertDialog),
      matching: find.byType(TextField),
    );
    await tester.enterText(dialogFields.at(0), 'Edited school');
    await tester.tap(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.byType(FilledButton),
      ),
    );
    await tester.pumpAndSettle();
    expect(history?['institution'], 'Edited school');
    await tester.ensureVisible(find.byTooltip('Xóa học vấn'));
    await tester.tap(find.byTooltip('Xóa học vấn'));
    await tester.pumpAndSettle();
    expect(history, isNull);
    expect(find.text('New University'), findsOneWidget);
    final save = find.text('Lưu thông tin học vấn');
    await tester.ensureVisible(save);
    await tester.tap(save);
    await tester.pumpAndSettle();
    expect(patched, isTrue);
    expect(record['institution'], 'New University');
    await tester.pumpWidget(const SizedBox());
    session.dispose();
  });
}
