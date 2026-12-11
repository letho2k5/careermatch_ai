import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final studentSkillsRepositoryProvider = Provider<StudentSkillsRepository>(
  (ref) => StudentSkillsRepository(ref.watch(apiClientProvider)),
);

class StudentSkillsRepository {
  StudentSkillsRepository(this.client);
  final ApiClient client;

  Future<List<Map<String, dynamic>>> skills() async =>
      _list((await client.request<List<dynamic>>('students/me/skills')).data);

  Future<List<Map<String, dynamic>>> search(
    String query, {
    int page = 1,
  }) async {
    final response = await client.request<Map<String, dynamic>>(
      'skills',
      query: {'search': query, 'page': page, 'limit': 100},
    );
    return _list(response.data?['items'] as List<dynamic>?);
  }

  Future<void> add(String id, String proficiency) async {
    await client.request<void>(
      'students/me/skills',
      method: 'POST',
      data: {'skillId': id, 'proficiency': proficiency},
    );
  }

  Future<void> update(String id, String proficiency) async {
    await client.request<void>(
      'students/me/skills/$id',
      method: 'PATCH',
      data: {'proficiency': proficiency},
    );
  }

  Future<void> remove(String id) async {
    await client.request<void>('students/me/skills/$id', method: 'DELETE');
  }

  Future<List<Map<String, dynamic>>> categories() async =>
      _list((await client.request<List<dynamic>>('career-categories')).data);
  Future<List<Map<String, dynamic>>> interests() async => _list(
    (await client.request<List<dynamic>>('students/me/interests')).data,
  );
  Future<void> replaceInterests(List<String> ids) async {
    await client.request<void>(
      'students/me/interests',
      method: 'PUT',
      data: {'categoryIds': ids},
    );
  }

  static List<Map<String, dynamic>> _list(List<dynamic>? data) {
    if (data == null) throw const FormatException('Missing response');
    return data.map((item) => Map<String, dynamic>.from(item as Map)).toList();
  }
}
