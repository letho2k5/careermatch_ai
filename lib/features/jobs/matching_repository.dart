import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final matchingRepositoryProvider = Provider<MatchingRepository>(
  (ref) => MatchingRepository(ref.watch(apiClientProvider)),
);

class MatchingRepository {
  MatchingRepository(this.client);
  final ApiClient client;
  static const _base = 'students/me/job-matches';

  Future<Map<String, dynamic>> list({int page = 1, int limit = 20}) =>
      _get(_base, query: {'page': page, 'limit': limit});
  Future<Map<String, dynamic>> detail(String id) =>
      _get('$_base/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> _get(
    String path, {
    Map<String, dynamic>? query,
  }) async =>
      (await client.request<Map<String, dynamic>>(path, query: query)).data ??
      (throw const FormatException('Missing matching response'));
}
