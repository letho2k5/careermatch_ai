import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final careerRepositoryProvider = Provider<CareerRepository>(
  (ref) => CareerRepository(ref.watch(apiClientProvider)),
);

class CareerRepository {
  CareerRepository(this.client);
  final ApiClient client;
  static const _attempts = 'students/me/career-assessments';
  static const _goals = 'students/me/career-goals';

  Future<List<dynamic>> assessments() =>
      _list('career/assessments', authenticated: false);
  Future<Map<String, dynamic>> assessment(String id) => _map(
    'career/assessments/${Uri.encodeComponent(id)}',
    authenticated: false,
  );
  Future<Map<String, dynamic>> start(String id) =>
      _map(_attempts, method: 'POST', body: {'assessmentId': id});
  Future<List<dynamic>> history() => _list('$_attempts/history');
  Future<Map<String, dynamic>> attempt(String id) =>
      _map('$_attempts/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> saveAnswers(
    String id,
    List<Map<String, String>> answers,
  ) => _map(
    '$_attempts/${Uri.encodeComponent(id)}/answers',
    method: 'PUT',
    body: {'answers': answers},
  );
  Future<Map<String, dynamic>> submit(String id) =>
      _map('$_attempts/${Uri.encodeComponent(id)}/submit', method: 'POST');
  Future<Map<String, dynamic>> result(String id) =>
      _map('$_attempts/${Uri.encodeComponent(id)}/result');
  Future<List<dynamic>> goals() => _list(_goals);
  Future<Map<String, dynamic>> createGoal(Map<String, dynamic> data) =>
      _map(_goals, method: 'POST', body: data);
  Future<Map<String, dynamic>> updateGoal(
    String id,
    Map<String, dynamic> data,
  ) => _map('$_goals/${Uri.encodeComponent(id)}', method: 'PATCH', body: data);

  Future<List<dynamic>> _list(String path, {bool authenticated = true}) async =>
      (await client.request<List<dynamic>>(
        path,
        authenticated: authenticated,
      )).data ??
      (throw const FormatException('Missing career response'));
  Future<Map<String, dynamic>> _map(
    String path, {
    String method = 'GET',
    Object? body,
    bool authenticated = true,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        method: method,
        data: body,
        authenticated: authenticated,
      )).data ??
      (throw const FormatException('Missing career response'));
}
