import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/career_guidance/screens/api_assessment_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets(
    'assessment sends selected backend IDs and displays server result',
    (tester) async {
      Object? saved;
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          if (request.path == 'career/assessments') {
            return jsonResponse(200, [
              {'id': 'assessment', 'title': 'Career', 'version': 'v1'},
            ]);
          }
          if (request.path.endsWith('/history')) return jsonResponse(200, []);
          if (request.path.endsWith('/answers')) {
            saved = request.data;
            return jsonResponse(200, {'saved': 1});
          }
          if (request.path.endsWith('/submit')) {
            return jsonResponse(200, {
              'assessmentVersion': 'v1',
              'overallScore': 75,
              'explanation': 'Backend result',
              'groups': [],
            });
          }
          return jsonResponse(201, {
            'id': 'attempt',
            'assessment': {
              'title': 'Career',
              'version': 'v1',
              'questions': [
                {
                  'id': 'question',
                  'prompt': 'Question?',
                  'options': [
                    {'id': 'option', 'label': 'Option'},
                  ],
                },
              ],
            },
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
          child: const MaterialApp(home: ApiAssessmentScreen()),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Career'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Option'));
      await tester.tap(find.text('Gửi đánh giá'));
      await tester.pumpAndSettle();
      expect(saved, {
        'answers': [
          {'questionId': 'question', 'optionId': 'option'},
        ],
      });
      expect(find.text('Backend result'), findsOneWidget);
      expect(find.text('Điểm: 75'), findsOneWidget);
    },
  );
}
