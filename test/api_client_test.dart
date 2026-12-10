import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/core/network/api_error.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class MemoryStore implements TokenStore {
  SessionTokens? value;
  @override
  Future<void> clear() async => value = null;
  @override
  Future<SessionTokens?> read() async => value;
  @override
  Future<void> write(SessionTokens tokens) async => value = tokens;
}

class FailingStore implements TokenStore {
  @override
  Future<void> clear() async => throw StateError('storage unavailable');
  @override
  Future<SessionTokens?> read() async =>
      throw StateError('storage unavailable');
  @override
  Future<void> write(SessionTokens tokens) async =>
      throw StateError('storage unavailable');
}

void registerUncertainRefreshTest() {
  test('uncertain refresh is not retried after restoration', () async {
    final store = MemoryStore();
    var refreshes = 0;
    final main = Dio()
      ..httpClientAdapter = FakeAdapter(
        (_) async => jsonResponse(401, {'message': 'expired'}),
      );
    final refresh = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        refreshes++;
        throw DioException(
          requestOptions: request,
          type: DioExceptionType.connectionError,
        );
      });
    ApiClient create() => ApiClient(
      baseUrl: Uri.parse('https://example.com/api/v1'),
      tokenStore: store,
      dio: main,
      refreshDio: refresh,
    );
    final client = create();
    await client.setSession({'accessToken': 'old', 'refreshToken': 'old'});
    await expectLater(client.request('jobs'), throwsA(isA<DioException>()));
    expect(store.value?.refreshPending, isTrue);
    final restored = create();
    expect(await restored.restore(), isTrue);
    await expectLater(restored.request('jobs'), throwsStateError);
    expect(refreshes, 1);
  });
}

class FakeAdapter implements HttpClientAdapter {
  FakeAdapter(this.handler);
  final Future<ResponseBody> Function(RequestOptions) handler;
  @override
  void close({bool force = false}) {}
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) => handler(options);
}

