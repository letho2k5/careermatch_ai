import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final reportRepositoryProvider = Provider<ReportRepository>(
  (ref) => ReportRepository(ref.watch(apiClientProvider)),
);
final myReportsProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, int>(
      (ref, page) => ref.watch(reportRepositoryProvider).mine(page),
    );

class ReportRepository {
  ReportRepository(this.client);
  final ApiClient client;

  Future<Map<String, dynamic>> mine(int page) async =>
      (await client.request<Map<String, dynamic>>(
        'reports/mine',
        query: {'page': page, 'limit': 20},
      )).data ??
      (throw const FormatException('Missing report list'));

  Future<Map<String, dynamic>> create({
    required String targetType,
    required String targetId,
    required String category,
    required String reason,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        'reports',
        method: 'POST',
        data: {
          'targetType': targetType,
          'targetId': targetId,
          'category': category,
          'reason': reason,
        },
      )).data ??
      (throw const FormatException('Missing report'));
}
