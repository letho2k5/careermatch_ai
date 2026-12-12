import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final skillGapRepositoryProvider = Provider<SkillGapRepository>(
  (ref) => SkillGapRepository(ref.watch(apiClientProvider)),
);

class SkillGapRepository {
  SkillGapRepository(this.client);
  final ApiClient client;
  static const _base = 'students/me/skill-gap';
  Future<Map<String, dynamic>> summary() => _get('$_base/summary');
  Future<Map<String, dynamic>> job(String id) =>
      _get('$_base/jobs/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> goal(String id) =>
      _get('$_base/career-goals/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> _get(String path) async =>
      (await client.request<Map<String, dynamic>>(path)).data ??
      (throw const FormatException('Missing skill gap response'));
}
