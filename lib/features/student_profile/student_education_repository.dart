import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final studentEducationRepositoryProvider = Provider<StudentEducationRepository>(
  (ref) => StudentEducationRepository(ref.watch(apiClientProvider)),
);

class StudentEducationRepository {
  StudentEducationRepository(this.client);
  final ApiClient client;
  Future<List<Map<String, dynamic>>> list() async {
    final data = (await client.request<List<dynamic>>('students/me/education'))
        .data;
    if (data == null) throw const FormatException('Missing education list');
    return data.map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<void> create(Map<String, dynamic> data) async {
    await client.request<void>(
      'students/me/education',
      method: 'POST',
      data: data,
    );
  }

  Future<void> update(String id, Map<String, dynamic> data) async {
    await client.request<void>(
      'students/me/education/$id',
      method: 'PATCH',
      data: data,
    );
  }

  Future<void> remove(String id) async {
    await client.request<void>('students/me/education/$id', method: 'DELETE');
  }
}
