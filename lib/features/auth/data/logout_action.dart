import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'auth_session.dart';

Future<void> logoutToLogin(
  BuildContext context,
  WidgetRef ref,
  String path,
) async {
  var failed = false;
  try {
    await ref.read(authSessionProvider).logout();
  } catch (_) {
    failed = true;
  }
  if (!context.mounted) return;
  context.go(path);
  if (failed) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Không thể xác nhận hoàn tất đăng xuất. Hãy kiểm tra kết nối và bộ nhớ an toàn.',
        ),
      ),
    );
  }
}