ResponseBody jsonResponse(int code, Object value) => ResponseBody.fromString(
  jsonEncode(value),
  code,
  headers: {
    Headers.contentTypeHeader: ['application/json'],
  },
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  registerUncertainRefreshTest();
  test(
    'authentication status reflects restoration, login and storage failures',
    () async {
      final store = MemoryStore();
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.com/api/v1'),
        tokenStore: store,
      );
      expect(
        client.authenticationStatus.value,
        AuthenticationStatus.initializing,
      );
      expect(await client.restore(), isFalse);
      expect(
        client.authenticationStatus.value,
        AuthenticationStatus.unauthenticated,
      );
      await client.setSession({'accessToken': 'a', 'refreshToken': 'b'});
      expect(
        client.authenticationStatus.value,
        AuthenticationStatus.authenticated,
      );
      final restored = ApiClient(
        baseUrl: Uri.parse('https://example.com/api/v1'),
        tokenStore: store,
      );
      expect(await restored.restore(), isTrue);
      expect(
        restored.authenticationStatus.value,
        AuthenticationStatus.authenticated,
      );
      final failed = ApiClient(
        baseUrl: Uri.parse('https://example.com/api/v1'),
        tokenStore: FailingStore(),
      );
      await expectLater(failed.restore(), throwsStateError);
      expect(
        failed.authenticationStatus.value,
        AuthenticationStatus.recoveryRequired,
      );
    },
  );
  test(
    'response from prior session is rejected after switching accounts',
    () async {
      final gate = Completer<void>();
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.com/api/v1'),
        tokenStore: MemoryStore(),
        dio: Dio()
          ..httpClientAdapter = FakeAdapter((_) async {
            await gate.future;
            return jsonResponse(200, {'private': true});
          }),
        refreshDio: Dio(),
      );
      await client.setSession({'accessToken': 'old', 'refreshToken': 'old'});
      final pending = expectLater(
        client.request('students/me'),
        throwsStateError,
      );
      await client.setSession({'accessToken': 'new', 'refreshToken': 'new'});
      gate.complete();
      await pending;
    },
  );
  test('secure token store restores and deletes a credential pair', () async {
    FlutterSecureStorage.setMockInitialValues({});
    final store = SecureTokenStore();
    await store.write(const SessionTokens('test-access', 'test-refresh'));
    final tokens = await store.read();
    expect(tokens?.access, 'test-access');
    expect(tokens?.refresh, 'test-refresh');
    await store.clear();
    expect(await store.read(), isNull);
  });
  test(
    'multipart request and binary response use the configured transport',
    () async {
      final store = MemoryStore();
      var calls = 0;
      final dio = Dio()
        ..httpClientAdapter = FakeAdapter((request) async {
          calls++;
          expect(request.headers['Authorization'], 'Bearer access');
          if (request.method == 'POST') {
            expect(
              request.headers['content-type'].toString(),
              contains('multipart/form-data'),
            );
            return jsonResponse(201, {'id': 'cv'});
          }
          return ResponseBody.fromBytes([1, 2, 3], 200);
        });
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.com/api/v1'),
        tokenStore: store,
        dio: dio,
        refreshDio: Dio(),
      );
      await client.setSession({
        'accessToken': 'access',
        'refreshToken': 'refresh',
      });
      final upload = await client.request<Map<String, dynamic>>(
        'students/me/cvs',
        method: 'POST',
        data: FormData.fromMap({
          'file': MultipartFile.fromBytes([1, 2], filename: 'cv.pdf'),
        }),
      );
      expect(upload.data?['id'], 'cv');
      final download = await client.request<List<int>>(
        'students/me/cvs/cv/download',
        responseType: ResponseType.bytes,
      );
      expect(download.data, [1, 2, 3]);
      expect(calls, 2);
    },
  );
  test('maps backend validation and does not expose server error details', () {
    final options = RequestOptions(path: '/');
    DioException failure(int status, Object body) => DioException(
      requestOptions: options,
      response: Response(
        requestOptions: options,
        statusCode: status,
        data: body,
      ),
    );
    final validation = ApiError.fromException(
      failure(400, {
        'message': ['Email invalid', 'Password required'],
      }),
    );
    expect(validation.kind, ApiErrorKind.validation);
    expect(validation.message, contains('Email invalid'));
    final server = ApiError.fromException(
      failure(500, {'message': 'internal detail'}),
    );
    expect(server.kind, ApiErrorKind.server);
    expect(server.message, isNot(contains('internal detail')));
  });
  test('URL policy rejects credentials and production HTTP', () {
    expect(
      () => apiBaseUri('http://10.0.2.2:3001/api/v1', allowInsecure: false),
      throwsFormatException,
    );
    expect(
      () => apiBaseUri('https://user:pass@example.com'),
      throwsFormatException,
    );
    expect(apiBaseUri('https://example.com/api/v1').scheme, 'https');
  });

  test('concurrent and late 401 responses rotate once and retry with new access token', () async {
    final store = MemoryStore();
    final gate = Completer<void>();
    var refreshes = 0;
    final main = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        final header = request.headers['Authorization'];
        if (header == 'Bearer old') {
          return jsonResponse(401, {'message': 'expired'});
        }
        expect(header, 'Bearer new');
        return jsonResponse(200, {'ok': true});
      });
    final refresh = Dio()
      ..httpClientAdapter = FakeAdapter((request) async {
        refreshes++;
        await gate.future;
        return jsonResponse(200, {
          'accessToken': 'new',
          'refreshToken': 'rotated',
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.com/api/v1'),
      tokenStore: store,
      dio: main,
      refreshDio: refresh,
    );
    await client.setSession({'accessToken': 'old', 'refreshToken': 'original'});
    final first = client.request('jobs');
    final second = client.request('jobs');
    await Future<void>.delayed(const Duration(milliseconds: 20));
    gate.complete();
    await Future.wait([first, second]);
    expect(refreshes, 1);
    expect(store.value?.refresh, 'rotated');
  });

  test('a stale refresh cannot replace a different login', () async {
    final store = MemoryStore();
    final gate = Completer<void>();
    final main = Dio()
      ..httpClientAdapter = FakeAdapter(
        (_) async => jsonResponse(401, {'message': 'expired'}),
      );
    final refresh = Dio()
      ..httpClientAdapter = FakeAdapter((_) async {
        await gate.future;
        return jsonResponse(200, {
          'accessToken': 'stale',
          'refreshToken': 'stale',
        });
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.com/api/v1'),
      tokenStore: store,
      dio: main,
      refreshDio: refresh,
    );
    await client.setSession({'accessToken': 'old', 'refreshToken': 'old'});
    final oldRequest = client.request('jobs');
    final expectation = expectLater(oldRequest, throwsA(anything));
    await Future<void>.delayed(const Duration(milliseconds: 20));
    await client.setSession({'accessToken': 'other', 'refreshToken': 'other'});
    gate.complete();
    await expectation;
    expect(store.value?.access, 'other');
  });

  test('logout during refresh keeps local session cleared', () async {
    final store = MemoryStore();
    final gate = Completer<void>();
    final main = Dio()
      ..httpClientAdapter = FakeAdapter(
        (request) async => request.path == 'auth/logout'
            ? jsonResponse(200, {'status': 'logged_out'})
            : jsonResponse(401, {'message': 'expired'}),
      );
    final refresh = Dio()
      ..httpClientAdapter = FakeAdapter((_) async {
        await gate.future;
        return jsonResponse(200, {'accessToken': 'new', 'refreshToken': 'new'});
      });
    final client = ApiClient(
      baseUrl: Uri.parse('https://example.com/api/v1'),
      tokenStore: store,
      dio: main,
      refreshDio: refresh,
    );
    await client.setSession({'accessToken': 'old', 'refreshToken': 'old'});
    final pending = expectLater(client.request('jobs'), throwsA(anything));
    await Future<void>.delayed(const Duration(milliseconds: 20));
    await client.logout();
    gate.complete();
    await pending;
    expect(store.value, isNull);
  });

  test(
    'a rejected refresh clears the session and mutations are not replayed',
    () async {
      final store = MemoryStore();
      var writes = 0;
      final main = Dio()
        ..httpClientAdapter = FakeAdapter((_) async {
          writes++;
          return jsonResponse(401, {'message': 'expired'});
        });
      final refresh = Dio()
        ..httpClientAdapter = FakeAdapter(
          (_) async => jsonResponse(401, {'message': 'revoked'}),
        );
      final client = ApiClient(
        baseUrl: Uri.parse('https://example.com/api/v1'),
        tokenStore: store,
        dio: main,
        refreshDio: refresh,
      );
      await client.setSession({'accessToken': 'old', 'refreshToken': 'old'});
      await expectLater(
        client.request('jobs', method: 'POST'),
        throwsA(isA<DioException>()),
      );
      expect(writes, 1);
      expect(store.value, isNull);
    },
  );
}
