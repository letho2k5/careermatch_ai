import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../reports/my_reports_screen.dart';

import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../student_home/student_app_shell.dart';
import '../../career_guidance/screens/api_roadmap_screen.dart';
import '../jobs_repository.dart';
import '../state/job_discovery_state.dart';
import '../widgets/job_widgets.dart';

final _jobPage = FutureProvider.autoDispose
    .family<
      Map<String, dynamic>,
      ({String query, int page, String? type, String? mode, String sort})
    >(
      (ref, options) => ref
          .watch(jobsRepositoryProvider)
          .search(
            keyword: options.query,
            page: options.page,
            employmentType: options.type,
            workMode: options.mode,
            sortBy: options.sort,
            sortOrder: options.sort == 'expiresAt' ? 'asc' : 'desc',
          ),
    );
final _jobDetail = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>(
      (ref, id) => ref.watch(jobsRepositoryProvider).detail(id),
    );
final _relatedJobs = FutureProvider.autoDispose.family<List<dynamic>, String>(
  (ref, id) => ref.watch(jobsRepositoryProvider).related(id),
);
final _savedStatus = FutureProvider.autoDispose.family<bool, String>(
  (ref, id) => ref.watch(jobsRepositoryProvider).savedStatus(id),
);
final _savedJobs = FutureProvider.autoDispose.family<Map<String, dynamic>, int>(
  (ref, page) => ref.watch(jobsRepositoryProvider).saved(page: page),
);

class ApiJobSearchScreen extends ConsumerStatefulWidget {
  const ApiJobSearchScreen({this.initialQuery, super.key});
  final String? initialQuery;
  @override
  ConsumerState<ApiJobSearchScreen> createState() => _ApiJobSearchScreenState();
}

class _ApiJobSearchScreenState extends ConsumerState<ApiJobSearchScreen> {
  late final TextEditingController controller;
  @override
  void initState() {
    super.initState();
    controller = TextEditingController(
      text: widget.initialQuery ?? ref.read(jobDiscoveryProvider).query,
    );
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  void search() {
    ref.read(jobDiscoveryProvider.notifier).setQuery(controller.text.trim());
    context.push('/jobs/results');
  }

  @override
  Widget build(BuildContext context) => JobScreenScaffold(
    title: 'Tìm kiếm việc làm',
    body: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          TextField(
            controller: controller,
            textInputAction: TextInputAction.search,
            onSubmitted: (_) => search(),
            decoration: InputDecoration(
              labelText: 'Từ khóa',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: IconButton(
                tooltip: 'Xóa từ khóa',
                onPressed: controller.clear,
                icon: const Icon(Icons.clear),
              ),
            ),
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: search,
              child: const Text('Tìm kiếm'),
            ),
          ),
        ],
      ),
    ),
  );
}

class ApiJobResultsScreen extends ConsumerStatefulWidget {
  const ApiJobResultsScreen({required this.query, super.key});
  final String query;
  @override
  ConsumerState<ApiJobResultsScreen> createState() =>
      _ApiJobResultsScreenState();
}

