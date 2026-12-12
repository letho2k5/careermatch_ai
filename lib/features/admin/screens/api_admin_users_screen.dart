import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../admin_users_repository.dart';
import '../widgets/admin_widgets.dart';

typedef _Query = ({int page, String search, String? role, String? status});
final _users = FutureProvider.autoDispose.family<Map<String, dynamic>, _Query>(
  (ref, query) => ref
      .watch(adminUsersRepositoryProvider)
      .list(
        page: query.page,
        search: query.search.isEmpty ? null : query.search,
        role: query.role,
        status: query.status,
      ),
);
final _user = FutureProvider.autoDispose.family<Map<String, dynamic>, String>(
  (ref, id) => ref.watch(adminUsersRepositoryProvider).detail(id),
);
final _history = FutureProvider.autoDispose.family<List<dynamic>, String>(
  (ref, id) => ref.watch(adminUsersRepositoryProvider).history(id),
);

class ApiAdminUsersScreen extends ConsumerStatefulWidget {
  const ApiAdminUsersScreen({super.key});
  @override
  ConsumerState<ApiAdminUsersScreen> createState() =>
      _ApiAdminUsersScreenState();
}

class _ApiAdminUsersScreenState extends ConsumerState<ApiAdminUsersScreen> {
  final searchController = TextEditingController();
  int page = 1;
  String search = '';
  String? role, status;
  @override
  void dispose() {
    searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = (page: page, search: search, role: role, status: status);
    return AdminPage(
      title: 'Quản lý người dùng',
      child: ref
          .watch(_users(query))
          .when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, _) => Center(
              child: TextButton(
                onPressed: () => ref.invalidate(_users(query)),
                child: const Text('Không tải được người dùng. Thử lại'),
              ),
            ),
            data: (result) {
              final rows = (result['data'] as List)
                  .cast<Map<String, dynamic>>();
              final total = result['total'] as int,
                  limit = result['limit'] as int;
              final pages = (total / limit).ceil();
              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  TextField(
                    controller: searchController,
                    decoration: const InputDecoration(
                      labelText: 'Tìm người dùng',
                    ),
                    onSubmitted: (value) => setState(() {
                      search = value.trim();
                      page = 1;
                    }),
                  ),
                  DropdownButtonFormField<String>(
                    initialValue: role ?? '',
                    decoration: const InputDecoration(labelText: 'Vai trò'),
                    items: [
                      const DropdownMenuItem(value: '', child: Text('Tất cả')),
                      for (final value in [
                        'STUDENT',
                        'EMPLOYER',
                        'ADMIN',
                        'ADVISOR',
                      ])
                        DropdownMenuItem(value: value, child: Text(value)),
                    ],
                    onChanged: (value) => setState(() {
                      role = value == '' ? null : value;
                      page = 1;
                    }),
                  ),
                  DropdownButtonFormField<String>(
                    initialValue: status ?? '',
                    decoration: const InputDecoration(labelText: 'Trạng thái'),
                    items: [
                      const DropdownMenuItem(value: '', child: Text('Tất cả')),
                      for (final value in [
                        'ACTIVE',
                        'SUSPENDED',
                        'PENDING_EMAIL_VERIFICATION',
                        'DELETED',
                      ])
                        DropdownMenuItem(value: value, child: Text(value)),
                    ],
                    onChanged: (value) => setState(() {
                      status = value == '' ? null : value;
                      page = 1;
                    }),
                  ),
                  Text('$total tài khoản'),
                  if (rows.isEmpty) const Text('Không có tài khoản phù hợp.'),
                  for (final user in rows)
                    Card(
                      child: ListTile(
                        title: Text(user['email'] as String),
                        subtitle: Text('${user['role']} · ${user['status']}'),
                        onTap: () => context.push('/admin/users/${user['id']}'),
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
          ),
    );
  }
}

class ApiAdminUserDetailScreen extends ConsumerStatefulWidget {
  const ApiAdminUserDetailScreen({required this.id, super.key});
  final String id;
  @override
  ConsumerState<ApiAdminUserDetailScreen> createState() =>
      _ApiAdminUserDetailScreenState();
}

class _ApiAdminUserDetailScreenState
    extends ConsumerState<ApiAdminUserDetailScreen> {
  bool busy = false;
  Future<void> change(String status) async {
    final controller = TextEditingController();
    final route = DialogRoute<String>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(
          status == 'SUSPENDED' ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?',
        ),
        content: TextField(
          controller: controller,
          maxLength: 500,
          decoration: const InputDecoration(
            labelText: 'Lý do (ít nhất 3 ký tự)',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () {
              final reason = controller.text.trim();
              if (reason.length >= 3) Navigator.pop(dialog, reason);
            },
            child: const Text('Xác nhận'),
          ),
        ],
      ),
    );
    final reason = await Navigator.of(context).push(route);
    await route.completed;
    controller.dispose();
    if (!mounted || reason == null || busy) return;
    setState(() => busy = true);
    try {
      await ref
          .read(adminUsersRepositoryProvider)
          .changeStatus(widget.id, status, reason);
      if (!mounted) return;
      ref.invalidate(_user(widget.id));
      ref.invalidate(_history(widget.id));
      ref.invalidate(_users);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Không thể thay đổi trạng thái. Kiểm tra quyền và thử lại.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AdminPage(
    title: 'Chi tiết tài khoản',
    child: ref
        .watch(_user(widget.id))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_user(widget.id)),
              child: const Text(
                'Không tìm thấy hoặc không tải được tài khoản. Thử lại',
              ),
            ),
          ),
          data: (user) => ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                user['email'] as String,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              Text('${user['firstName'] ?? ''} ${user['lastName'] ?? ''}'),
              Text('Vai trò: ${user['role']}'),
              Text('Trạng thái: ${user['status']}'),
              if (user['status'] == 'ACTIVE')
                OutlinedButton(
                  onPressed: busy ? null : () => change('SUSPENDED'),
                  child: const Text('Khóa tài khoản'),
                ),
              if (user['status'] == 'SUSPENDED')
                OutlinedButton(
                  onPressed: busy ? null : () => change('ACTIVE'),
                  child: const Text('Mở khóa tài khoản'),
                ),
              Text(
                'Lịch sử tài khoản',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              ref
                  .watch(_history(widget.id))
                  .when(
                    loading: () => const LinearProgressIndicator(),
                    error: (_, _) => TextButton(
                      onPressed: () => ref.invalidate(_history(widget.id)),
                      child: const Text('Không tải được lịch sử. Thử lại'),
                    ),
                    data: (events) => Column(
                      children: [
                        if (events.isEmpty) const Text('Chưa có lịch sử.'),
                        for (final event in events)
                          ListTile(
                            title: Text('${(event as Map)['action']}'),
                            subtitle: Text('${event['createdAt']}'),
                          ),
                      ],
                    ),
                  ),
            ],
          ),
        ),
  );
}
