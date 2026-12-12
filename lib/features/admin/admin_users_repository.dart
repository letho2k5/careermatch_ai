import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final adminUsersRepositoryProvider = Provider<AdminUsersRepository>(
  (ref) => AdminUsersRepository(ref.watch(apiClientProvider)),
);

class AdminUsersRepository {
  AdminUsersRepository(this.client);
  final ApiClient client;
  Future<Map<String, dynamic>> list({
    int page = 1,
    String? search,
    String? role,
    String? status,
  }) => _map(
    'admin/users',
    query: {
      'page': page,
      'limit': 20,
      'search': ?search,
      'role': ?role,
      'status': ?status,
    },
  );
  Future<Map<String, dynamic>> detail(String id) =>
      _map('admin/users/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> changeStatus(
    String id,
    String status,
    String reason,
  ) => _map(
    'admin/users/${Uri.encodeComponent(id)}/status',
    method: 'PATCH',
    body: {'status': status, 'reason': reason},
  );
  Future<List<dynamic>> history(String id) async =>
      (await client.request<List<dynamic>>(
        'admin/users/${Uri.encodeComponent(id)}/history',
      )).data ??
      (throw const FormatException('Missing account history'));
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
      (throw const FormatException('Missing account response'));
}
