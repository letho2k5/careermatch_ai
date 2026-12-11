import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/auth/screens/auth_screens.dart';
import 'package:careermatch_ai/features/student_home/student_app_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:dio/dio.dart';

import 'api_client_test.dart' show MemoryStore, FakeAdapter, jsonResponse;

void main() {
  test('the router declares 100 unique screen paths and names', () {
    final screens = appRouter.configuration.routes
        .whereType<GoRoute>()
        .where((route) => route.path != '/')
        .toList();
    final paths = screens.map((route) => route.path).toSet();
    final names = screens.map((route) => route.name).toSet();

    expect(screens, hasLength(100));
    expect(paths, hasLength(100));
    expect(names, hasLength(100));
  });

  testWidgets('all ten named routes build their expected screen', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    const routes = <String, String>{
      '/welcome': 'Định hình tương lai nghề nghiệp của bạn',
      '/onboarding-one': 'Khám phá việc làm phù hợp thực tế',
      '/onboarding-two': 'Nhận diện khoảng trống & lộ trình kỹ năng',
      '/choose-role': 'Chọn vai trò của bạn',
      '/student-signup': 'Tạo tài khoản sinh viên',
      '/email-verification': 'Xác thực email của bạn',
      '/student-login': 'Chào mừng trở lại! 👋',
      '/forgot-password': 'Quên mật khẩu?',
      '/reset-password': 'Thiết lập mật khẩu mới',
    };
    appRouter.go('/splash');
    await tester.pump();
    expect(find.byType(CircularProgressIndicator), findsOneWidget);

    for (final entry in routes.entries) {
      appRouter.go(entry.key);
      await tester.pumpAndSettle();
      expect(find.text(entry.value), findsOneWidget, reason: entry.key);
    }
  });

  testWidgets('welcome start enters onboarding and onboarding advances', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    appRouter.go('/welcome');
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Bắt đầu ngay  →'));
    await tester.tap(find.text('Bắt đầu ngay  →'));
    await tester.pumpAndSettle();
    expect(find.text('Khám phá việc làm phù hợp thực tế'), findsOneWidget);
    await tester.ensureVisible(find.text('Tiếp tục'));
    await tester.tap(find.text('Tiếp tục'));
    await tester.pumpAndSettle();
    expect(
      find.text('Nhận diện khoảng trống & lộ trình kỹ năng'),
      findsOneWidget,
    );
  });

  testWidgets('unknown routes show the router error screen', (tester) async {
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    appRouter.go('/not-a-real-route');
    await tester.pumpAndSettle();
    expect(find.textContaining('/not-a-real-route'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('verified student login routes to the student home', (
    tester,
  ) async {
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'auth/login') {
          return jsonResponse(200, {
            'accessToken': 'test-access',
            'refreshToken': 'test-refresh',
          });
        }
        expect(request.path, 'auth/me');
        expect(request.headers['Authorization'], 'Bearer test-access');
        return jsonResponse(200, {
          'id': 'test-id',
          'email': 'student@example.edu',
          'role': 'STUDENT',
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: MemoryStore(),
      dio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: CareerMatchApp(router: appRouter),
      ),
    );
    appRouter.go('/student-login');
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).first,
      'student@example.edu',
    );
    await tester.enterText(find.byType(TextFormField).last, 'demo-password');
    final loginButton = find.byType(FilledButton).first;
    await tester.ensureVisible(loginButton);
    await tester.tap(loginButton);
    await tester.pumpAndSettle();
    expect(find.byType(StudentAppShell), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('signup validates required student information', (tester) async {
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    appRouter.go('/student-signup');
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byType(FilledButton).first);
    await tester.tap(find.byType(FilledButton).first);
    await tester.pumpAndSettle();
    expect(find.text('Nhập họ và tên'), findsOneWidget);
    expect(find.text('Nhập email hợp lệ'), findsOneWidget);
  });

  testWidgets('invalid login remains on login screen', (tester) async {
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter(
        (_) async => jsonResponse(401, {'message': 'Invalid credentials'}),
      );
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: MemoryStore(),
      dio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: CareerMatchApp(router: appRouter),
      ),
    );
    appRouter.go('/student-login');
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).first,
      'student@example.edu',
    );
    await tester.enterText(find.byType(TextFormField).last, 'wrong');
    await tester.ensureVisible(find.byType(FilledButton).first);
    await tester.tap(find.byType(FilledButton).first);
    await tester.pumpAndSettle();
    expect(find.text('Invalid credentials'), findsOneWidget);
    expect(find.byType(StudentAppShell), findsNothing);
  });

  testWidgets('verification sends token to backend before opening login', (
    tester,
  ) async {
    final token = List.filled(43, 'a').join();
    var verified = false;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'auth/verify-email');
        expect((request.data as Map)['token'], token);
        verified = true;
        return jsonResponse(200, {'status': 'email_verified'});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: MemoryStore(),
      dio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: CareerMatchApp(router: appRouter),
      ),
    );
    appRouter.go('/email-verification', extra: 'student@example.edu');
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first, token);
    final submit = find.text('Xác thực & Tiếp tục');
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(verified, isTrue);
    expect(find.byType(StudentLoginScreen), findsOneWidget);
  });

  testWidgets('registration submits student DTO before verification', (
    tester,
  ) async {
    var submitted = false;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'auth/register');
        final data = request.data as Map;
        expect(data['email'], 'student@example.edu');
        expect(data['role'], 'STUDENT');
        expect(data['password'], 'TestPassword1!');
        submitted = true;
        return jsonResponse(201, {'id': 'test'});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: MemoryStore(),
      dio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: CareerMatchApp(router: appRouter),
      ),
    );
    appRouter.go('/student-signup');
    await tester.pumpAndSettle();
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Sinh viên');
    await tester.enterText(fields.at(1), 'student@example.edu');
    await tester.enterText(fields.at(2), 'TestPassword1!');
    await tester.enterText(fields.at(3), 'TestPassword1!');
    await tester.ensureVisible(find.byType(CheckboxListTile));
    await tester.tap(find.byType(CheckboxListTile));
    await tester.ensureVisible(find.text('Tạo tài khoản').last);
    await tester.tap(find.text('Tạo tài khoản').last);
    await tester.pumpAndSettle();
    expect(submitted, isTrue);
    expect(find.byType(EmailVerificationScreen), findsOneWidget);
  });

  testWidgets('password reset submits token and password to backend', (
    tester,
  ) async {
    final token = List.filled(43, 'b').join();
    var updated = false;
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'auth/reset-password');
        final data = request.data as Map;
        expect(data['token'], token);
        expect(data['password'], 'TestPassword1!');
        updated = true;
        return jsonResponse(200, {'status': 'password_reset'});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: MemoryStore(),
      dio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: CareerMatchApp(router: appRouter),
      ),
    );
    appRouter.go('/reset-password');
    await tester.pumpAndSettle();
    final fields = find.byType(TextFormField);
    await tester.ensureVisible(fields.at(0));
    await tester.enterText(fields.at(0), token);
    await tester.ensureVisible(fields.at(1));
    await tester.enterText(fields.at(1), 'TestPassword1!');
    await tester.ensureVisible(fields.at(2));
    await tester.enterText(fields.at(2), 'TestPassword1!');
    await tester.ensureVisible(find.text('Cập nhật mật khẩu'));
    await tester.tap(find.text('Cập nhật mật khẩu'));
    await tester.pumpAndSettle();
    expect(updated, isTrue);
    expect(find.byType(StudentLoginScreen), findsOneWidget);
  });
}
