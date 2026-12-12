import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../student_profile/student_skills_repository.dart';
import '../career_repository.dart';
import '../skill_gap_repository.dart';
import 'api_roadmap_screen.dart';

final _goals = FutureProvider.autoDispose<List<dynamic>>(
  (ref) => ref.watch(careerRepositoryProvider).goals(),
);
final _categories = FutureProvider.autoDispose<List<Map<String, dynamic>>>(
  (ref) => ref.watch(studentSkillsRepositoryProvider).categories(),
);
final _goalGap = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>(
      (ref, id) => ref.watch(skillGapRepositoryProvider).goal(id),
    );

class ApiCareerGoalsScreen extends ConsumerWidget {
  const ApiCareerGoalsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => Scaffold(
    appBar: AppBar(title: const Text('Mục tiêu nghề nghiệp')),
    body: ref
        .watch(_goals)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_goals),
              child: const Text('Không tải được mục tiêu. Thử lại'),
            ),
          ),
          data: (goals) => ListView(
            padding: const EdgeInsets.all(16),
            children: [
              FilledButton.icon(
                onPressed: () => _editGoal(context, ref),
                icon: const Icon(Icons.add),
                label: const Text('Tạo mục tiêu'),
              ),
              if (goals.isEmpty)
                const Padding(
                  padding: EdgeInsets.all(16),
                  child: Text('Chưa có mục tiêu nghề nghiệp.'),
                ),
              for (final goal in goals)
                Card(
                  child: ListTile(
                    title: Text((goal as Map)['title'] as String),
                    subtitle: Text('${goal['status']}'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push('/career/goals/${goal['id']}'),
                  ),
                ),
            ],
          ),
        ),
  );
}

class ApiCareerGoalDetailScreen extends ConsumerWidget {
  const ApiCareerGoalDetailScreen({required this.id, super.key});
  final String id;
  @override
  Widget build(BuildContext context, WidgetRef ref) => Scaffold(
    appBar: AppBar(title: const Text('Chi tiết mục tiêu')),
    body: ref
        .watch(_goals)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_goals),
              child: const Text('Không tải được mục tiêu. Thử lại'),
            ),
          ),
          data: (goals) {
            final goal = goals
                .cast<Map<String, dynamic>>()
                .where((item) => item['id'] == id)
                .firstOrNull;
            if (goal == null) {
              return const Center(child: Text('Không tìm thấy mục tiêu.'));
            }
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  goal['title'] as String,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text('Trạng thái: ${goal['status']}'),
                if (goal['description'] != null)
                  Text(goal['description'] as String),
                OutlinedButton(
                  onPressed: () => _editGoal(context, ref, goal: goal),
                  child: const Text('Chỉnh sửa mục tiêu'),
                ),
                CreateRoadmapButton(goalId: id),
                Text(
                  'Khoảng cách kỹ năng',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                ref
                    .watch(_goalGap(id))
                    .when(
                      loading: () => const LinearProgressIndicator(),
                      error: (_, _) => TextButton(
                        onPressed: () => ref.invalidate(_goalGap(id)),
                        child: const Text('Không tải được kỹ năng. Thử lại'),
                      ),
                      data: (gap) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Mức bao phủ: ${gap['skillCoverage'] == null ? 'Chưa đủ dữ liệu' : '${gap['skillCoverage']}%'}',
                          ),
                          const Text('Đã khai báo'),
                          for (final skill in (gap['matchedSkills'] as List))
                            Text('• ${(skill as Map)['name']}'),
                          const Text('Chưa khai báo'),
                          for (final skill in (gap['missingSkills'] as List))
                            Text('• ${(skill as Map)['name']}'),
                          for (final item in (gap['recommendations'] as List))
                            Text('• ${(item as Map)['reason']}'),
                        ],
                      ),
                    ),
              ],
            );
          },
        ),
  );
}

