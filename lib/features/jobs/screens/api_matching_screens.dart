import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../matching_repository.dart';
import '../widgets/job_widgets.dart';

final _matches = FutureProvider.autoDispose.family<Map<String, dynamic>, int>(
  (ref, page) => ref.watch(matchingRepositoryProvider).list(page: page),
);
final _match = FutureProvider.autoDispose.family<Map<String, dynamic>, String>(
  (ref, id) => ref.watch(matchingRepositoryProvider).detail(id),
);

String _score(Object? value) => value == null ? 'Chưa đủ dữ liệu' : '$value%';

class ApiRecommendedJobsScreen extends ConsumerStatefulWidget {
  const ApiRecommendedJobsScreen({super.key});
  @override
  ConsumerState<ApiRecommendedJobsScreen> createState() =>
      _ApiRecommendedJobsScreenState();
}

class _ApiRecommendedJobsScreenState
    extends ConsumerState<ApiRecommendedJobsScreen> {
  int page = 1;
  @override
  Widget build(BuildContext context) => JobScreenScaffold(
    title: 'Việc làm gợi ý',
    body: ref
        .watch(_matches(page))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_matches(page)),
              child: const Text('Không tải được gợi ý. Thử lại'),
            ),
          ),
          data: (result) {
            final items = (result['data'] as List).cast<Map<String, dynamic>>();
            final total = result['total'] as int;
            final limit = result['limit'] as int;
            final pages = (total / limit).ceil();
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                const Text(
                  'Gợi ý theo nội dung hồ sơ và kỹ năng; không tự động loại ứng viên.',
                ),
                if (result['truncated'] == true)
                  Text(
                    'Danh sách được tính trên tối đa ${result['candidateLimit']} việc làm gần nhất.',
                  ),
                if (items.isEmpty)
                  const Text('Chưa có việc làm phù hợp để hiển thị.'),
                for (final item in items)
                  Card(
                    child: ListTile(
                      title: Text(item['jobTitle'] as String),
                      subtitle: Text(
                        '${(item['company'] as Map)['displayName']} · ${_score(item['matchingScore'])}',
                      ),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => context.push('/jobs/${item['jobId']}/match'),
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

class ApiMatchExplanationScreen extends ConsumerWidget {
  const ApiMatchExplanationScreen({required this.jobId, super.key});
  final String jobId;
  @override
  Widget build(BuildContext context, WidgetRef ref) => JobScreenScaffold(
    title: 'Giải thích mức phù hợp',
    body: ref
        .watch(_match(jobId))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_match(jobId)),
              child: const Text('Không tải được kết quả. Thử lại'),
            ),
          ),
          data: (match) {
            final coverage = match['dataCoverage'] as Map;
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  match['jobTitle'] as String,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text('Mức phù hợp: ${_score(match['matchingScore'])}'),
                const Text(
                  'Thuật toán so sánh nội dung có trọng số; không phải mô hình học máy đã huấn luyện.',
                ),
                Text(
                  'Dữ liệu khả dụng: ${coverage['availableWeight']}/${coverage['totalWeight']}',
                ),
                if (coverage['limited'] == true)
                  const Text(
                    'Kết quả bị giới hạn do hồ sơ hoặc yêu cầu công việc chưa đầy đủ.',
                  ),
                for (final entry in const {
                  'skillScore': 'Kỹ năng',
                  'interestScore': 'Sở thích',
                  'assessmentScore': 'Đánh giá',
                  'qualificationScore': 'Bằng cấp',
                  'preferenceScore': 'Ưu tiên',
                }.entries)
                  ListTile(
                    title: Text(entry.value),
                    trailing: Text(_score(match[entry.key])),
                  ),
                const Text('Kỹ năng đã khai báo'),
                for (final skill in (match['matchedSkills'] as List))
                  Text('• ${(skill as Map)['name']}'),
                const Text('Kỹ năng chưa khai báo'),
                for (final skill in (match['missingSkills'] as List))
                  Text('• ${(skill as Map)['name']}'),
                for (final reason in (match['matchingReasons'] as List))
                  Text('• $reason'),
                TextButton(
                  onPressed: () => context.push('/jobs/$jobId'),
                  child: const Text('Xem việc làm'),
                ),
              ],
            );
          },
        ),
  );
}
