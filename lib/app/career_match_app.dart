import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';
import '../features/auth/data/auth_session.dart';
import 'app_router.dart';

class CareerMatchApp extends ConsumerStatefulWidget {
  const CareerMatchApp({super.key, this.router});

  /// Allows isolated widget tests to supply their own router.
  final GoRouter? router;

  @override
  ConsumerState<CareerMatchApp> createState() => _CareerMatchAppState();
}

class _CareerMatchAppState extends ConsumerState<CareerMatchApp> {
  late final GoRouter _router;

  @override
  void initState() {
    super.initState();
    if (widget.router != null) {
      _router = widget.router!;
    } else {
      AuthSession? session;
      try {
        session = ref.read(authSessionProvider);
      } catch (_) {
        // Missing configuration must fail closed; splash shows the error.
      }
      _router = createProtectedAppRouter(session);
    }
  }

  @override
  void dispose() {
    if (widget.router == null) _router.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'CareerMatch AI',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      routerConfig: _router,
    );
  }
}
