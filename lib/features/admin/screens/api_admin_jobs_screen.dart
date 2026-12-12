import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../admin_jobs_repository.dart';
import '../widgets/admin_widgets.dart';
import 'api_admin_dashboard_screen.dart';

final _jobs = FutureProvider.autoDispose<List<dynamic>>(
  (ref) => ref.watch(adminJobsRepositoryProvider).pending(),
);
final _job = FutureProvider.autoDispose.family<Map<String, dynamic>, String>(
  (ref, id) => ref.watch(adminJobsRepositoryProvider).detail(id),
);

class ApiAdminJobsScreen extends ConsumerStatefulWidget {
  const ApiAdminJobsScreen({this.initialId, super.key});
  final String? initialId;
  @override
  ConsumerState<ApiAdminJobsScreen> createState() => _ApiAdminJobsScreenState();
}

class _ApiAdminJobsScreenState extends ConsumerState<ApiAdminJobsScreen> {
  String? selected;
  bool busy = false;

  @override
  void initState() {
    super.initState();
    selected = widget.initialId;
  }

  Future<void> decide(String action) async {
    final id = selected;
    if (id == null || busy) return;
    final reason = TextEditingController();
    final route = DialogRoute<String>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text('Xác nhận $action'),
        content: TextField(
          controller: reason,
          decoration: const InputDecoration(
            labelText: 'Lý do (ít nhất 3 ký tự)',
          ),
          maxLength: 500,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () {
              final text = reason.text.trim();
              if (text.length >= 3) Navigator.pop(dialog, text);
            },
            child: const Text('Xác nhận'),
          ),
        ],
      ),
    );
    final text = await Navigator.of(context).push(route);
    await route.completed;
    reason.dispose();
    if (!mounted || text == null) return;
    setState(() => busy = true);
    try {
      await ref.read(adminJobsRepositoryProvider).decide(id, action, text);
      if (!mounted) return;
      ref.invalidate(_jobs);
      ref.invalidate(_job(id));
      ref.invalidate(adminDashboardProvider);
      setState(() => selected = null);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã cập nhật trạng thái tin.')),
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể cập nhật tin. Vui lòng thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AdminPage(
    title: selected == null ? 'Tin chờ duyệt' : 'Chi tiết tin',
    child: selected == null
        ? ref
              .watch(_jobs)
              .when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (_, _) => Center(
                  child: TextButton(
                    onPressed: () => ref.invalidate(_jobs),
                    child: const Text('Không tải được tin. Thử lại'),
                  ),
                ),
                data: (jobs) => ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (jobs.isEmpty) const Text('Không có tin chờ duyệt.'),
                    for (final raw in jobs)
                      Builder(
                        builder: (context) {
                          final job = raw as Map<String, dynamic>;
                          return Card(
                            child: ListTile(
                              title: Text('${job['title']}'),
                              subtitle: Text(
                                '${(job['company'] as Map)['displayName']} · ${job['status']}',
                              ),
                              onTap: () => setState(
                                () => selected = job['id'] as String,
                              ),
                            ),
                          );
                        },
                      ),
                  ],
                ),
              )
        : ref
              .watch(_job(selected!))
              .when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (_, _) => Center(
                  child: TextButton(
                    onPressed: () => ref.invalidate(_job(selected!)),
                    child: const Text('Không tải được chi tiết. Thử lại'),
                  ),
                ),
                data: (job) => ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    TextButton(
                      onPressed: busy
                          ? null
                          : () => setState(() => selected = null),
                      child: const Text('Quay lại danh sách'),
                    ),
                    Text(
                      '${job['title']}',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    Text('Công ty: ${(job['company'] as Map)['displayName']}'),
                    Text('Trạng thái: ${job['status']}'),
                    Text('Địa điểm: ${job['location'] ?? 'Chưa cung cấp'}'),
                    Text('Mô tả: ${job['description']}'),
                    if (job['responsibilities'] != null)
                      Text('Trách nhiệm: ${job['responsibilities']}'),
                    if (job['qualifications'] != null)
                      Text('Yêu cầu: ${job['qualifications']}'),
                    for (final skill in (job['requiredSkills'] as List? ?? []))
                      Text('Kỹ năng: ${(skill['skill'] as Map)['name']}'),
                    if (job['status'] == 'PENDING_REVIEW') ...[
                      FilledButton(
                        onPressed: busy ? null : () => decide('approve'),
                        child: const Text('Phê duyệt'),
                      ),
                      OutlinedButton(
                        onPressed: busy ? null : () => decide('reject'),
                        child: const Text('Từ chối'),
                      ),
                    ],
                    if (job['status'] == 'PUBLISHED' ||
                        job['status'] == 'PAUSED')
                      OutlinedButton(
                        onPressed: busy ? null : () => decide('unpublish'),
                        child: const Text('Ngừng đăng'),
                      ),
                  ],
                ),
              ),
  );
}
