import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final adminJobsRepositoryProvider = Provider<AdminJobsRepository>(
  (ref) => AdminJobsRepository(ref.watch(apiClientProvider)),
);

class AdminJobsRepository {
  AdminJobsRepository(this.client);
  final ApiClient client;
  Future<Map<String, dynamic>> detail(String id) async =>
      (await client.request<Map<String, dynamic>>(
        'admin/jobs/${Uri.encodeComponent(id)}',
      )).data ??
      (throw const FormatException('Missing job detail'));
  Future<List<dynamic>> pending() async =>
      (await client.request<List<dynamic>>('admin/jobs/pending')).data ??
      (throw const FormatException('Missing pending jobs'));
  Future<Map<String, dynamic>> decide(
    String id,
    String action,
    String reason,
  ) async {
    if (!const {'approve', 'reject', 'unpublish'}.contains(action)) {
      throw ArgumentError.value(action);
    }
    return (await client.request<Map<String, dynamic>>(
          'admin/jobs/${Uri.encodeComponent(id)}/$action',
          method: 'POST',
          data: {'reason': reason},
        )).data ??
        (throw const FormatException('Missing job decision'));
  }
}
