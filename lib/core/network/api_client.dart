import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Pass the API origin and prefix with --dart-define=API_BASE_URL=... .
const configuredApiBaseUrl = String.fromEnvironment('API_BASE_URL');

enum AuthenticationStatus {
  initializing,
  authenticated,
  unauthenticated,
  expired,
  recoveryRequired,
}

/// Credentials are stored together so a rotated pair cannot be partially saved.
class SessionTokens {
  const SessionTokens(this.access, this.refresh, {this.refreshPending = false});
  final String access;
  final String refresh;
  final bool refreshPending;

  factory SessionTokens.fromJson(Map<String, dynamic> json) {
    final access = json['accessToken'];
    final refresh = json['refreshToken'];
    if (access is! String ||
        access.isEmpty ||
        refresh is! String ||
        refresh.isEmpty) {
      throw const FormatException('Invalid session response');
    }
    return SessionTokens(
      access,
      refresh,
      refreshPending: json['refreshPending'] == true,
    );
  }

  Map<String, Object> toJson() => {
    'accessToken': access,
    'refreshToken': refresh,
    'refreshPending': refreshPending,
  };
}

abstract interface class TokenStore {
  Future<SessionTokens?> read();
  Future<void> write(SessionTokens tokens);
  Future<void> clear();
}

class SecureTokenStore implements TokenStore {
  SecureTokenStore([FlutterSecureStorage? storage])
    : _storage = storage ?? const FlutterSecureStorage();
  final FlutterSecureStorage _storage;
  static const _key = 'careermatch.session';

  @override
  Future<SessionTokens?> read() async {
    final value = await _storage.read(key: _key);
    if (value == null) return null;
    try {
      return SessionTokens.fromJson(jsonDecode(value) as Map<String, dynamic>);
    } on FormatException {
      await clear();
      return null;
    } on TypeError {
      await clear();
      return null;
    }
  }

  @override
  Future<void> write(SessionTokens tokens) =>
      _storage.write(key: _key, value: jsonEncode(tokens.toJson()));
  @override
  Future<void> clear() => _storage.delete(key: _key);
}

/// An explicit URL is required. Release builds only accept HTTPS.
Uri apiBaseUri(String value, {bool allowInsecure = !kReleaseMode}) {
  final uri = Uri.tryParse(value);
  if (uri == null ||
      !uri.hasAuthority ||
      uri.userInfo.isNotEmpty ||
      (uri.scheme != 'https' && !(allowInsecure && uri.scheme == 'http')) ||
      uri.hasQuery ||
      uri.hasFragment) {
    throw const FormatException('Configure a valid HTTPS API URL');
  }
  return uri;
}

class ApiClient {
  ApiClient({
    required Uri baseUrl,
    required TokenStore tokenStore,
    Dio? dio,
    Dio? refreshDio,
  }) : _store = tokenStore,
       _dio = dio ?? Dio(),
       _refreshDio = refreshDio ?? Dio() {
    final url = apiBaseUri(baseUrl.toString())
        .toString()
        .replaceFirst(RegExp(r'/+$'), '');
    for (final client in [_dio, _refreshDio]) {
      client.options.baseUrl = '$url/';
      client.options.connectTimeout = const Duration(seconds: 15);
      client.options.receiveTimeout = const Duration(seconds: 30);
      client.options.followRedirects = false;
    }
  }

  final TokenStore _store;
  final Dio _dio;
  final Dio _refreshDio;
  SessionTokens? _tokens;
  Future<SessionTokens>? _refreshing;
  int _generation = 0;
  Future<void> _storageTail = Future.value();
  bool _refreshOutcomeUnknown = false;
  final ValueNotifier<AuthenticationStatus> _status = ValueNotifier(
    AuthenticationStatus.initializing,
  );

  /// An authenticated status means credentials are present; the server still
  /// authorizes every request and must verify the current user on restoration.
  ValueListenable<AuthenticationStatus> get authenticationStatus => _status;

  Future<void> _serializeStorage(Future<void> Function() operation) {
    final result = _storageTail.then((_) => operation());
    _storageTail = result.then((_) {}, onError: (Object _, StackTrace _) {});
    return result;
  }

  Future<bool> restore() async {
    final generation = _generation;
    SessionTokens? restored;
    try {
      await _serializeStorage(() async {
        restored = await _store.read();
      });
    } catch (_) {
      if (generation == _generation) {
        _status.value = AuthenticationStatus.recoveryRequired;
      }
      rethrow;
    }
    if (generation != _generation) return _tokens != null;
    _tokens = restored;
    _refreshOutcomeUnknown = restored?.refreshPending ?? false;
    _status.value = restored == null
        ? AuthenticationStatus.unauthenticated
        : _refreshOutcomeUnknown
        ? AuthenticationStatus.recoveryRequired
        : AuthenticationStatus.authenticated;
    return _tokens != null;
  }

