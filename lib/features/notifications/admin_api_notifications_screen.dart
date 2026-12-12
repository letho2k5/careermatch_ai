import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../admin/widgets/admin_widgets.dart';
import '../auth/data/auth_repository.dart';
import '../auth/data/auth_session.dart';
import '../reports/my_reports_screen.dart';
import 'notification_repository.dart';

String? notificationDestination(AccountRole? role, Object? rawData) {
  if (rawData is! Map) return null;
  String? id(String key) {
    final value = rawData[key];
    if (value is! String || value.isEmpty) return null;
    return Uri.encodeComponent(value);
  }

  final job = id('jobId');
  final application = id('applicationId');
  final report = id('reportId');
  return switch (role) {
    AccountRole.student when application != null =>
      '/applications/$application',
    AccountRole.student when job != null => '/jobs/$job',
    AccountRole.employer when job != null => '/employer/jobs/$job',
    AccountRole.employer when application != null =>
      '/employer/candidates/$application',
    AccountRole.admin when report != null => '/admin/reports/$report',
    AccountRole.admin when job != null => '/admin/jobs/$job/review',
    _ => null,
  };
}

final _notifications = FutureProvider.autoDispose
    .family<Map<String, dynamic>, int>(
      (ref, page) => ref.watch(notificationRepositoryProvider).list(page: page),
    );
final notificationUnreadProvider = FutureProvider.autoDispose<int>(
  (ref) => ref.watch(notificationRepositoryProvider).unreadCount(),
);

class AdminApiNotificationsScreen extends ConsumerStatefulWidget {
  const AdminApiNotificationsScreen({this.admin = true, super.key});
  final bool admin;
  @override
  ConsumerState<AdminApiNotificationsScreen> createState() =>
      _AdminApiNotificationsScreenState();
}

class _AdminApiNotificationsScreenState
    extends ConsumerState<AdminApiNotificationsScreen> {
  int page = 1;
  bool busy = false;

  Future<void> openNotice(String id, bool unread) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      final repo = ref.read(notificationRepositoryProvider);
      final notice = await repo.detail(id);
      if (unread) await repo.markRead(id);
      if (!mounted) return;
      ref.invalidate(_notifications);
      ref.invalidate(notificationUnreadProvider);
      final container = ProviderScope.containerOf(context, listen: false);
      final session = container.exists(authSessionProvider)
          ? ref.read(authSessionProvider)
          : null;
      final destination = session?.phase == SessionPhase.signedIn
          ? notificationDestination(session?.account?.role, notice['data'])
          : null;
      final noticeData = notice['data'];
      final ownReport =
          session?.phase == SessionPhase.signedIn &&
          session?.account?.role != AccountRole.admin &&
          noticeData is Map &&
          noticeData['reportId'] is String;
      final open = await showDialog<bool>(
        context: context,
        builder: (dialog) => AlertDialog(
          title: Text(notice['title'] as String),
          content: SingleChildScrollView(child: Text(notice['body'] as String)),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialog),
              child: const Text('Đóng'),
            ),
            if (destination != null || ownReport)
              TextButton(
                onPressed: () => Navigator.pop(dialog, true),
                child: const Text('Xem chi tiết'),
              ),
          ],
        ),
      );
      if (mounted && open == true && destination != null) {
        context.go(destination);
      } else if (mounted && open == true && ownReport) {
        await Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => const MyReportsScreen()),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không tải được thông báo. Thử lại.')),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> action(Future<Object?> Function() call) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await call();
      ref.invalidate(_notifications);
      ref.invalidate(notificationUnreadProvider);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể cập nhật thông báo. Vui lòng thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final repo = ref.read(notificationRepositoryProvider);
    final content = ref
        .watch(_notifications(page))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_notifications(page)),
              child: const Text('Không tải được thông báo. Thử lại'),
            ),
          ),
          data: (response) {
            final items = (response['data'] as List)
                .cast<Map<String, dynamic>>();
            final pages = response['totalPages'] as int;
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                ref
                    .watch(notificationUnreadProvider)
                    .when(
                      data: (count) => Text('Chưa đọc: $count'),
                      loading: () => const LinearProgressIndicator(),
                      error: (_, _) => TextButton(
                        onPressed: () =>
                            ref.invalidate(notificationUnreadProvider),
                        child: const Text('Thử tải số chưa đọc'),
                      ),
                    ),
                TextButton(
                  onPressed: busy ? null : () => action(repo.markAllRead),
                  child: const Text('Đánh dấu tất cả đã đọc'),
                ),
                if (!widget.admin)
                  TextButton(
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const MyReportsScreen(),
                      ),
                    ),
                    child: const Text('Báo cáo của tôi'),
                  ),
                if (items.isEmpty) const Text('Không có thông báo.'),
                for (final item in items)
                  Card(
                    child: ListTile(
                      title: Text(item['title'] as String),
                      subtitle: Text(item['body'] as String),
                      leading: Icon(
                        item['readAt'] == null
                            ? Icons.mark_email_unread_outlined
                            : Icons.mark_email_read_outlined,
                      ),
                      onTap: busy
                          ? null
                          : () => openNotice(
                              item['id'] as String,
                              item['readAt'] == null,
                            ),
                      trailing: IconButton(
                        tooltip: 'Xóa thông báo',
                        onPressed: busy
                            ? null
                            : () => action(
                                () => repo.delete(item['id'] as String),
                              ),
                        icon: const Icon(Icons.delete_outline),
                      ),
                    ),
                  ),
                if (pages > 1)
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      TextButton(
                        onPressed: page > 1
                            ? () => setState(() => page--)
                            : null,
                        child: const Text('Trước'),
                      ),
                      Text('$page / $pages'),
                      TextButton(
                        onPressed: page < pages
                            ? () => setState(() => page++)
                            : null,
                        child: const Text('Tiếp'),
                      ),
                    ],
                  ),
              ],
            );
          },
        );
    return widget.admin
        ? AdminPage(title: 'Trung tâm thông báo', child: content)
        : Scaffold(
            appBar: AppBar(title: const Text('Thông báo')),
            body: SafeArea(child: content),
          );
  }
}
