import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final adminReportsRepositoryProvider = Provider<AdminReportsRepository>(
  (ref) => AdminReportsRepository(ref.watch(apiClientProvider)),
);

class AdminReportsRepository {
  AdminReportsRepository(this.client);
  final ApiClient client;
  Future<Map<String, dynamic>> list({int page = 1, String? status}) => _map(
    'admin/reports',
    query: {'page': page, 'limit': 20, 'status': ?status},
  );
  Future<Map<String, dynamic>> detail(String id) =>
      _map('admin/reports/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> update(String id, String status, String note) =>
      _map(
        'admin/reports/${Uri.encodeComponent(id)}',
        method: 'PATCH',
        body: {'status': status, 'note': note},
      );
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
      (throw const FormatException('Missing report response'));
}
