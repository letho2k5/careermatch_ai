import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../roadmap_repository.dart';

final _roadmaps = FutureProvider.autoDispose<List<dynamic>>(
  (ref) => ref.watch(roadmapRepositoryProvider).list(),
);
final _roadmap = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>(
      (ref, id) => ref.watch(roadmapRepositoryProvider).detail(id),
    );
final _progress = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>(
      (ref, id) => ref.watch(roadmapRepositoryProvider).progress(id),
    );

class CreateRoadmapButton extends ConsumerStatefulWidget {
  const CreateRoadmapButton({this.goalId, this.jobId, super.key})
    : assert((goalId == null) != (jobId == null));
  final String? goalId;
  final String? jobId;
  @override
  ConsumerState<CreateRoadmapButton> createState() =>
      _CreateRoadmapButtonState();
}

class _CreateRoadmapButtonState extends ConsumerState<CreateRoadmapButton> {
  bool busy = false;
  Future<void> create() async {
    if (busy) return;
    setState(() => busy = true);
    try {
      final value = await ref
          .read(roadmapRepositoryProvider)
          .create(goalId: widget.goalId, jobId: widget.jobId);
      final id = value['id'] as String;
      if (!mounted) return;
      ref.invalidate(_roadmaps);
      if (mounted) {
        context.push(
          '/career/roadmap?roadmapId=${Uri.encodeQueryComponent(id)}',
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Không tạo được lộ trình. Kiểm tra mục tiêu và dữ liệu kỹ năng.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => OutlinedButton(
    onPressed: busy ? null : create,
    child: const Text('Tạo hoặc mở lộ trình'),
  );
}

class ApiRoadmapScreen extends ConsumerStatefulWidget {
  const ApiRoadmapScreen({this.initialId, super.key});
  final String? initialId;
  @override
  ConsumerState<ApiRoadmapScreen> createState() => _ApiRoadmapScreenState();
}

class _ApiRoadmapScreenState extends ConsumerState<ApiRoadmapScreen> {
  late String? selected = widget.initialId;
  bool busy = false;

  Future<void> update(Future<Object?> Function() operation) async {
    if (busy || selected == null) return;
    setState(() => busy = true);
    try {
      await operation();
      if (!mounted) return;
      ref.invalidate(_roadmap(selected!));
      ref.invalidate(_progress(selected!));
      ref.invalidate(_roadmaps);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không cập nhật được lộ trình. Thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> regenerate() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('Cập nhật lộ trình?'),
        content: const Text(
          'Các nhiệm vụ mới có thể được bổ sung; tiến độ hiện có được backend giữ lại.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: const Text('Xác nhận'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted && selected != null) {
      await update(
        () => ref.read(roadmapRepositoryProvider).regenerate(selected!),
      );
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Lộ trình nghề nghiệp'),
      leading: selected == null
          ? null
          : IconButton(
              icon: const Icon(Icons.arrow_back),
              onPressed: busy ? null : () => setState(() => selected = null),
            ),
    ),
    body: selected == null
        ? ref
              .watch(_roadmaps)
              .when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (_, _) => Center(
                  child: TextButton(
                    onPressed: () => ref.invalidate(_roadmaps),
                    child: const Text('Không tải được lộ trình. Thử lại'),
                  ),
                ),
                data: (items) => ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (items.isEmpty)
                      const Text(
                        'Chưa có lộ trình. Hãy tạo từ mục tiêu hoặc việc làm.',
                      ),
                    for (final item in items)
                      Card(
                        child: ListTile(
                          title: Text((item as Map)['title'] as String),
                          subtitle: Text('${item['status']}'),
                          onTap: () =>
                              setState(() => selected = item['id'] as String),
                        ),
                      ),
                  ],
                ),
              )
        : ref
              .watch(_roadmap(selected!))
              .when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (_, _) => Center(
                  child: TextButton(
                    onPressed: () => ref.invalidate(_roadmap(selected!)),
                    child: const Text(
                      'Không tìm thấy hoặc không tải được lộ trình. Thử lại',
                    ),
                  ),
                ),
                data: (roadmap) => ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      roadmap['title'] as String,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    ref
                        .watch(_progress(selected!))
                        .when(
                          loading: () => const LinearProgressIndicator(),
                          error: (_, _) => TextButton(
                            onPressed: () =>
                                ref.invalidate(_progress(selected!)),
                            child: const Text(
                              'Không tải được tiến độ. Thử lại',
                            ),
                          ),
                          data: (progress) => Text(
                            'Hoàn thành ${progress['completedTasks']}/${progress['totalTasks']} nhiệm vụ · ${progress['percentage'] == null ? 'Chưa có dữ liệu' : '${progress['percentage']}%'}',
                          ),
                        ),
                    OutlinedButton(
                      onPressed: busy ? null : regenerate,
                      child: const Text('Cập nhật lộ trình'),
                    ),
                    if (roadmap['resourceMappingsTruncated'] == true)
                      const Text(
                        'Danh sách tài nguyên được giới hạn bởi máy chủ.',
                      ),
                    for (final milestone
                        in (roadmap['milestones'] as List)) ...[
                      Text(
                        (milestone as Map)['title'] as String,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      for (final task in (milestone['tasks'] as List)) ...[
                        CheckboxListTile(
                          title: Text((task as Map)['title'] as String),
                          value: task['status'] == 'COMPLETED',
                          onChanged: busy
                              ? null
                              : (value) => update(
                                  () => ref
                                      .read(roadmapRepositoryProvider)
                                      .task(
                                        selected!,
                                        task['id'] as String,
                                        value ?? false,
                                      ),
                                ),
                        ),
                        for (final resource
                            in (task['learningResources'] as List))
                          ListTile(
                            title: Text((resource as Map)['title'] as String),
                            subtitle: SelectableText('${resource['url']}'),
                          ),
                      ],
                    ],
                  ],
                ),
              ),
  );
}
