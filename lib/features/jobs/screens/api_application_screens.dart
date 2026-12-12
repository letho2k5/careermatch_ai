import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../student_home/student_app_shell.dart';
import '../../cv/cv_repository.dart';
import '../application_repository.dart';
import '../widgets/job_widgets.dart';

final _applications = FutureProvider.autoDispose
    .family<Map<String, dynamic>, int>(
      (ref, page) => ref.watch(applicationRepositoryProvider).list(page: page),
    );
final _application = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>(
      (ref, id) => ref.watch(applicationRepositoryProvider).detail(id),
    );
final _history = FutureProvider.autoDispose.family<List<dynamic>, String>(
  (ref, id) => ref.watch(applicationRepositoryProvider).history(id),
);
final _cvs = FutureProvider.autoDispose<List<dynamic>>(
  (ref) => ref.watch(cvRepositoryProvider).list(),
);

class ApiApplyScreen extends ConsumerStatefulWidget {
  const ApiApplyScreen({required this.jobId, super.key});
  final String jobId;
  @override
  ConsumerState<ApiApplyScreen> createState() => _ApiApplyScreenState();
}

class _ApiApplyScreenState extends ConsumerState<ApiApplyScreen> {
  String? cvId;
  bool busy = false;
  final coverLetter = TextEditingController();
  @override
  void dispose() {
    coverLetter.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (busy || cvId == null) return;
    setState(() => busy = true);
    try {
      final response = await ref
          .read(applicationRepositoryProvider)
          .submit(
            jobId: widget.jobId,
            cvId: cvId,
            coverLetter: coverLetter.text.trim().isEmpty
                ? null
                : coverLetter.text.trim(),
          );
      final id = response['id'];
      if (id is! String || id.isEmpty) {
        throw const FormatException('Missing application ID');
      }
      ref.invalidate(_applications);
      if (mounted) context.go('/applications/$id');
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Không thể gửi hồ sơ. Việc làm hoặc CV có thể không khả dụng, hoặc bạn đã ứng tuyển.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => JobScreenScaffold(
    title: 'Ứng tuyển',
    body: ref
        .watch(_cvs)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => _Error(onRetry: () => ref.invalidate(_cvs)),
          data: (values) {
            final cvs = values.cast<Map<String, dynamic>>();
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text('Chọn CV', style: Theme.of(context).textTheme.titleLarge),
                if (cvs.isEmpty) const Text('Bạn chưa có CV trên máy chủ.'),
                TextButton.icon(
                  onPressed: busy
                      ? null
                      : () async {
                          await context.push('/cv-upload');
                          if (mounted) ref.invalidate(_cvs);
                        },
                  icon: const Icon(Icons.upload_file),
                  label: const Text('Quản lý CV'),
                ),
                for (final cv in cvs)
                  ListTile(
                    leading: Icon(
                      cvId == cv['id']
                          ? Icons.radio_button_checked
                          : Icons.radio_button_unchecked,
                    ),
                    onTap: busy
                        ? null
                        : () => setState(() => cvId = cv['id'] as String),
                    title: Text(cv['name'] as String),
                    subtitle: cv['isDefault'] == true
                        ? const Text('CV mặc định')
                        : null,
                  ),
                TextField(
                  controller: coverLetter,
                  enabled: !busy,
                  maxLength: 5000,
                  maxLines: 4,
                  decoration: const InputDecoration(
                    labelText: 'Thư ứng tuyển (không bắt buộc)',
                  ),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: !busy && cvId != null ? submit : null,
                  child: Text(busy ? 'Đang gửi…' : 'Gửi hồ sơ'),
                ),
              ],
            );
          },
        ),
  );
}

class ApiApplicationsScreen extends ConsumerStatefulWidget {
  const ApiApplicationsScreen({super.key});
  @override
  ConsumerState<ApiApplicationsScreen> createState() =>
      _ApiApplicationsScreenState();
}

