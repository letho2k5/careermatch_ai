import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final employerProfileRepositoryProvider = Provider<EmployerProfileRepository>(
  (ref) => EmployerProfileRepository(ref.watch(apiClientProvider)),
);

class EmployerProfileRepository {
  EmployerProfileRepository(this.client);
  final ApiClient client;

  Future<Map<String, dynamic>> getProfile() => _get('employers/me');
  Future<Map<String, dynamic>> completion() =>
      _get('employers/me/profile-completion');
  Future<Map<String, dynamic>> verification() =>
      _get('employers/me/verification-status');
  Future<Map<String, dynamic>> company() => _get('employers/me/company');

  Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> data) =>
      _write('employers/me', 'PATCH', data);
  Future<Map<String, dynamic>> createCompany(Map<String, dynamic> data) =>
      _write('employers/me/company', 'POST', data);
  Future<Map<String, dynamic>> updateCompany(Map<String, dynamic> data) =>
      _write('employers/me/company', 'PATCH', data);
  Future<Map<String, dynamic>> requestCompanyVerification() =>
      _write('employers/me/company/verification-request', 'POST', null);
  Future<Map<String, dynamic>> requestEmployerVerification() =>
      _write('employers/me/verification-request', 'POST', null);

  Future<Map<String, dynamic>> _get(String path) async {
    final data = (await client.request<Map<String, dynamic>>(path)).data;
    return data ?? (throw const FormatException('Missing response'));
  }

  Future<Map<String, dynamic>> _write(
    String path,
    String method,
    Object? body,
  ) async {
    final data = (await client.request<Map<String, dynamic>>(
      path,
      method: method,
      data: body,
    )).data;
    return data ?? (throw const FormatException('Missing response'));
  }
}
