import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final adminVerificationRepositoryProvider =
    Provider<AdminVerificationRepository>(
      (ref) => AdminVerificationRepository(ref.watch(apiClientProvider)),
    );

class AdminVerificationRepository {
  AdminVerificationRepository(this.client);
  final ApiClient client;
  Future<Map<String, dynamic>> list({
    required bool employers,
    int page = 1,
    String? status,
  }) => _map(
    'admin/${employers ? 'employers' : 'companies'}',
    query: {'page': page, 'limit': 20, 'status': ?status},
  );
  Future<Map<String, dynamic>> detail({
    required bool employers,
    required String id,
  }) => _map(
    'admin/${employers ? 'employers' : 'companies'}/${Uri.encodeComponent(id)}',
  );
  Future<Map<String, dynamic>> decide({
    required bool employers,
    required String id,
    required bool approve,
    required String reason,
  }) => _map(
    'admin/${employers ? 'employers' : 'companies'}/${Uri.encodeComponent(id)}/${approve ? 'verify' : 'reject'}',
    method: 'POST',
    body: {'reason': reason},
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
      (throw const FormatException('Missing verification response'));
}
