import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show MemoryStore, FakeAdapter, jsonResponse;

void main() {
  test(
    'login uses server tokens and obtains the actual account role',
    () async {
      final calls = <String>[];
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          calls.add(request.path);
          if (request.path == 'auth/login') {
            expect((request.data as Map)['email'], 'student@example.invalid');
            return jsonResponse(200, {
              'accessToken': 'access',
              'refreshToken': 'refresh',
            });
          }
          expect(request.headers['Authorization'], 'Bearer access');
          return jsonResponse(200, {
            'id': 'account-id',
            'email': 'student@example.invalid',
            'role': 'STUDENT',
          });
        });
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: MemoryStore(),
        dio: dio,
      );
      final account = await AuthRepository(client)
          .login(' student@example.invalid ', 'test-password');
      expect(account.role, AccountRole.student);
      expect(calls, ['auth/login', 'auth/me']);
    },
  );

  test('public admin registration is rejected without a request', () async {
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: MemoryStore(),
    );
    await expectLater(
      AuthRepository(
        client,
      ).register('admin@example.invalid', 'test-password', AccountRole.admin),
      throwsArgumentError,
    );
  });
}
