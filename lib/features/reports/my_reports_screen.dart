import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'report_repository.dart';

class MyReportsScreen extends ConsumerStatefulWidget {
  const MyReportsScreen({super.key});
  @override
  ConsumerState<MyReportsScreen> createState() => _MyReportsScreenState();
}

class _MyReportsScreenState extends ConsumerState<MyReportsScreen> {
  int page = 1;
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Báo cáo của tôi')),
    body: ref
        .watch(myReportsProvider(page))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(myReportsProvider(page)),
              child: const Text('Không tải được báo cáo. Thử lại'),
            ),
          ),
          data: (result) {
            final rows = (result['data'] as List).cast<Map<String, dynamic>>();
            final pages = ((result['total'] as int) / (result['limit'] as int))
                .ceil();
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (rows.isEmpty) const Text('Bạn chưa gửi báo cáo nào.'),
                for (final report in rows)
                  Card(
                    child: ListTile(
                      title: Text(
                        '${report['category']} · ${report['targetType']}',
                      ),
                      subtitle: Text(
                        '${report['status']} · ${report['reason']}',
                      ),
                      onTap: () => showDialog<void>(
                        context: context,
                        builder: (dialog) => AlertDialog(
                          title: const Text('Chi tiết báo cáo'),
                          content: SingleChildScrollView(
                            child: Text(
                              'Mã: ${report['id']}\nĐối tượng: ${report['targetType']} · ${report['targetId']}\n'
                              'Phân loại: ${report['category']}\nTrạng thái: ${report['status']}\n'
                              'Lý do: ${report['reason']}\nNgày tạo: ${report['createdAt']}',
                            ),
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.pop(dialog),
                              child: const Text('Đóng'),
                            ),
                          ],
                        ),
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
        ),
  );
}

class ReportJobScreen extends ConsumerStatefulWidget {
  const ReportJobScreen({required this.jobId, super.key});
  final String jobId;
  @override
  ConsumerState<ReportJobScreen> createState() => _ReportJobScreenState();
}

class _ReportJobScreenState extends ConsumerState<ReportJobScreen> {
  final reason = TextEditingController();
  String category = 'SPAM';
  bool busy = false;
  String? error;
  @override
  void dispose() {
    reason.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    final text = reason.text.trim();
    if (text.length < 10 || text.length > 1000) {
      setState(() => error = 'Nhập lý do từ 10 đến 1000 ký tự.');
      return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await ref
          .read(reportRepositoryProvider)
          .create(
            targetType: 'JOB',
            targetId: widget.jobId,
            category: category,
            reason: text,
          );
      if (!mounted) return;
      ref.invalidate(myReportsProvider);
      final messenger = ScaffoldMessenger.of(context);
      Navigator.pop(context);
      messenger.showSnackBar(const SnackBar(content: Text('Đã gửi báo cáo.')));
    } catch (_) {
      if (mounted) {
        setState(() => error = 'Không gửi được báo cáo. Vui lòng thử lại.');
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Báo cáo việc làm')),
    body: ListView(
      padding: const EdgeInsets.all(16),
      children: [
        DropdownButtonFormField<String>(
          initialValue: category,
          decoration: const InputDecoration(labelText: 'Phân loại'),
          items: [
            for (final value in [
              'SPAM',
              'FRAUD',
              'MISLEADING',
              'HARASSMENT',
              'OTHER',
            ])
              DropdownMenuItem(value: value, child: Text(value)),
          ],
          onChanged: busy ? null : (value) => setState(() => category = value!),
        ),
        TextField(
          controller: reason,
          enabled: !busy,
          maxLength: 1000,
          maxLines: 5,
          decoration: const InputDecoration(labelText: 'Lý do'),
        ),
        if (error != null)
          Text(
            error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        FilledButton(
          onPressed: busy ? null : submit,
          child: const Text('Gửi báo cáo'),
        ),
      ],
    ),
  );
}
