import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../admin_reports_repository.dart';
import '../widgets/admin_widgets.dart';

typedef _ReportQuery = ({int page, String? status});
final _reports = FutureProvider.autoDispose
    .family<Map<String, dynamic>, _ReportQuery>(
      (ref, query) => ref
          .watch(adminReportsRepositoryProvider)
          .list(page: query.page, status: query.status),
    );
final _report = FutureProvider.autoDispose.family<Map<String, dynamic>, String>(
  (ref, id) => ref.watch(adminReportsRepositoryProvider).detail(id),
);

class ApiAdminReportsScreen extends ConsumerStatefulWidget {
  const ApiAdminReportsScreen({super.key});
  @override
  ConsumerState<ApiAdminReportsScreen> createState() =>
      _ApiAdminReportsScreenState();
}

class _ApiAdminReportsScreenState extends ConsumerState<ApiAdminReportsScreen> {
  int page = 1;
  String? status;
  @override
  Widget build(BuildContext context) {
    final query = (page: page, status: status);
    return AdminPage(
      title: 'Báo cáo',
      child: ref
          .watch(_reports(query))
          .when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, _) => Center(
              child: TextButton(
                onPressed: () => ref.invalidate(_reports(query)),
                child: const Text('Không tải được báo cáo. Thử lại'),
              ),
            ),
            data: (result) {
              final rows = (result['data'] as List)
                  .cast<Map<String, dynamic>>();
              final pages =
                  ((result['total'] as int) / (result['limit'] as int)).ceil();
              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  DropdownButtonFormField<String>(
                    initialValue: status ?? '',
                    decoration: const InputDecoration(labelText: 'Trạng thái'),
                    items: [
                      const DropdownMenuItem(value: '', child: Text('Tất cả')),
                      for (final value in [
                        'OPEN',
                        'UNDER_REVIEW',
                        'RESOLVED',
                        'DISMISSED',
                      ])
                        DropdownMenuItem(value: value, child: Text(value)),
                    ],
                    onChanged: (value) => setState(() {
                      status = value == '' ? null : value;
                      page = 1;
                    }),
                  ),
                  if (rows.isEmpty) const Text('Không có báo cáo.'),
                  for (final item in rows)
                    Card(
                      child: ListTile(
                        title: Text(
                          '${item['category']} · ${item['targetType']}',
                        ),
                        subtitle: Text('${item['status']} · ${item['reason']}'),
                        onTap: () =>
                            context.push('/admin/reports/${item['id']}'),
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

class ApiAdminReportDetailScreen extends ConsumerStatefulWidget {
  const ApiAdminReportDetailScreen({required this.id, super.key});
  final String id;
  @override
  ConsumerState<ApiAdminReportDetailScreen> createState() =>
      _ApiAdminReportDetailScreenState();
}

class _ApiAdminReportDetailScreenState
    extends ConsumerState<ApiAdminReportDetailScreen> {
  bool busy = false;
  Future<void> change(String status) async {
    final note = TextEditingController();
    final route = DialogRoute<String>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text('Chuyển sang $status?'),
        content: TextField(
          controller: note,
          maxLength: 2000,
          decoration: const InputDecoration(
            labelText: 'Ghi chú (ít nhất 3 ký tự)',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () {
              final text = note.text.trim();
              if (text.length >= 3) Navigator.pop(dialog, text);
            },
            child: const Text('Xác nhận'),
          ),
        ],
      ),
    );
    final text = await Navigator.of(context).push(route);
    await route.completed;
    note.dispose();
    if (!mounted || text == null || busy) return;
    setState(() => busy = true);
    try {
      await ref
          .read(adminReportsRepositoryProvider)
          .update(widget.id, status, text);
      if (!mounted) return;
      ref.invalidate(_reports);
      ref.invalidate(_report(widget.id));
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không cập nhật được báo cáo. Thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AdminPage(
    title: 'Chi tiết báo cáo',
    child: ref
        .watch(_report(widget.id))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_report(widget.id)),
              child: const Text(
                'Không tìm thấy hoặc không tải được báo cáo. Thử lại',
              ),
            ),
          ),
          data: (report) => ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                '${report['category']} · ${report['targetType']}',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              Text('Đối tượng: ${report['targetId']}'),
              Text('Trạng thái: ${report['status']}'),
              Text('Nội dung: ${report['reason']}'),
              if (report['resolutionNote'] != null)
                Text('Ghi chú xử lý: ${report['resolutionNote']}'),
              if (report['status'] == 'OPEN')
                OutlinedButton(
                  onPressed: busy ? null : () => change('UNDER_REVIEW'),
                  child: const Text('Đưa vào xem xét'),
                ),
              if (report['status'] == 'OPEN' ||
                  report['status'] == 'UNDER_REVIEW') ...[
                FilledButton(
                  onPressed: busy ? null : () => change('RESOLVED'),
                  child: const Text('Đã xử lý'),
                ),
                OutlinedButton(
                  onPressed: busy ? null : () => change('DISMISSED'),
                  child: const Text('Bác bỏ'),
                ),
              ],
            ],
          ),
        ),
  );
}