Future<void> _editGoal(
  BuildContext context,
  WidgetRef ref, {
  Map<String, dynamic>? goal,
}) async {
  final title = TextEditingController(text: goal?['title'] as String? ?? '');
  final description = TextEditingController(
    text: goal?['description'] as String? ?? '',
  );
  String? categoryId = goal?['categoryId'] as String?;
  var status = goal?['status'] as String? ?? 'ACTIVE';
  var busy = false;
  final form = GlobalKey<FormState>();
  final route = DialogRoute<void>(
    context: context,
    builder: (dialog) => StatefulBuilder(
      builder: (context, setDialogState) => AlertDialog(
        title: Text(goal == null ? 'Tạo mục tiêu' : 'Chỉnh sửa mục tiêu'),
        content: SizedBox(
          width: double.maxFinite,
          child: Form(
            key: form,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextFormField(
                    controller: title,
                    maxLength: 180,
                    decoration: const InputDecoration(
                      labelText: 'Tên mục tiêu',
                    ),
                    validator: (value) => value == null || value.trim().isEmpty
                        ? 'Vui lòng nhập tên mục tiêu'
                        : null,
                  ),
                  TextFormField(
                    controller: description,
                    maxLength: 2000,
                    decoration: const InputDecoration(labelText: 'Mô tả'),
                  ),
                  Consumer(
                    builder: (context, dialogRef, _) => dialogRef
                        .watch(_categories)
                        .when(
                          loading: () => const LinearProgressIndicator(),
                          error: (_, _) => TextButton(
                            onPressed: () => dialogRef.invalidate(_categories),
                            child: const Text(
                              'Không tải được danh mục. Thử lại',
                            ),
                          ),
                          data: (categories) => DropdownButtonFormField<String>(
                            initialValue:
                                categories.any(
                                  (item) => item['id'] == categoryId,
                                )
                                ? categoryId
                                : null,
                            decoration: const InputDecoration(
                              labelText: 'Danh mục nghề nghiệp',
                            ),
                            items: [
                              for (final category in categories)
                                DropdownMenuItem(
                                  value: category['id'] as String,
                                  child: Text(category['name'] as String),
                                ),
                            ],
                            onChanged: busy
                                ? null
                                : (value) =>
                                      setDialogState(() => categoryId = value),
                          ),
                        ),
                  ),
                  if (goal != null)
                    DropdownButtonFormField<String>(
                      initialValue: status,
                      decoration: const InputDecoration(
                        labelText: 'Trạng thái',
                      ),
                      items: [
                        for (final value in [
                          'ACTIVE',
                          'PAUSED',
                          'COMPLETED',
                          'CANCELLED',
                        ])
                          DropdownMenuItem(value: value, child: Text(value)),
                      ],
                      onChanged: busy
                          ? null
                          : (value) => setDialogState(() => status = value!),
                    ),
                ],
              ),
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: busy ? null : () => Navigator.pop(dialog),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: busy
                ? null
                : () async {
                    if (!form.currentState!.validate()) return;
                    setDialogState(() => busy = true);
                    try {
                      final data = <String, dynamic>{
                        'title': title.text.trim(),
                        'description': description.text.trim().isEmpty
                            ? null
                            : description.text.trim(),
                        'categoryId': categoryId,
                        if (goal != null) 'status': status,
                      };
                      final repo = ref.read(careerRepositoryProvider);
                      if (goal == null) {
                        await repo.createGoal(data);
                      } else {
                        await repo.updateGoal(goal['id'] as String, data);
                      }
                      ref.invalidate(_goals);
                      if (goal != null) {
                        ref.invalidate(_goalGap(goal['id'] as String));
                      }
                      if (dialog.mounted) Navigator.pop(dialog);
                    } catch (_) {
                      if (dialog.mounted) {
                        ScaffoldMessenger.of(dialog).showSnackBar(
                          const SnackBar(
                            content: Text('Không thể lưu mục tiêu. Thử lại.'),
                          ),
                        );
                      }
                    } finally {
                      if (dialog.mounted) setDialogState(() => busy = false);
                    }
                  },
            child: const Text('Lưu'),
          ),
        ],
      ),
    ),
  );
  await Navigator.of(context).push(route);
  await route.completed;
  title.dispose();
  description.dispose();
}
