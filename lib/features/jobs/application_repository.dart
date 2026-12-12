import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final applicationRepositoryProvider = Provider<ApplicationRepository>(
  (ref) => ApplicationRepository(ref.watch(apiClientProvider)),
);

class ApplicationRepository {
  ApplicationRepository(this.client);
  final ApiClient client;
  static const _base = 'students/me/applications';

  Future<Map<String, dynamic>> list({
    int page = 1,
    int limit = 20,
    String? status,
  }) => _map(_base, query: {'page': page, 'limit': limit, 'status': ?status});

  Future<Map<String, dynamic>> detail(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}');

  Future<List<dynamic>> history(String id) async =>
      (await client.request<List<dynamic>>(
        '$_base/${Uri.encodeComponent(id)}/history',
      )).data ??
      (throw const FormatException('Missing application history'));

  Future<Map<String, dynamic>> submit({
    required String jobId,
    String? cvId,
    String? coverLetter,
  }) => _map(
    _base,
    method: 'POST',
    body: {'jobId': jobId, 'cvId': ?cvId, 'coverLetter': ?coverLetter},
  );

  Future<Map<String, dynamic>> withdraw(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}/withdraw', method: 'POST');

  Future<Map<String, dynamic>> _map(
    String path, {
    String method = 'GET',
    Object? body,
    Map<String, dynamic>? query,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        method: method,
        data: body,
        query: query,
      )).data ??
      (throw const FormatException('Missing application response'));
}