class _ApiJobResultsScreenState extends ConsumerState<ApiJobResultsScreen> {
  int page = 1;
  String? type;
  String? mode;
  String sort = 'publishedAt';
  @override
  void didUpdateWidget(covariant ApiJobResultsScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.query != widget.query) page = 1;
  }

  @override
  Widget build(BuildContext context) {
    final key = (
      query: widget.query,
      page: page,
      type: type,
      mode: mode,
      sort: sort,
    );
    final result = ref.watch(_jobPage(key));
    return StudentAppShell(
      selectedTab: 1,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: InkWell(
              onTap: () => context.push('/jobs/search'),
              child: InputDecorator(
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                ),
                child: Text(
                  widget.query.isEmpty ? 'Tìm kiếm việc làm' : widget.query,
                ),
              ),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                DropdownButton<String>(
                  value: type,
                  hint: const Text('Loại công việc'),
                  items: [
                    const DropdownMenuItem(
                      value: null,
                      child: Text('Tất cả loại'),
                    ),
                    for (final value in [
                      'FULL_TIME',
                      'PART_TIME',
                      'CONTRACT',
                      'INTERNSHIP',
                      'TEMPORARY',
                    ])
                      DropdownMenuItem(value: value, child: Text(value)),
                  ],
                  onChanged: (value) => setState(() {
                    type = value;
                    page = 1;
                  }),
                ),
                const SizedBox(width: 12),
                DropdownButton<String>(
                  value: mode,
                  hint: const Text('Hình thức'),
                  items: [
                    const DropdownMenuItem(
                      value: null,
                      child: Text('Tất cả hình thức'),
                    ),
                    for (final value in ['ONSITE', 'HYBRID', 'REMOTE'])
                      DropdownMenuItem(value: value, child: Text(value)),
                  ],
                  onChanged: (value) => setState(() {
                    mode = value;
                    page = 1;
                  }),
                ),
                const SizedBox(width: 12),
                DropdownButton<String>(
                  value: sort,
                  items: const [
                    DropdownMenuItem(
                      value: 'publishedAt',
                      child: Text('Mới nhất'),
                    ),
                    DropdownMenuItem(
                      value: 'salaryMin',
                      child: Text('Lương tối thiểu'),
                    ),
                    DropdownMenuItem(
                      value: 'expiresAt',
                      child: Text('Hạn ứng tuyển'),
                    ),
                  ],
                  onChanged: (value) => setState(() {
                    sort = value!;
                    page = 1;
                  }),
                ),
              ],
            ),
          ),
          Expanded(
            child: result.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (_, _) =>
                  _Retry(onRetry: () => ref.invalidate(_jobPage(key))),
              data: (data) {
                final jobs = (data['data'] as List)
                    .cast<Map<String, dynamic>>();
                final total = data['total'] as int;
                final pages = data['totalPages'] as int;
                return ListView(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  children: [
                    Text(
                      '$total việc làm',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 12),
                    if (jobs.isEmpty)
                      const Center(
                        child: Text('Chưa tìm thấy việc làm phù hợp.'),
                      ),
                    for (final job in jobs) _JobTile(job: job),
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
          ),
        ],
      ),
    );
  }
}

class _JobTile extends StatelessWidget {
  const _JobTile({required this.job});
  final Map<String, dynamic> job;
  @override
  Widget build(BuildContext context) {
    final company = job['company'] as Map<String, dynamic>;
    return Card(
      child: ListTile(
        leading: const CircleAvatar(child: Icon(Icons.business_outlined)),
        title: Text(
          job['title'] as String,
          style: const TextStyle(
            color: AppColors.navy,
            fontWeight: FontWeight.w700,
          ),
        ),
        subtitle: Text(
          '${company['displayName']} · ${job['location'] ?? 'Chưa có địa điểm'}',
        ),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => context.push('/jobs/${job['id']}'),
      ),
    );
  }
}

