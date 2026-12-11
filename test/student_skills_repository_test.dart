import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/student_profile/student_skills_repository.dart';
import 'package:careermatch_ai/features/student_profile/screens/student_api_skills_screen.dart';
import 'package:careermatch_ai/features/student_profile/screens/career_interests_card.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets('career interests load and save selected category IDs', (
    tester,
  ) async {
    List<dynamic> selected = [];
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'career-categories') {
          return jsonResponse(200, [
            {'id': 'category-id', 'name': 'Công nghệ'},
          ]);
        }
        if (request.path == 'students/me/interests' &&
            request.method == 'PUT') {
          selected = (request.data as Map)['categoryIds'] as List<dynamic>;
          return jsonResponse(200, []);
        }
        return jsonResponse(
          200,
          selected.map((id) => {'categoryId': id}).toList(),
        );
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await tester.runAsync(client.restore);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: const MaterialApp(home: Scaffold(body: CareerInterestsCard())),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Công nghệ'));
    await tester.tap(find.text('Lưu sở thích'));
    await tester.pumpAndSettle();
    expect(selected, ['category-id']);
    expect(tester.widget<FilterChip>(find.byType(FilterChip)).selected, isTrue);
  });

  testWidgets('skills screen adds, changes and removes server data', (
    tester,
  ) async {
    var present = false;
    var level = 'BEGINNER';
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        if (request.path == 'skills') {
          return jsonResponse(200, {
            'items': [
              {'id': 'skill-id', 'name': 'Dart'},
            ],
          });
        }
        if (request.path == 'students/me/skills' && request.method == 'GET') {
          return jsonResponse(
            200,
            present
                ? [
                    {
                      'skillId': 'skill-id',
                      'proficiency': level,
                      'skill': {'name': 'Dart'},
                    },
                  ]
                : [],
          );
        }
        if (request.method == 'POST') present = true;
        if (request.method == 'PATCH') {
          level = (request.data as Map)['proficiency'] as String;
        }
        if (request.method == 'DELETE') present = false;
        return jsonResponse(200, {});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await tester.runAsync(client.restore);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(client)],
        child: const MaterialApp(home: StudentApiSkillsScreen()),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Thêm kỹ năng'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Dart').last);
    await tester.pumpAndSettle();
    expect(present, isTrue);
    expect(find.text('Cơ bản'), findsOneWidget);
    await tester.tap(find.text('Cơ bản'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Nâng cao').last);
    await tester.pumpAndSettle();
    expect(level, 'ADVANCED');
    await tester.tap(find.byTooltip('Xóa kỹ năng Dart'));
    await tester.pumpAndSettle();
    expect(present, isFalse);
    expect(find.text('Chưa có kỹ năng phù hợp.'), findsOneWidget);
  });

  test('skills and interests use backend IDs and proficiency values', () async {
    final calls = <RequestOptions>[];
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        if (request.path == 'skills') {
          return jsonResponse(200, {
            'items': [
              {'id': 'skill-id', 'name': 'Dart'},
            ],
            'total': 1,
            'page': 1,
            'limit': 100,
          });
        }
        if (request.method == 'GET') return jsonResponse(200, []);
        return jsonResponse(200, {});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repo = StudentSkillsRepository(client);
    expect((await repo.search('Dart')).single['id'], 'skill-id');
    await repo.skills();
    await repo.add('skill-id', 'BEGINNER');
    await repo.update('skill-id', 'ADVANCED');
    await repo.remove('skill-id');
    await repo.categories();
    await repo.interests();
    await repo.replaceInterests(['category-id']);
    expect(calls[0].queryParameters['search'], 'Dart');
    expect(calls[2].data, {'skillId': 'skill-id', 'proficiency': 'BEGINNER'});
    expect(calls[3].path, 'students/me/skills/skill-id');
    expect(calls[3].data, {'proficiency': 'ADVANCED'});
    expect(calls[4].method, 'DELETE');
    expect(calls.last.data, {
      'categoryIds': ['category-id'],
    });
    expect(
      calls.every((r) => r.headers['Authorization'] == 'Bearer access'),
      isTrue,
    );
  });
}
