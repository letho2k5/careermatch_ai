import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/data/auth_session.dart';
import 'admin_api_notifications_screen.dart';

class NotificationBell extends ConsumerWidget {
  const NotificationBell({required this.onUnavailable, super.key});
  final VoidCallback onUnavailable;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final signedIn =
        ProviderScope.containerOf(
          context,
          listen: false,
        ).exists(authSessionProvider) &&
        ref.read(authSessionProvider).phase == SessionPhase.signedIn;
    final count = signedIn ? ref.watch(notificationUnreadProvider).value : null;
    return IconButton(
      tooltip: 'Thông báo',
      onPressed: signedIn
          ? () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => const AdminApiNotificationsScreen(admin: false),
              ),
            )
          : onUnavailable,
      icon: Badge(
        isLabelVisible: count != null && count > 0,
        label: Text('${count ?? 0}'),
        child: const Icon(Icons.notifications_none),
      ),
    );
  }
}
