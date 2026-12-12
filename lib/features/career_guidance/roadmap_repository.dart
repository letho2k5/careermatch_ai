import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final roadmapRepositoryProvider = Provider<RoadmapRepository>(
  (ref) => RoadmapRepository(ref.watch(apiClientProvider)),
);

class RoadmapRepository {
  RoadmapRepository(this.client);
  final ApiClient client;
  static const _base = 'students/me/roadmaps';
  Future<List<dynamic>> list() async =>
      (await client.request<List<dynamic>>(_base)).data ??
      (throw const FormatException('Missing roadmaps'));
  Future<Map<String, dynamic>> create({String? goalId, String? jobId}) => _map(
    _base,
    method: 'POST',
    body: {'careerGoalId': ?goalId, 'targetJobId': ?jobId},
  );
  Future<Map<String, dynamic>> detail(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> progress(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}/progress');
  Future<Map<String, dynamic>> regenerate(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}/regenerate', method: 'POST');
  Future<Map<String, dynamic>> task(
    String id,
    String taskId,
    bool completed,
  ) => _map(
    '$_base/${Uri.encodeComponent(id)}/tasks/${Uri.encodeComponent(taskId)}',
    method: 'PATCH',
    body: {'completed': completed},
  );
  Future<List<dynamic>> resources({String? skillId}) async =>
      (await client.request<List<dynamic>>(
        'career/learning-resources',
        query: {'skillId': ?skillId},
      )).data ??
      (throw const FormatException('Missing resources'));
  Future<Map<String, dynamic>> _map(
    String path, {
    String method = 'GET',
    Object? body,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        method: method,
        data: body,
      )).data ??
      (throw const FormatException('Missing roadmap response'));
}
