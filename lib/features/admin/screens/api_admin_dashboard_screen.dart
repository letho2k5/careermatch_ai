import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../admin_dashboard_repository.dart';
import '../widgets/admin_widgets.dart';

final adminDashboardProvider = FutureProvider.autoDispose<Map<String, dynamic>>(
  (ref) => ref.watch(adminDashboardRepositoryProvider).load(),
);

class ApiAdminDashboardScreen extends ConsumerWidget {
  const ApiAdminDashboardScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) => AdminPage(
    title: 'Dashboard quản trị',
    child: ref
        .watch(adminDashboardProvider)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(adminDashboardProvider),
              child: const Text('Không tải được thống kê. Thử lại'),
            ),
          ),
          data: (data) {
            final overview = data['overview'] as Map;
            final range = data['range'] as Map;
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  'Tổng quan hệ thống',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text(
                  'Từ ${range['from']} đến ${range['to']} · ${range['timezone']}',
                ),
                for (final entry in const {
                  'users': 'Người dùng',
                  'companies': 'Doanh nghiệp',
                  'jobs': 'Việc làm',
                  'applications': 'Hồ sơ ứng tuyển',
                }.entries)
                  Card(
                    child: ListTile(
                      title: Text(entry.value),
                      trailing: Text('${overview[entry.key]}'),
                    ),
                  ),
                for (final group in const {
                  'userRoles': ('Vai trò người dùng', 'role'),
                  'companyStatuses': (
                    'Xác minh doanh nghiệp',
                    'verificationStatus',
                  ),
                  'employerStatuses': (
                    'Xác minh nhà tuyển dụng',
                    'verificationStatus',
                  ),
                  'jobStatuses': ('Trạng thái việc làm', 'status'),
                  'reportStatuses': ('Trạng thái báo cáo', 'status'),
                  'applicationStatuses': ('Trạng thái hồ sơ', 'status'),
                }.entries) ...[
                  Text(
                    group.value.$1,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  for (final row in (data[group.key] as List))
                    ListTile(
                      title: Text('${(row as Map)[group.value.$2]}'),
                      trailing: Text('${(row['_count'] as Map)['_all']}'),
                    ),
                ],
                Text(
                  'Xu hướng theo ngày',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                for (final row in (data['trends'] as List))
                  ListTile(
                    title: Text('${(row as Map)['day']}'),
                    subtitle: Text(
                      'Người dùng: ${row['users']} · Việc làm: ${row['jobs']} · Hồ sơ: ${row['applications']}',
                    ),
                  ),
                TextButton(
                  onPressed: () => context.push('/admin/users'),
                  child: const Text('Quản lý người dùng'),
                ),
                TextButton(
                  onPressed: () => context.push('/admin/jobs/pending'),
                  child: const Text('Duyệt tin tuyển dụng'),
                ),
                TextButton(
                  onPressed: () => context.push('/admin/notifications'),
                  child: const Text('Thông báo'),
                ),
              ],
            );
          },
        ),
  );
}