class _ApiApplicationsScreenState extends ConsumerState<ApiApplicationsScreen> {
  int page = 1;
  @override
  Widget build(BuildContext context) => StudentAppShell(
    selectedTab: 3,
    child: ref
        .watch(_applications(page))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) =>
              _Error(onRetry: () => ref.invalidate(_applications(page))),
          data: (result) {
            final items = (result['data'] as List).cast<Map<String, dynamic>>();
            final totalPages = result['totalPages'] as int;
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  'Hồ sơ đã ứng tuyển · ${result['total']}',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                if (items.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(24),
                    child: Text('Bạn chưa có hồ sơ ứng tuyển.'),
                  ),
                for (final item in items)
                  Card(
                    child: ListTile(
                      title: Text((item['job'] as Map)['title'] as String),
                      subtitle: Text('Trạng thái: ${item['status']}'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => context.push('/applications/${item['id']}'),
                    ),
                  ),
                if (totalPages > 1)
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      TextButton(
                        onPressed: page > 1
                            ? () => setState(() => page--)
                            : null,
                        child: const Text('Trước'),
                      ),
                      Text('$page / $totalPages'),
                      TextButton(
                        onPressed: page < totalPages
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

class ApiApplicationDetailScreen extends ConsumerStatefulWidget {
  const ApiApplicationDetailScreen({required this.id, super.key});
  final String id;
  @override
  ConsumerState<ApiApplicationDetailScreen> createState() =>
      _ApiApplicationDetailScreenState();
}

class _ApiApplicationDetailScreenState
    extends ConsumerState<ApiApplicationDetailScreen> {
  bool busy = false;
  Future<void> withdraw() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Rút hồ sơ?'),
        content: const Text(
          'Nhà tuyển dụng sẽ được thông báo khi bạn rút hồ sơ.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Rút hồ sơ'),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true) return;
    setState(() => busy = true);
    try {
      await ref.read(applicationRepositoryProvider).withdraw(widget.id);
      ref.invalidate(_application(widget.id));
      ref.invalidate(_history(widget.id));
      ref.invalidate(_applications);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Không thể rút hồ sơ. Vui lòng kiểm tra trạng thái và thử lại.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => JobScreenScaffold(
    title: 'Chi tiết ứng tuyển',
    body: ref
        .watch(_application(widget.id))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) =>
              _Error(onRetry: () => ref.invalidate(_application(widget.id))),
          data: (application) {
            final job = application['job'] as Map;
            final cv = application['cv'] as Map?;
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  job['title'] as String,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text((job['company'] as Map)['displayName'] as String),
                const SizedBox(height: 12),
                Text('Trạng thái: ${application['status']}'),
                Text('CV: ${cv?['name'] ?? 'Không có'}'),
                if (application['coverLetter'] != null)
                  Text('Thư ứng tuyển: ${application['coverLetter']}'),
                const SizedBox(height: 16),
                OutlinedButton(
                  onPressed: () =>
                      context.push('/applications/${widget.id}/timeline'),
                  child: const Text('Lịch sử trạng thái'),
                ),
                if (const [
                  'SUBMITTED',
                  'UNDER_REVIEW',
                  'SHORTLISTED',
                  'INTERVIEWING',
                ].contains(application['status']))
                  FilledButton.tonal(
                    onPressed: busy ? null : withdraw,
                    child: const Text('Rút hồ sơ'),
                  ),
              ],
            );
          },
        ),
  );
}

class ApiApplicationTimelineScreen extends ConsumerWidget {
  const ApiApplicationTimelineScreen({required this.id, super.key});
  final String id;
  @override
  Widget build(BuildContext context, WidgetRef ref) => JobScreenScaffold(
    title: 'Lịch sử ứng tuyển',
    body: ref
        .watch(_history(id))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => _Error(onRetry: () => ref.invalidate(_history(id))),
          data: (items) => items.isEmpty
              ? const Center(child: Text('Chưa có lịch sử trạng thái.'))
              : ListView(
                  children: [
                    for (final event in items.cast<Map<String, dynamic>>())
                      ListTile(
                        leading: const Icon(Icons.history),
                        title: Text(event['status'] as String),
                        subtitle: Text(event['createdAt'] as String),
                      ),
                  ],
                ),
        ),
  );
}

class _Error extends StatelessWidget {
  const _Error({required this.onRetry});
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text('Không thể tải hồ sơ hoặc hồ sơ không khả dụng.'),
        TextButton(onPressed: onRetry, child: const Text('Thử lại')),
      ],
    ),
  );
}
