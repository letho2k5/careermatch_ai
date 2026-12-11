import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/auth/data/auth_session.dart';
import 'package:careermatch_ai/features/student_profile/student_profile_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('profile screen loads and saves through the API', (tester) async {
    final requests = <RequestOptions>[];
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        requests.add(request);
        if (request.path == 'auth/me') {
          return jsonResponse(200, {
            'id': 'student',
            'email': 'student@example.invalid',
            'role': 'STUDENT',
          });
        }
        if (request.path == 'students/me/profile-completion') {
          return jsonResponse(200, {'percentage': 42});
        }
        return jsonResponse(200, {
          'phone': '0123456789',
          'university': 'University',
          'major': 'Computing',
          'graduationYear': 2028,
          'user': {'firstName': 'An', 'lastName': 'Nguyen'},
        });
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
          builder: (context, ref, _) {
            ref.read(authSessionProvider);
            return CareerMatchApp(router: appRouter);
          },
        ),
      ),
    );
    appRouter.go('/student-profile-setup-1');
    await tester.pumpAndSettle();
    expect(find.text('Nguyen An'), findsOneWidget);
    expect(find.text('Hoàn thiện hồ sơ: 42%'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField).at(2), 'New University');
    final button = find.text('Tiếp tục bước 2: Kỹ năng & Mục tiêu');
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pumpAndSettle();
    final patch = requests.singleWhere(
      (r) => r.path == 'students/me' && r.method == 'PATCH',
    );
    expect((patch.data as Map)['university'], 'New University');
    expect((patch.data as Map)['graduationYear'], 2028);
    await tester.pumpWidget(const SizedBox());
    session.dispose();
  });

  test('loads and saves profile using authenticated backend DTO', () async {
    final requests = <RequestOptions>[];
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        requests.add(request);
        return jsonResponse(200, {
          'phone': '0123456789',
          'university': 'University',
          'major': 'Computing',
          'user': {'firstName': 'An', 'lastName': 'Nguyen'},
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repository = StudentProfileRepository(client);
    expect((await repository.getProfile())['university'], 'University');
    await repository.updateProfile(
      firstName: 'An',
      lastName: 'Nguyen',
      phone: '0123456789',
      university: 'University',
      major: 'Computing',
    );
    expect(requests.map((r) => r.method), ['GET', 'PATCH']);
    expect(requests.every((r) => r.path == 'students/me'), isTrue);
    expect(requests.last.headers['Authorization'], 'Bearer access');
    expect(requests.last.data, {
      'firstName': 'An',
      'lastName': 'Nguyen',
      'phone': '0123456789',
      'university': 'University',
      'major': 'Computing',
    });
  });
}
