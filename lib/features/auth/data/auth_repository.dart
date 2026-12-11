import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';

enum AccountRole { student, employer, admin }

class CurrentAccount {
  const CurrentAccount({
    required this.id,
    required this.email,
    required this.role,
  });
  final String id;
  final String email;
  final AccountRole role;

  factory CurrentAccount.fromJson(Map<String, dynamic> json) {
    final id = json['id'];
    final email = json['email'];
    final role = switch (json['role']) {
      'STUDENT' => AccountRole.student,
      'EMPLOYER' => AccountRole.employer,
      'ADMIN' => AccountRole.admin,
      _ => throw const FormatException('Invalid account role'),
    };
    if (id is! String || id.isEmpty || email is! String || email.isEmpty) {
      throw const FormatException('Invalid account response');
    }
    return CurrentAccount(id: id, email: email, role: role);
  }
}

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(
    baseUrl: apiBaseUri(configuredApiBaseUrl),
    tokenStore: SecureTokenStore(),
  );
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(ref.watch(apiClientProvider));
});

class AuthRepository {
  AuthRepository(this._client);
  final ApiClient _client;

  Future<CurrentAccount> login(
    String email,
    String password, {
    bool Function()? isCurrent,
  }) async {
    final response = await _client.request<Map<String, dynamic>>(
      'auth/login',
      method: 'POST',
      authenticated: false,
      data: {'email': email.trim(), 'password': password},
    );
    final body = response.data;
    if (body == null) throw const FormatException('Invalid login response');
    if (isCurrent != null && !isCurrent()) throw StateError('Session changed');
    await _client.setSession(body);
    if (isCurrent != null && !isCurrent()) throw StateError('Session changed');
    return currentAccount();
  }

  Future<CurrentAccount> currentAccount() async {
    final response = await _client.request<Map<String, dynamic>>('auth/me');
    final body = response.data;
    if (body == null) throw const FormatException('Invalid account response');
    return CurrentAccount.fromJson(body);
  }

  Future<void> register(String email, String password, AccountRole role) async {
    if (role == AccountRole.admin) {
      throw ArgumentError('Public admin registration is not allowed');
    }
    await _client.request<void>(
      'auth/register',
      method: 'POST',
      authenticated: false,
      data: {
        'email': email.trim(),
        'password': password,
        'role': role == AccountRole.student ? 'STUDENT' : 'EMPLOYER',
      },
    );
  }

  Future<void> verifyEmail(String token) =>
      _post('auth/verify-email', {'token': token});
  Future<void> resendVerification(String email) =>
      _post('auth/resend-verification', {'email': email.trim()});
  Future<void> forgotPassword(String email) =>
      _post('auth/forgot-password', {'email': email.trim()});
  Future<void> resetPassword(String token, String password) =>
      _post('auth/reset-password', {'token': token, 'password': password});
  Future<void> logout() => _client.logout();

  Future<void> _post(String path, Map<String, dynamic> data) async {
    await _client.request<void>(
      path,
      method: 'POST',
      authenticated: false,
      data: data,
    );
  }
}
