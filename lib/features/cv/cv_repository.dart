import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';

import 'dart:typed_data';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final cvRepositoryProvider = Provider<CvRepository>(
  (ref) => CvRepository(ref.watch(apiClientProvider)),
);

class CvRepository {
  CvRepository(this.client);
  final ApiClient client;
  static const _base = 'students/me/cvs';

  Future<List<dynamic>> list() async =>
      (await client.request<List<dynamic>>(_base)).data ??
      (throw const FormatException('Missing CV list'));

  Future<Map<String, dynamic>> upload({
    required List<int> bytes,
    required String name,
    ProgressCallback? onProgress,
  }) async {
    final lower = name.toLowerCase();
    final mime = lower.endsWith('.pdf')
        ? 'application/pdf'
        : lower.endsWith('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : null;
    if (mime == null || bytes.isEmpty || bytes.length > 10 * 1024 * 1024) {
      throw const FormatException('Unsupported CV format or size');
    }
    final file = MultipartFile.fromBytes(
      bytes,
      filename: name,
      contentType: DioMediaType.parse(mime),
    );
    final response = await client.request<Map<String, dynamic>>(
      _base,
      method: 'POST',
      data: FormData.fromMap({'file': file}),
      onSendProgress: onProgress,
    );
    return response.data ??
        (throw const FormatException('Missing CV response'));
  }

  Future<Map<String, dynamic>> detail(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}');
  Future<Uint8List> download(String id) async {
    final data = (await client.request<List<int>>(
      '$_base/${Uri.encodeComponent(id)}/download',
      responseType: ResponseType.bytes,
    )).data;
    if (data == null) throw const FormatException('Missing CV file');
    return Uint8List.fromList(data);
  }

  Future<Map<String, dynamic>> rename(String id, String name) => _map(
    '$_base/${Uri.encodeComponent(id)}',
    method: 'PATCH',
    data: {'name': name},
  );
  Future<Map<String, dynamic>> setDefault(String id) =>
      _map('$_base/${Uri.encodeComponent(id)}/default', method: 'PATCH');
  Future<void> delete(String id) async {
    await client.request<void>(
      '$_base/${Uri.encodeComponent(id)}',
      method: 'DELETE',
    );
  }

  Future<Map<String, dynamic>> _map(
    String path, {
    String method = 'GET',
    Object? data,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        method: method,
        data: data,
      )).data ??
      (throw const FormatException('Missing CV response'));
}
