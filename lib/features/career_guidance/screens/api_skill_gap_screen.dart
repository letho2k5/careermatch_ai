import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../jobs/widgets/job_widgets.dart';
import '../skill_gap_repository.dart';

final _jobGap = FutureProvider.autoDispose.family<Map<String, dynamic>, String>(
  (ref, id) => ref.watch(skillGapRepositoryProvider).job(id),
);

class ApiJobSkillGapScreen extends ConsumerWidget {
  const ApiJobSkillGapScreen({required this.jobId, super.key});
  final String jobId;
  @override
  Widget build(BuildContext context, WidgetRef ref) => JobScreenScaffold(
    title: 'Đối chiếu kỹ năng',
    body: ref
        .watch(_jobGap(jobId))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(_jobGap(jobId)),
              child: const Text('Không tải được đối chiếu. Thử lại'),
            ),
          ),
          data: (gap) => ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                gap['targetTitle'] as String,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              Text(
                'Mức bao phủ: ${gap['skillCoverage'] == null ? 'Chưa đủ dữ liệu' : '${gap['skillCoverage']}%'}',
              ),
              const Text('Kỹ năng đã khai báo'),
              for (final skill in (gap['matchedSkills'] as List))
                ListTile(title: Text((skill as Map)['name'] as String)),
              const Text('Kỹ năng chưa khai báo'),
              for (final skill in (gap['missingSkills'] as List))
                ListTile(
                  title: Text((skill as Map)['name'] as String),
                  subtitle: Text(
                    skill['required'] == true ? 'Bắt buộc' : 'Ưu tiên',
                  ),
                ),
              const Text(
                'Chưa thể đánh giá mức độ thành thạo yêu cầu vì dữ liệu chưa có.',
              ),
              for (final recommendation in (gap['recommendations'] as List))
                Text((recommendation as Map)['reason'] as String),
            ],
          ),
        ),
  );
}
