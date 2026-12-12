import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final jobsRepositoryProvider = Provider<JobsRepository>(
  (ref) => JobsRepository(ref.watch(apiClientProvider)),
);

/// Server-backed public jobs and the signed-in student's saved jobs.
class JobsRepository {
  JobsRepository(this.client);
  final ApiClient client;

  Future<Map<String, dynamic>> search({
    String? keyword,
    String? categoryId,
    String? companyId,
    String? location,
    String? employmentType,
    String? workMode,
    num? salaryMin,
    num? salaryMax,
    List<String> skillIds = const [],
    int page = 1,
    int limit = 20,
    String sortBy = 'publishedAt',
    String sortOrder = 'desc',
  }) => _getMap(
    'jobs',
    authenticated: false,
    query: {
      if (keyword != null && keyword.trim().isNotEmpty)
        'keyword': keyword.trim(),
      'categoryId': ?categoryId,
      'companyId': ?companyId,
      if (location != null && location.trim().isNotEmpty)
        'location': location.trim(),
      'employmentType': ?employmentType,
      'workMode': ?workMode,
      'salaryMin': ?salaryMin,
      'salaryMax': ?salaryMax,
      if (skillIds.isNotEmpty) 'skillIds': skillIds.join(','),
      'page': page,
      'limit': limit,
      'sortBy': sortBy,
      'sortOrder': sortOrder,
    },
  );

  Future<Map<String, dynamic>> detail(String id) =>
      _getMap('jobs/${Uri.encodeComponent(id)}', authenticated: false);

  Future<List<dynamic>> related(String id) async =>
      (await client.request<List<dynamic>>(
        'jobs/${Uri.encodeComponent(id)}/related',
        authenticated: false,
      )).data ??
      (throw const FormatException('Missing related jobs'));

  Future<Map<String, dynamic>> saved({int page = 1, int limit = 20}) =>
      _getMap('students/me/saved-jobs', query: {'page': page, 'limit': limit});

  Future<bool> savedStatus(String id) async {
    final value = (await _getMap(
      'students/me/saved-jobs/${Uri.encodeComponent(id)}/status',
    ))['saved'];
    if (value is! bool) throw const FormatException('Missing saved status');
    return value;
  }

  Future<bool> setSaved(String id, bool saved) async {
    final result = await client.request<Map<String, dynamic>>(
      'students/me/saved-jobs/${Uri.encodeComponent(id)}',
      method: saved ? 'POST' : 'DELETE',
    );
    final value = result.data?['saved'];
    if (value is! bool) throw const FormatException('Missing saved status');
    return value;
  }

  Future<Map<String, dynamic>> _getMap(
    String path, {
    bool authenticated = true,
    Map<String, dynamic>? query,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        authenticated: authenticated,
        query: query,
      )).data ??
      (throw const FormatException('Missing response'));
}