class ApiJobDetailScreen extends ConsumerWidget {
  const ApiJobDetailScreen({required this.id, super.key});
  final String id;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(_jobDetail(id));
    final saved = ref.watch(_savedStatus(id));
    return JobScreenScaffold(
      title: 'Chi tiết việc làm',
      bottomAction: FilledButton(
        onPressed: data.hasValue ? () => context.push('/jobs/$id/apply') : null,
        child: const Text('Ứng tuyển'),
      ),
      actions: [
        IconButton(
          tooltip: 'Báo cáo việc làm',
          onPressed: data.hasValue
              ? () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => ReportJobScreen(jobId: id),
                  ),
                )
              : null,
          icon: const Icon(Icons.outlined_flag),
        ),
        saved.when(
          loading: () => const SizedBox(width: 48),
          error: (_, _) => IconButton(
            tooltip: 'Thử tải trạng thái đã lưu',
            onPressed: () => ref.invalidate(_savedStatus(id)),
            icon: const Icon(Icons.refresh),
          ),
          data: (value) => IconButton(
            tooltip: value ? 'Bỏ lưu việc làm' : 'Lưu việc làm',
            icon: Icon(value ? Icons.bookmark : Icons.bookmark_border),
            onPressed: () async {
              try {
                await ref.read(jobsRepositoryProvider).setSaved(id, !value);
                ref.invalidate(_savedStatus(id));
                ref.invalidate(_savedJobs);
              } catch (_) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Không thể cập nhật việc đã lưu.'),
                    ),
                  );
                }
              }
            },
          ),
        ),
      ],
      body: data.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, _) => _Retry(onRetry: () => ref.invalidate(_jobDetail(id))),
        data: (job) {
          final company = job['company'] as Map<String, dynamic>;
          final skills = (job['requiredSkills'] as List)
              .cast<Map<String, dynamic>>();
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                job['title'] as String,
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 8),
              Text(company['displayName'] as String),
              Text(job['location'] as String? ?? 'Chưa có địa điểm'),
              TextButton(
                onPressed: () => context.push('/jobs/$id/match'),
                child: const Text('Xem giải thích mức phù hợp'),
              ),
              TextButton(
                onPressed: () => context.push('/jobs/$id/compare-skills'),
                child: const Text('Đối chiếu kỹ năng'),
              ),
              CreateRoadmapButton(jobId: id),
              const SizedBox(height: 20),
              Text(
                'Mô tả công việc',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              Text(job['description'] as String),
              if (job['responsibilities'] != null) ...[
                const SizedBox(height: 16),
                Text(
                  'Trách nhiệm',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Text(job['responsibilities'] as String),
              ],
              if (job['qualifications'] != null) ...[
                const SizedBox(height: 16),
                Text('Yêu cầu', style: Theme.of(context).textTheme.titleMedium),
                Text(job['qualifications'] as String),
              ],
              const SizedBox(height: 16),
              Text('Kỹ năng', style: Theme.of(context).textTheme.titleMedium),
              Wrap(
                spacing: 8,
                children: [
                  for (final skill in skills)
                    Chip(
                      label: Text((skill['skill'] as Map)['name'] as String),
                    ),
                ],
              ),
              const SizedBox(height: 20),
              Text(
                'Việc làm liên quan',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              ref
                  .watch(_relatedJobs(id))
                  .when(
                    loading: () =>
                        const Center(child: CircularProgressIndicator()),
                    error: (_, _) => TextButton(
                      onPressed: () => ref.invalidate(_relatedJobs(id)),
                      child: const Text(
                        'Không tải được việc làm liên quan. Thử lại',
                      ),
                    ),
                    data: (jobs) => jobs.isEmpty
                        ? const Text('Chưa có việc làm liên quan.')
                        : Column(
                            children: [
                              for (final job in jobs)
                                _JobTile(
                                  job: Map<String, dynamic>.from(job as Map),
                                ),
                            ],
                          ),
                  ),
            ],
          );
        },
      ),
    );
  }
}

class ApiSavedJobsScreen extends ConsumerStatefulWidget {
  const ApiSavedJobsScreen({super.key});
  @override
  ConsumerState<ApiSavedJobsScreen> createState() => _ApiSavedJobsScreenState();
}

class _ApiSavedJobsScreenState extends ConsumerState<ApiSavedJobsScreen> {
  int page = 1;
  @override
  Widget build(BuildContext context) {
    final data = ref.watch(_savedJobs(page));
    return StudentAppShell(
      selectedTab: 1,
      child: data.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, _) =>
            _Retry(onRetry: () => ref.invalidate(_savedJobs(page))),
        data: (response) {
          final items = (response['data'] as List).cast<Map<String, dynamic>>();
          final total = response['total'] as int;
          final pages = response['totalPages'] as int;
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                'Việc làm đã lưu · $total',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 12),
              if (items.isEmpty) const Text('Bạn chưa lưu việc làm nào.'),
              for (final item in items)
                if (item['available'] == true && item['job'] != null)
                  _JobTile(job: item['job'] as Map<String, dynamic>)
                else
                  const Card(
                    child: ListTile(title: Text('Việc làm không còn khả dụng')),
                  ),
              if (pages > 1)
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    TextButton(
                      onPressed: page > 1 ? () => setState(() => page--) : null,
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

class _Retry extends StatelessWidget {
  const _Retry({required this.onRetry});
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text('Không thể tải dữ liệu. Vui lòng thử lại.'),
        TextButton(onPressed: onRetry, child: const Text('Thử lại')),
      ],
    ),
  );
}
