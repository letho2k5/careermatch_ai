import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/jobs/screens/api_matching_screens.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  testWidgets(
    'match explanation labels missing score rather than inventing zero',
    (tester) async {
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter(
          (request) async => jsonResponse(200, {
            'jobTitle': 'Developer',
            'matchingScore': null,
            'skillScore': null,
            'interestScore': null,
            'assessmentScore': null,
            'qualificationScore': null,
            'preferenceScore': null,
            'dataCoverage': {
              'availableWeight': 0,
              'totalWeight': 100,
              'limited': true,
            },
            'matchedSkills': [],
            'missingSkills': [],
            'matchingReasons': [],
          }),
        );
      final store = MemoryStore()
        ..value = const SessionTokens('access', 'refresh');
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.invalid/api/v1'),
        tokenStore: store,
        dio: dio,
      );
      await client.restore();
      final router = GoRouter(
        routes: [
          GoRoute(
            path: '/',
            builder: (_, _) => const ApiMatchExplanationScreen(jobId: 'job'),
          ),
        ],
      );
      await tester.pumpWidget(
        ProviderScope(
          overrides: [apiClientProvider.overrideWithValue(client)],
          child: MaterialApp.router(routerConfig: router),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Mức phù hợp: Chưa đủ dữ liệu'), findsOneWidget);
      expect(find.textContaining('Kết quả bị giới hạn'), findsOneWidget);
      expect(find.text('Mức phù hợp: 0%'), findsNothing);
      await tester.pumpWidget(const SizedBox());
      router.dispose();
    },
  );
}
