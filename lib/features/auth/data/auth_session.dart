import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../admin/state/admin_operations_state.dart';
import '../../career_guidance/state/career_guidance_state.dart';
import '../../employer/state/employer_demo_state.dart';
import '../../jobs/state/job_application_state.dart';
import '../../jobs/state/job_discovery_state.dart';
import '../../student_profile/student_draft.dart';
import 'auth_repository.dart';

enum SessionPhase { initializing, signedOut, signedIn, expired, unavailable }

/// Session presence is confirmed with /auth/me, not inferred from stored tokens.
class AuthSession extends ChangeNotifier {
  AuthSession(this.client, this.repository, {this.clearUserData}) {
    client.authenticationStatus.addListener(_onClientStatus);
  }

  final ApiClient client;
  final AuthRepository repository;
  final VoidCallback? clearUserData;
  SessionPhase phase = SessionPhase.initializing;
  CurrentAccount? account;
  int _epoch = 0;
  bool _disposed = false;

  void _publish(SessionPhase next, [CurrentAccount? user]) {
    if (_disposed) return;
    phase = next;
    account = user;
    notifyListeners();
  }

  void _onClientStatus() {
    switch (client.authenticationStatus.value) {
      case AuthenticationStatus.expired:
        _epoch++;
        clearUserData?.call();
        _publish(SessionPhase.expired);
      case AuthenticationStatus.recoveryRequired:
        _epoch++;
        _publish(SessionPhase.unavailable);
      default:
        break;
    }
  }

  Future<void> restore() async {
    final epoch = ++_epoch;
    _publish(SessionPhase.initializing);
    try {
      final hasCredentials = await client.restore();
      if (epoch != _epoch || _disposed) return;
      if (!hasCredentials) {
        _publish(SessionPhase.signedOut);
        return;
      }
      if (client.authenticationStatus.value ==
          AuthenticationStatus.recoveryRequired) {
        _publish(SessionPhase.unavailable);
        return;
      }
      final user = await repository.currentAccount();
      if (epoch == _epoch && !_disposed) {
        clearUserData?.call();
        _publish(SessionPhase.signedIn, user);
      }
    } catch (_) {
      if (epoch == _epoch && !_disposed) {
        _publish(
          client.authenticationStatus.value == AuthenticationStatus.expired
              ? SessionPhase.expired
              : SessionPhase.unavailable,
        );
      }
    }
  }

  Future<CurrentAccount> login(String email, String password) async {
    final epoch = ++_epoch;
    clearUserData?.call();
    _publish(SessionPhase.initializing);
    try {
      // A failed account switch must not leave the prior account restorable.
      try {
        await client.logout();
      } catch (_) {
        if (client.authenticationStatus.value ==
            AuthenticationStatus.recoveryRequired) {
          rethrow;
        }
        // Local credentials were removed; remote logout may have failed offline.
      }
      if (epoch != _epoch || _disposed) throw StateError('Session changed');
      final user = await repository.login(
        email,
        password,
        isCurrent: () => !_disposed && epoch == _epoch,
      );
      if (epoch != _epoch || _disposed) throw StateError('Session changed');
      _publish(SessionPhase.signedIn, user);
      return user;
    } catch (_) {
      if (epoch == _epoch && !_disposed) _publish(SessionPhase.signedOut);
      rethrow;
    }
  }

  Future<void> logout() async {
    ++_epoch;
    clearUserData?.call();
    _publish(SessionPhase.signedOut);
    await repository.logout();
  }

  @override
  void dispose() {
    _disposed = true;
    _epoch++;
    client.authenticationStatus.removeListener(_onClientStatus);
    super.dispose();
  }
}

final authSessionProvider = Provider<AuthSession>((ref) {
  final session = AuthSession(
    ref.watch(apiClientProvider),
    ref.watch(authRepositoryProvider),
    clearUserData: () {
      ref.invalidate(careerDraftProvider);
      ref
          .read(careerDraftProvider.notifier)
          .update(
            const CareerDraft(
              targetRoles: [],
              hardSkills: {},
              softSkills: [],
              extractedSkills: {},
              suspectedSkills: [],
            ),
          );
      ref.invalidate(jobDiscoveryProvider);
      ref.invalidate(jobApplicationProvider);
      ref.invalidate(careerGuidanceProvider);
      ref.invalidate(employerDemoProvider);
      ref.invalidate(adminOperationsProvider);
    },
  );
  ref.onDispose(session.dispose);
  return session;
});

String accountHome(AccountRole role) => switch (role) {
  AccountRole.student => '/student-home',
  AccountRole.employer => '/employer/dashboard',
  AccountRole.admin => '/admin/dashboard',
};
