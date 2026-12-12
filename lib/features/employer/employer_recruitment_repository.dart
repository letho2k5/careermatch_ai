import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/network/api_client.dart';
import '../auth/data/auth_repository.dart';

final employerRecruitmentRepositoryProvider =
    Provider<EmployerRecruitmentRepository>(
      (ref) => EmployerRecruitmentRepository(ref.watch(apiClientProvider)),
    );

class EmployerRecruitmentRepository {
  EmployerRecruitmentRepository(this.client);
  final ApiClient client;
  static const _jobs = 'employers/me/jobs';
  static const _applications = 'employers/me/applications';

  Future<Map<String, dynamic>> jobs({
    int page = 1,
    int limit = 20,
    String? search,
    String? status,
  }) => _map(
    _jobs,
    query: {'page': page, 'limit': limit, 'search': ?search, 'status': ?status},
  );
  Future<Map<String, dynamic>> job(String id) =>
      _map('$_jobs/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> createJob(Map<String, dynamic> body) =>
      _map(_jobs, method: 'POST', body: body);
  Future<Map<String, dynamic>> updateJob(
    String id,
    Map<String, dynamic> body,
  ) => _map('$_jobs/${Uri.encodeComponent(id)}', method: 'PATCH', body: body);
  Future<Map<String, dynamic>> submitJob(String id) =>
      _transition(id, 'submit');
  Future<Map<String, dynamic>> closeJob(String id) => _transition(id, 'close');
  Future<Map<String, dynamic>> reopenJob(String id) =>
      _transition(id, 'reopen');
  Future<Map<String, dynamic>> _transition(String id, String operation) =>
      _map('$_jobs/${Uri.encodeComponent(id)}/$operation', method: 'POST');
  Future<void> deleteDraft(String id) async {
    await client.request<void>(
      '$_jobs/${Uri.encodeComponent(id)}',
      method: 'DELETE',
    );
  }

  Future<Map<String, dynamic>> candidates({
    String? jobId,
    int page = 1,
    int limit = 20,
    String? keyword,
    String? status,
  }) => _map(
    jobId == null
        ? _applications
        : '$_jobs/${Uri.encodeComponent(jobId)}/applications',
    query: {
      'page': page,
      'limit': limit,
      'keyword': ?keyword,
      'status': ?status,
    },
  );
  Future<Map<String, dynamic>> candidate(String id) =>
      _map('$_applications/${Uri.encodeComponent(id)}');
  Future<Map<String, dynamic>> updateCandidate(
    String id,
    String status, {
    String? note,
  }) => _map(
    '$_applications/${Uri.encodeComponent(id)}/status',
    method: 'PATCH',
    body: {'status': status, 'note': ?note},
  );
  Future<List<dynamic>> candidateHistory(String id) async =>
      (await client.request<List<dynamic>>(
        '$_applications/${Uri.encodeComponent(id)}/history',
      )).data ??
      (throw const FormatException('Missing history'));
  Future<Uint8List> downloadCandidateCv(String id) async {
    final data = (await client.request<List<int>>(
      '$_applications/${Uri.encodeComponent(id)}/cv/download',
      responseType: ResponseType.bytes,
    )).data;
    if (data == null) throw const FormatException('Missing CV');
    return Uint8List.fromList(data);
  }

  Future<Map<String, dynamic>> _map(
    String path, {
    String method = 'GET',
    Object? body,
    Map<String, dynamic>? query,
  }) async =>
      (await client.request<Map<String, dynamic>>(
        path,
        method: method,
        data: body,
        query: query,
      )).data ??
      (throw const FormatException('Missing response'));
}
