import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/employer/employer_profile_repository.dart';
import 'package:careermatch_ai/features/employer/screens/employer_api_profile_screen.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('company can be created from an empty server profile', (
    tester,
  ) async {
    Map<String, dynamic>? company;
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'employers/me') {
          return jsonResponse(200, {
            'verificationStatus': 'PENDING',
            'user': {'firstName': 'An', 'lastName': 'Nguyen'},
          });
        }
        if (request.path == 'employers/me/profile-completion') {
          return jsonResponse(200, {'percentage': 20});
        }
        if (request.path == 'employers/me/verification-status') {
          return jsonResponse(200, {
            'companyId': company == null ? null : 'id',
            'verificationStatus': company == null ? null : 'UNVERIFIED',
          });
        }
        if (request.path == 'employers/me/company' &&
            request.method == 'POST') {
          company = Map<String, dynamic>.from(request.data as Map);
          return jsonResponse(201, company!);
        }
        if (request.path == 'employers/me/company') {
          return company == null
              ? jsonResponse(404, {'message': 'Not found'})
              : jsonResponse(200, company!);
        }
        return jsonResponse(200, {});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await tester.runAsync(client.restore);
    final router = GoRouter(
      routes: [
        GoRoute(path: '/', builder: (_, _) => const EmployerApiProfileScreen()),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Bước 1 / 3 · Hồ sơ doanh nghiệp'), findsOneWidget);
    expect(find.textContaining('Chưa có công ty'), findsOneWidget);
    expect(find.text('Trạng thái nhà tuyển dụng: PENDING'), findsOneWidget);
    await tester.ensureVisible(
      find.widgetWithText(TextFormField, 'Tên công ty'),
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Tên công ty'),
      'Example',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Mã định danh (slug)'),
      'example',
    );
    final submit = find.widgetWithText(FilledButton, 'Tạo công ty');
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(company?['displayName'], 'Example');
    expect(company?['slug'], 'example');
    expect(find.textContaining('UNVERIFIED'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    router.dispose();
  });

  test(
    'employer profile and company calls use backend routes and DTOs',
    () async {
      final calls = <RequestOptions>[];
      final store = MemoryStore()
        ..value = const SessionTokens('access', 'refresh');
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          calls.add(request);
          return jsonResponse(200, {
            'id': 'company',
            'verificationStatus': 'PENDING',
          });
        });
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      await client.restore();
      final repo = EmployerProfileRepository(client);
      await repo.getProfile();
      await repo.completion();
      await repo.verification();
      await repo.company();
      await repo.updateProfile({'jobTitle': 'Recruiter'});
      await repo.createCompany({'displayName': 'Test', 'slug': 'test'});
      await repo.updateCompany({'legalName': 'Test LLC'});
      expect(
        (await repo.requestCompanyVerification())['verificationStatus'],
        'PENDING',
      );
      await repo.requestEmployerVerification();
      expect(calls.take(8).map((e) => e.path), [
        'employers/me',
        'employers/me/profile-completion',
        'employers/me/verification-status',
        'employers/me/company',
        'employers/me',
        'employers/me/company',
        'employers/me/company',
        'employers/me/company/verification-request',
      ]);
      expect(calls.take(8).map((e) => e.method), [
        'GET',
        'GET',
        'GET',
        'GET',
        'PATCH',
        'POST',
        'PATCH',
        'POST',
      ]);
      expect(calls[5].data, {'displayName': 'Test', 'slug': 'test'});
      expect(calls.last.path, 'employers/me/verification-request');
      expect(calls.last.method, 'POST');
      expect(
        calls.every((e) => e.headers['Authorization'] == 'Bearer access'),
        isTrue,
      );
    },
  );
}
