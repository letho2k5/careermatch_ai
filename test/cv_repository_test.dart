import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/cv/cv_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show FakeAdapter, MemoryStore, jsonResponse;

void main() {
  test('CV operations use authenticated backend routes', () async {
    final calls = <RequestOptions>[];
    final dio = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        calls.add(request);
        if (request.path.endsWith('/download')) {
          return ResponseBody.fromBytes([1, 2, 3], 200);
        }
        if (request.method == 'GET') return jsonResponse(200, []);
        return jsonResponse(200, {'id': 'cv', 'name': 'resume.pdf'});
      });
    final store = MemoryStore()
      ..value = const SessionTokens('access', 'refresh');
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.invalid/api/v1'),
      tokenStore: store,
      dio: dio,
    );
    await client.restore();
    final repository = CvRepository(client);
    await repository.list();
    await repository.upload(bytes: [37, 80, 68, 70], name: 'resume.pdf');
    await repository.rename('cv', 'renamed.pdf');
    await repository.setDefault('cv');
    expect(await repository.download('cv'), [1, 2, 3]);
    await repository.delete('cv');
    expect(calls[1].method, 'POST');
    expect(calls[1].data, isA<FormData>());
    final multipart = calls[1].data as FormData;
    expect(multipart.files.single.key, 'file');
    expect(
      multipart.files.single.value.contentType.toString(),
      'application/pdf',
    );
    await expectLater(
      repository.upload(bytes: [1], name: 'resume.doc'),
      throwsFormatException,
    );
    expect(calls[2].data, {'name': 'renamed.pdf'});
    expect(calls[3].path, 'students/me/cvs/cv/default');
    expect(calls[4].path, 'students/me/cvs/cv/download');
    expect(calls[5].method, 'DELETE');
    expect(
      calls.every((r) => r.headers['Authorization'] == 'Bearer access'),
      isTrue,
    );
  });
}
