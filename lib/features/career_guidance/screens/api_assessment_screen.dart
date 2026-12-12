import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../career_repository.dart';

final _catalog = FutureProvider.autoDispose<List<dynamic>>(
  (ref) => ref.watch(careerRepositoryProvider).assessments(),
);
final _history = FutureProvider.autoDispose<List<dynamic>>(
  (ref) => ref.watch(careerRepositoryProvider).history(),
);

class ApiAssessmentScreen extends ConsumerStatefulWidget {
  const ApiAssessmentScreen({super.key});
  @override
  ConsumerState<ApiAssessmentScreen> createState() =>
      _ApiAssessmentScreenState();
}

class _ApiAssessmentScreenState extends ConsumerState<ApiAssessmentScreen> {
  Map<String, dynamic>? attempt;
  Map<String, dynamic>? result;
  final answers = <String, String>{};
  bool busy = false;

  Future<void> openAttempt(String id, bool completed) async {
    setState(() => busy = true);
    try {
      final repo = ref.read(careerRepositoryProvider);
      if (completed) {
        final value = await repo.result(id);
        if (mounted) setState(() => result = value);
      } else {
        final value = await repo.attempt(id);
        if (!mounted) return;
        setState(() {
          answers.clear();
          for (final item in (value['answers'] as List)) {
            final answer = item as Map;
            if (answer['selectedOptionId'] is String) {
              answers[answer['questionId'] as String] =
                  answer['selectedOptionId'] as String;
            }
          }
          attempt = value;
        });
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể tải bài đánh giá. Thử lại.')),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> start(String id) async {
    setState(() => busy = true);
    try {
      final value = await ref.read(careerRepositoryProvider).start(id);
      if (mounted) {
        setState(() {
          attempt = value;
          answers.clear();
        });
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể bắt đầu đánh giá. Thử lại.')),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> submit() async {
    final current = attempt;
    if (current == null || busy) return;
    final questions = ((current['assessment'] as Map)['questions'] as List);
    if (answers.length != questions.length) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng trả lời tất cả câu hỏi.')),
      );
      return;
    }
    setState(() => busy = true);
    try {
      final repo = ref.read(careerRepositoryProvider);
      final id = current['id'] as String;
      await repo.saveAnswers(id, [
        for (final answer in answers.entries)
          {'questionId': answer.key, 'optionId': answer.value},
      ]);
      final value = await repo.submit(id);
      if (mounted) setState(() => result = value);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể gửi đánh giá. Vui lòng thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final completed = result;
    final current = attempt;
    return Scaffold(
      appBar: AppBar(title: const Text('Đánh giá định hướng')),
      body: SafeArea(
        child: completed != null
            ? ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text(
                    'Kết quả đánh giá',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  Text('Phiên bản: ${completed['assessmentVersion']}'),
                  Text(
                    'Điểm: ${completed['overallScore'] ?? 'Chưa có dữ liệu'}',
                  ),
                  Text(completed['explanation'] as String),
                  for (final group in (completed['groups'] as List))
                    ListTile(
                      title: Text((group as Map)['name'] as String),
                      trailing: Text('${group['score']}'),
                    ),
                  const Text(
                    'Kết quả mang tính tham khảo, không phải đánh giá tâm lý được kiểm định.',
                  ),
                ],
              )
            : current != null
            ? ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text(
                    '${(current['assessment'] as Map)['title']} · ${(current['assessment'] as Map)['version']}',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  for (final question
                      in ((current['assessment'] as Map)['questions']
                          as List)) ...[
                    Text(
                      (question as Map)['prompt'] as String,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    for (final option in (question['options'] as List))
                      CheckboxListTile(
                        title: Text((option as Map)['label'] as String),
                        value: answers[question['id']] == option['id'],
                        onChanged: busy
                            ? null
                            : (_) => setState(
                                () => answers[question['id'] as String] =
                                    option['id'] as String,
                              ),
                      ),
                  ],
                  FilledButton(
                    onPressed: busy ? null : submit,
                    child: const Text('Gửi đánh giá'),
                  ),
                ],
              )
            : ref
                  .watch(_catalog)
                  .when(
                    loading: () =>
                        const Center(child: CircularProgressIndicator()),
                    error: (_, _) => Center(
                      child: TextButton(
                        onPressed: () => ref.invalidate(_catalog),
                        child: const Text(
                          'Không tải được bài đánh giá. Thử lại',
                        ),
                      ),
                    ),
                    data: (items) => ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        const Text(
                          'Bài đánh giá mang tính tham khảo, không phải đánh giá tâm lý được kiểm định.',
                        ),
                        if (items.isEmpty) const Text('Chưa có bài đánh giá.'),
                        for (final item in items)
                          Card(
                            child: ListTile(
                              title: Text((item as Map)['title'] as String),
                              subtitle: Text('Phiên bản ${item['version']}'),
                              onTap: busy
                                  ? null
                                  : () => start(item['id'] as String),
                            ),
                          ),
                        if (busy) const LinearProgressIndicator(),
                        const SizedBox(height: 20),
                        Text(
                          'Lịch sử đánh giá',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        ref
                            .watch(_history)
                            .when(
                              loading: () => const LinearProgressIndicator(),
                              error: (_, _) => TextButton(
                                onPressed: () => ref.invalidate(_history),
                                child: const Text(
                                  'Không tải được lịch sử. Thử lại',
                                ),
                              ),
                              data: (history) => Column(
                                children: [
                                  if (history.isEmpty)
                                    const Text('Chưa có bài đánh giá.'),
                                  for (final item in history)
                                    ListTile(
                                      title: Text(
                                        'Phiên bản ${(item as Map)['assessmentVersion'] ?? 'Chưa xác định'}',
                                      ),
                                      subtitle: Text(
                                        '${item['status']} · ${item['startedAt']}',
                                      ),
                                      onTap: busy
                                          ? null
                                          : () => openAttempt(
                                              item['id'] as String,
                                              item['status'] == 'COMPLETED',
                                            ),
                                    ),
                                ],
                              ),
                            ),
                      ],
                    ),
                  ),
      ),
    );
  }
}
