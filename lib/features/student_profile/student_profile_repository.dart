import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final studentProfileRepositoryProvider = Provider<StudentProfileRepository>(
  (ref) => StudentProfileRepository(ref.watch(apiClientProvider)),
);

/// Uses the authenticated student's profile endpoints; no local success is
/// reported before the server has accepted an update.
class StudentProfileRepository {
  StudentProfileRepository(this._client);
  final ApiClient _client;

  Future<Map<String, dynamic>> getProfile() async {
    final response = await _client.request<Map<String, dynamic>>('students/me');
    return response.data ?? (throw const FormatException('Missing profile'));
  }

  Future<int> completion() async {
    final data = (await _client.request<Map<String, dynamic>>(
      'students/me/profile-completion',
    )).data;
    final value = data?['percentage'];
    if (value is! int || value < 0 || value > 100) {
      throw const FormatException('Invalid profile completion');
    }
    return value;
  }

  Future<Map<String, dynamic>> updateProfile({
    required String firstName,
    required String lastName,
    required String phone,
    required String university,
    required String major,
    int? graduationYear,
  }) async {
    final payload = <String, dynamic>{
      'firstName': firstName,
      'lastName': lastName,
      'phone': phone,
      'university': university,
      'major': major,
    };
    if (graduationYear != null) payload['graduationYear'] = graduationYear;
    final response = await _client.request<Map<String, dynamic>>(
      'students/me',
      method: 'PATCH',
      data: payload,
    );
    return response.data ?? (throw const FormatException('Missing profile'));
  }
}