  Future<void> setSession(Map<String, dynamic> response) async {
    final tokens = SessionTokens.fromJson(response);
    final generation = ++_generation;
    _tokens = null;
    _refreshing = null;
    _refreshOutcomeUnknown = false;
    _status.value = AuthenticationStatus.initializing;
    try {
      await _serializeStorage(() async {
        if (generation != _generation) return;
        await _store.write(tokens);
        if (generation == _generation) {
          _tokens = tokens;
          _status.value = AuthenticationStatus.authenticated;
        }
      });
    } catch (_) {
      if (generation == _generation) {
        _status.value = AuthenticationStatus.recoveryRequired;
        try {
          await _serializeStorage(() async {
            if (generation == _generation) await _store.clear();
          });
        } catch (_) {
          // The original secure storage error is propagated to the caller.
        }
      }
      rethrow;
    }
  }

  Future<SessionTokens> _refresh() {
    if (_refreshOutcomeUnknown) {
      throw StateError('Refresh outcome unknown; sign in again');
    }
    final existing = _refreshing;
    if (existing != null) return existing;
    late final Future<SessionTokens> running;
    running = _rotate().whenComplete(() {
      if (identical(_refreshing, running)) _refreshing = null;
    });
    return _refreshing = running;
  }

  Future<SessionTokens> _rotate() async {
    final current = _tokens;
    if (current == null) throw StateError('No session');
    final generation = _generation;
    try {
      // Record intent before sending: a lost response can mean the server has
      // already consumed the old one-time refresh token.
      await _serializeStorage(() async {
        if (generation != _generation) throw StateError('Session changed');
        await _store.write(
          SessionTokens(current.access, current.refresh, refreshPending: true),
        );
      });
      if (generation != _generation) throw StateError('Session changed');
      final response = await _refreshDio.post<Map<String, dynamic>>(
        'auth/refresh',
        data: {'refreshToken': current.refresh},
      );
      final replacement = SessionTokens.fromJson(response.data!);
      if (generation != _generation) throw StateError('Session changed');
      await _serializeStorage(() async {
        if (generation != _generation) throw StateError('Session changed');
        await _store.write(replacement);
        if (generation != _generation) throw StateError('Session changed');
        _tokens = replacement;
      });
      return replacement;
    } catch (error) {
      if (generation == _generation &&
          error is DioException &&
          error.response?.statusCode == 401) {
        final invalidated = ++_generation;
        _tokens = null;
        _status.value = AuthenticationStatus.expired;
        await _serializeStorage(() async {
          if (invalidated == _generation) await _store.clear();
        });
      } else if (generation == _generation) {
        // Rotation may have succeeded server-side even when its reply was lost.
        // Do not retry the old refresh token until the user signs in again.
        _refreshOutcomeUnknown = true;
        _status.value = AuthenticationStatus.recoveryRequired;
      }
      rethrow;
    }
  }

  Future<Response<T>> request<T>(
    String path, {
    String method = 'GET',
    Object? data,
    Map<String, dynamic>? query,
    ResponseType? responseType,
    bool authenticated = true,
    CancelToken? cancelToken,
    ProgressCallback? onSendProgress,
  }) async {
    if (path.startsWith('/') ||
        Uri.parse(path).hasScheme ||
        path.startsWith('//')) {
      throw ArgumentError('Expected a relative API path');
    }
    final generation = _generation;
    final sentTokens = _tokens;
    Future<Response<T>> send(SessionTokens? tokens) => _dio.request<T>(
      path,
      data: data is FormData ? data.clone() : data,
      queryParameters: query,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      options: Options(
        method: method,
        responseType: responseType,
        headers: {
          if (authenticated && tokens != null)
            'Authorization': 'Bearer ${tokens.access}',
        },
      ),
    );
    try {
      final response = await send(sentTokens);
      if (authenticated && generation != _generation) {
        throw StateError('Session changed');
      }
      return response;
    } on DioException catch (error) {
      if (!authenticated ||
          error.response?.statusCode != 401 ||
          sentTokens == null ||
          cancelToken?.isCancelled == true ||
          generation != _generation) {
        rethrow;
      }
      final replacement = identical(_tokens, sentTokens)
          ? await _refresh()
          : _tokens;
      if (cancelToken?.isCancelled == true) {
        throw DioException(
          requestOptions: error.requestOptions,
          type: DioExceptionType.cancel,
        );
      }
      if (generation != _generation || replacement == null) rethrow;
      // Replaying uploads and other writes can duplicate a completed operation.
      if (method.toUpperCase() != 'GET') rethrow;
      final response = await send(replacement);
      if (generation != _generation) throw StateError('Session changed');
      return response;
    }
  }

  Future<void> logout() async {
    final tokens = _tokens;
    final generation = ++_generation;
    _tokens = null;
    _refreshing = null;
    _refreshOutcomeUnknown = false;
    _status.value = AuthenticationStatus.unauthenticated;
    try {
      await _serializeStorage(() async {
        if (generation == _generation) await _store.clear();
      });
    } catch (_) {
      if (generation == _generation) {
        _status.value = AuthenticationStatus.recoveryRequired;
      }
      rethrow;
    }
    if (tokens != null) {
      await _dio.post<void>(
        'auth/logout',
        options: Options(headers: {'Authorization': 'Bearer ${tokens.access}'}),
      );
    }
  }
}
