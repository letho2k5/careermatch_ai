import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final adminDashboardRepositoryProvider = Provider<AdminDashboardRepository>(
  (ref) => AdminDashboardRepository(ref.watch(apiClientProvider)),
);

class AdminDashboardRepository {
  AdminDashboardRepository(this.client);
  final ApiClient client;
  Future<Map<String, dynamic>> load() async =>
      (await client.request<Map<String, dynamic>>('admin/dashboard')).data ??
      (throw const FormatException('Missing dashboard response'));
}
