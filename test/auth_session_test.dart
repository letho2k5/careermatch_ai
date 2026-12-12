import 'dart:async';

import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/auth/data/auth_session.dart';
import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show MemoryStore, FakeAdapter, jsonResponse;

void main() {
  test(
    'authenticated student legacy application routes use server flow',
    () async {
      final store = MemoryStore()
        ..value = const SessionTokens('access', 'refresh');
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter(
          (request) async => jsonResponse(200, {
            'id': 'student',
            'email': 'student@example.invalid',
            'role': 'STUDENT',
          }),
        );
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      final session = AuthSession(client, AuthRepository(client));
      await session.restore();
      expect(
        routeAccessRedirect(session, '/jobs/job-id/select-cv'),
        '/jobs/job-id/apply',
      );
      expect(
        routeAccessRedirect(session, '/applications/application-id/success'),
        '/applications/application-id',
      );
      expect(routeAccessRedirect(session, '/jobs/suggestions'), '/jobs/search');
      expect(routeAccessRedirect(session, '/career/skills'), '/student-skills');
      expect(
        routeAccessRedirect(session, '/career/skill-gap'),
        '/career/goals',
      );
      expect(
        routeAccessRedirect(session, '/career/missing-skill/id'),
        '/career/goals',
      );
      expect(
        routeAccessRedirect(session, '/career/resources'),
        '/career/roadmap',
      );
      session.dispose();
    },
  );
  testWidgets('protected router redirects a deep link after logout', (
    tester,
  ) async {
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'auth/me') {
          return jsonResponse(200, {
            'id': 'id',
            'email': 'test@example.invalid',
            'role': 'EMPLOYER',
          });
        }
        return jsonResponse(200, {});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    final session = AuthSession(client, AuthRepository(client));
    await tester.runAsync(session.restore);
    final router = createProtectedAppRouter(session);
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: router)),
    );
    router.go('/admin/users');
    await tester.pumpAndSettle();
    expect(
      router.routeInformationProvider.value.uri.path,
      '/employer/dashboard',
    );
    await tester.runAsync(session.logout);
    await tester.pumpAndSettle();
    expect(router.routeInformationProvider.value.uri.path, '/employer/login');
    router.go('/employer/dashboard');
    await tester.pumpAndSettle();
    expect(router.routeInformationProvider.value.uri.path, '/employer/login');
    await tester.pumpWidget(const ProviderScope(child: SizedBox()));
    router.dispose();
    session.dispose();
  });

  test('route access follows verified role and closes on logout', () async {
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'auth/me') {
          return jsonResponse(200, {
            'id': 'id',
            'email': 'test@example.invalid',
            'role': 'EMPLOYER',
          });
        }
        return jsonResponse(200, {});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    final session = AuthSession(client, AuthRepository(client));
    expect(routeAccessRedirect(session, '/admin/users'), '/splash');
    await session.restore();
    expect(routeAccessRedirect(session, '/employer/dashboard'), isNull);
    expect(
      routeAccessRedirect(session, '/employer/jobs/create/preview'),
      '/employer/jobs/create/step-1',
    );
    expect(
      routeAccessRedirect(session, '/employer/jobs/submit'),
      '/employer/jobs',
    );
    expect(
      routeAccessRedirect(session, '/employer/candidates/filters'),
      '/employer/candidates',
    );
    expect(routeAccessRedirect(session, '/admin/users'), '/employer/dashboard');
    expect(
      routeAccessRedirect(session, '/student-home'),
      '/employer/dashboard',
    );
    await session.logout();
    expect(
      routeAccessRedirect(session, '/employer/dashboard'),
      '/employer/login',
    );
    expect(routeAccessRedirect(session, '/welcome'), isNull);
    session.dispose();
  });

  testWidgets('splash restores account before navigating to its role', (
    tester,
  ) async {
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'employers/me/jobs' ||
            request.path == 'employers/me/applications') {
          return jsonResponse(200, {
            'data': [],
            'total': 0,
            'page': 1,
            'limit': 1,
            'totalPages': 0,
          });
        }
        expect(request.path, 'auth/me');
        return jsonResponse(200, {
          'id': 'id',
          'email': 'test@example.invalid',
          'role': 'EMPLOYER',
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: CareerMatchApp(router: appRouter),
      ),
    );
    appRouter.go('/splash');
    await tester.pump();
    await tester.pump(const Duration(seconds: 2));
    await tester.pumpAndSettle();
    expect(find.text('Quản trị cơ hội nghề nghiệp'), findsOneWidget);
  });

  test('restoration requires a successful current account response', () async {
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'auth/me');
        expect(request.headers['Authorization'], 'Bearer access');
        return jsonResponse(200, {
          'id': 'id',
          'email': 'test@example.invalid',
          'role': 'EMPLOYER',
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    final session = AuthSession(client, AuthRepository(client));
    await session.restore();
    expect(session.phase, SessionPhase.signedIn);
    expect(session.account?.role, AccountRole.employer);
    session.dispose();
  });

  test(
    'network failure during restoration does not assert authentication',
    () async {
      final store = MemoryStore()
        ..value = const SessionTokens('access', 'refresh');
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter(
          (request) async => throw DioException(
            requestOptions: request,
            type: DioExceptionType.connectionError,
          ),
        );
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      final session = AuthSession(client, AuthRepository(client));
      await session.restore();
      expect(session.phase, SessionPhase.unavailable);
      expect(session.account, isNull);
      expect(store.value, isNotNull);
      session.dispose();
    },
  );

  test('logout prevents delayed login from restoring credentials', () async {
    final gate = Completer<void>();
    final store = MemoryStore();
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        expect(request.path, 'auth/login');
        await gate.future;
        return jsonResponse(200, {
          'accessToken': 'access',
          'refreshToken': 'refresh',
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    final session = AuthSession(client, AuthRepository(client));
    final login = expectLater(
      session.login('test@example.invalid', 'password'),
      throwsStateError,
    );
    await Future<void>.delayed(Duration.zero);
    await session.logout();
    gate.complete();
    await login;
    expect(session.phase, SessionPhase.signedOut);
    expect(store.value, isNull);
    session.dispose();
  });
}
