import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../employer_recruitment_repository.dart';
import 'employer_widgets.dart';

typedef _ListQuery = ({int page, String search, String? status});

final _jobs = FutureProvider.autoDispose
    .family<Map<String, dynamic>, _ListQuery>(
      (ref, query) => ref
          .watch(employerRecruitmentRepositoryProvider)
          .jobs(
            page: query.page,
            search: query.search.isEmpty ? null : query.search,
            status: query.status,
          ),
    );
final _job = FutureProvider.autoDispose.family<Map<String, dynamic>, String>(
  (ref, id) => ref.watch(employerRecruitmentRepositoryProvider).job(id),
);
final _candidates = FutureProvider.autoDispose
    .family<Map<String, dynamic>, _ListQuery>(
      (ref, query) => ref
          .watch(employerRecruitmentRepositoryProvider)
          .candidates(
            page: query.page,
            keyword: query.search.isEmpty ? null : query.search,
            status: query.status,
          ),
    );
final _candidate = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>(
      (ref, id) =>
          ref.watch(employerRecruitmentRepositoryProvider).candidate(id),
    );
final _history = FutureProvider.autoDispose.family<List<dynamic>, String>(
  (ref, id) =>
      ref.watch(employerRecruitmentRepositoryProvider).candidateHistory(id),
);

final _dashboard = FutureProvider.autoDispose<List<Map<String, dynamic>>>((
  ref,
) {
  final repo = ref.watch(employerRecruitmentRepositoryProvider);
  return Future.wait([
    repo.jobs(limit: 1),
    repo.jobs(limit: 1, status: 'PUBLISHED'),
    repo.jobs(limit: 1, status: 'PENDING_REVIEW'),
    repo.jobs(limit: 1, status: 'CLOSED'),
    repo.candidates(limit: 5),
    for (final status in [
      'SUBMITTED',
      'UNDER_REVIEW',
      'SHORTLISTED',
      'INTERVIEWING',
      'OFFERED',
      'HIRED',
      'REJECTED',
      'WITHDRAWN',
    ])
      repo.candidates(limit: 1, status: status),
  ]);
});

class ApiEmployerDashboardScreen extends ConsumerWidget {
  const ApiEmployerDashboardScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) => EmployerPage(
    title: 'Bảng điều khiển',
    child: ref
        .watch(_dashboard)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => _Retry(onRetry: () => ref.invalidate(_dashboard)),
          data: (data) => ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                'Quản trị cơ hội nghề nghiệp',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 12),
              Card(
                child: Column(
                  children: [
                    ListTile(
                      title: const Text('Tổng tin tuyển dụng'),
                      trailing: Text('${data[0]['total']}'),
                      onTap: () => context.go('/employer/jobs'),
                    ),
                    ListTile(
                      title: const Text('Đang đăng'),
                      trailing: Text('${data[1]['total']}'),
                    ),
                    ListTile(
                      title: const Text('Chờ duyệt'),
                      trailing: Text('${data[2]['total']}'),
                    ),
                    ListTile(
                      title: const Text('Đã đóng'),
                      trailing: Text('${data[3]['total']}'),
                    ),
                    ListTile(
                      title: const Text('Tổng hồ sơ ứng tuyển'),
                      trailing: Text('${data[4]['total']}'),
                      onTap: () => context.go('/employer/candidates'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Tổng hợp trạng thái hồ sơ',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              for (final (index, status) in [
                'SUBMITTED',
                'UNDER_REVIEW',
                'SHORTLISTED',
                'INTERVIEWING',
                'OFFERED',
                'HIRED',
                'REJECTED',
                'WITHDRAWN',
              ].indexed)
                ListTile(
                  title: Text(status),
                  trailing: Text('${data[index + 5]['total']}'),
                ),
              const SizedBox(height: 12),
              Text(
                'Hồ sơ gần đây',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              if ((data[4]['data'] as List).isEmpty)
                const Text('Chưa có hồ sơ ứng tuyển.'),
              for (final candidate
                  in (data[4]['data'] as List).cast<Map<String, dynamic>>())
                Card(
                  child: ListTile(
                    title: Text(_candidateName(candidate)),
                    subtitle: Text(
                      '${(candidate['job'] as Map)['title']} · ${candidate['status']}',
                    ),
                    onTap: () =>
                        context.push('/employer/candidates/${candidate['id']}'),
                  ),
                ),
            ],
          ),
        ),
  );
}

class ApiEmployerJobsScreen extends ConsumerStatefulWidget {
  const ApiEmployerJobsScreen({super.key});
  @override
  ConsumerState<ApiEmployerJobsScreen> createState() =>
      _ApiEmployerJobsScreenState();
}

class _ApiEmployerJobsScreenState extends ConsumerState<ApiEmployerJobsScreen> {
  int page = 1;
  String search = '';
  String? status;
  final searchController = TextEditingController();

  @override
  void dispose() {
    searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = (page: page, search: search, status: status);
    return EmployerPage(
      title: 'Tin tuyển dụng',
      child: ref
          .watch(_jobs(query))
          .when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, _) =>
                _Retry(onRetry: () => ref.invalidate(_jobs(query))),
            data: (response) {
              final items = (response['data'] as List)
                  .cast<Map<String, dynamic>>();
              final total = response['total'] as int;
              final limit = response['limit'] as int;
              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text(
                    '$total tin tuyển dụng',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  TextField(
                    controller: searchController,
                    decoration: const InputDecoration(
                      labelText: 'Tìm tin tuyển dụng',
                    ),
                    onSubmitted: (value) => setState(() {
                      search = value.trim();
                      page = 1;
                    }),
                  ),
                  DropdownButtonFormField<String>(
                    initialValue: status ?? '',
                    decoration: const InputDecoration(labelText: 'Trạng thái'),
                    items: [
                      DropdownMenuItem(value: '', child: Text('Tất cả')),
                      for (final value in [
                        'DRAFT',
                        'PENDING_REVIEW',
                        'PUBLISHED',
                        'PAUSED',
                        'CLOSED',
                        'REJECTED',
                      ])
                        DropdownMenuItem(value: value, child: Text(value)),
                    ],
                    onChanged: (value) => setState(() {
                      status = value == '' ? null : value;
                      page = 1;
                    }),
                  ),
                  FilledButton.icon(
                    onPressed: () =>
                        context.push('/employer/jobs/create/step-1'),
                    icon: const Icon(Icons.add),
                    label: const Text('Tạo tin'),
                  ),
                  const SizedBox(height: 12),
                  if (items.isEmpty) const Text('Chưa có tin tuyển dụng.'),
                  for (final item in items)
                    Card(
                      child: ListTile(
                        title: Text(item['title'] as String),
                        subtitle: Text('Trạng thái: ${item['status']}'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () =>
                            context.push('/employer/jobs/${item['id']}'),
                      ),
                    ),
                  _Pagination(
                    page: page,
                    pages: (total / limit).ceil(),
                    onPage: (value) => setState(() => page = value),
                  ),
                ],
              );
            },
          ),
    );
  }
}

class ApiEmployerJobDetailScreen extends ConsumerStatefulWidget {
  const ApiEmployerJobDetailScreen({required this.id, super.key});
  final String id;
  @override
  ConsumerState<ApiEmployerJobDetailScreen> createState() =>
      _ApiEmployerJobDetailScreenState();
}

class _ApiEmployerJobDetailScreenState
    extends ConsumerState<ApiEmployerJobDetailScreen> {
  bool busy = false;
  Future<void> transition(String action) async {
    if (action == 'close' || action == 'delete') {
      final yes = await showDialog<bool>(
        context: context,
        builder: (dialog) => AlertDialog(
          title: Text(
            action == 'close' ? 'Đóng tin tuyển dụng?' : 'Xóa tin nháp?',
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
      if (!mounted || yes != true) return;
    }
    setState(() => busy = true);
    try {
      final repo = ref.read(employerRecruitmentRepositoryProvider);
      switch (action) {
        case 'submit':
          await repo.submitJob(widget.id);
        case 'close':
          await repo.closeJob(widget.id);
        case 'reopen':
          await repo.reopenJob(widget.id);
        case 'delete':
          await repo.deleteDraft(widget.id);
      }
      ref.invalidate(_jobs);
      ref.invalidate(_job(widget.id));
      ref.invalidate(_dashboard);
      if (mounted && action == 'delete') context.go('/employer/jobs');
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Không thể cập nhật tin. Kiểm tra trạng thái và thử lại.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => EmployerPage(
    title: 'Chi tiết tin tuyển dụng',
    child: ref
        .watch(_job(widget.id))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) =>
              _Retry(onRetry: () => ref.invalidate(_job(widget.id))),
          data: (job) {
            final status = job['status'];
            final skills = (job['requiredSkills'] as List)
                .cast<Map<String, dynamic>>();
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  job['title'] as String,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text('Trạng thái: $status'),
                const SizedBox(height: 12),
                Text(job['description'] as String),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final item in skills)
                      Chip(
                        label: Text((item['skill'] as Map)['name'] as String),
                      ),
                  ],
                ),
                if (status == 'DRAFT' || status == 'REJECTED') ...[
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () =>
                              context.push('/employer/jobs/${widget.id}/edit'),
                    child: const Text('Sửa tin'),
                  ),
                  FilledButton(
                    onPressed: busy ? null : () => transition('submit'),
                    child: const Text('Gửi duyệt'),
                  ),
                ],
                if (status == 'PUBLISHED' || status == 'PAUSED')
                  OutlinedButton(
                    onPressed: busy ? null : () => transition('close'),
                    child: const Text('Đóng tin'),
                  ),
                if (status == 'CLOSED')
                  OutlinedButton(
                    onPressed: busy ? null : () => transition('reopen'),
                    child: const Text('Gửi duyệt mở lại'),
                  ),
                if (status == 'DRAFT')
                  TextButton(
                    onPressed: busy ? null : () => transition('delete'),
                    child: const Text('Xóa tin nháp'),
                  ),
              ],
            );
          },
        ),
  );
}

class ApiEmployerCandidatesScreen extends ConsumerStatefulWidget {
  const ApiEmployerCandidatesScreen({super.key});
  @override
  ConsumerState<ApiEmployerCandidatesScreen> createState() =>
      _ApiEmployerCandidatesScreenState();
}

class _ApiEmployerCandidatesScreenState
    extends ConsumerState<ApiEmployerCandidatesScreen> {
  int page = 1;
  String search = '';
  String? status;
  final searchController = TextEditingController();

  @override
  void dispose() {
    searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = (page: page, search: search, status: status);
    return EmployerPage(
      title: 'Ứng viên',
      child: ref
          .watch(_candidates(query))
          .when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, _) =>
                _Retry(onRetry: () => ref.invalidate(_candidates(query))),
            data: (response) {
              final items = (response['data'] as List)
                  .cast<Map<String, dynamic>>();
              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text(
                    '${response['total']} hồ sơ',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  TextField(
                    controller: searchController,
                    decoration: const InputDecoration(
                      labelText: 'Tìm ứng viên',
                    ),
                    onSubmitted: (value) => setState(() {
                      search = value.trim();
                      page = 1;
                    }),
                  ),
                  DropdownButtonFormField<String>(
                    initialValue: status ?? '',
                    decoration: const InputDecoration(labelText: 'Trạng thái'),
                    items: [
                      DropdownMenuItem(value: '', child: Text('Tất cả')),
                      for (final value in [
                        'SUBMITTED',
                        'UNDER_REVIEW',
                        'SHORTLISTED',
                        'INTERVIEWING',
                        'OFFERED',
                        'HIRED',
                        'REJECTED',
                        'WITHDRAWN',
                      ])
                        DropdownMenuItem(value: value, child: Text(value)),
                    ],
                    onChanged: (value) => setState(() {
                      status = value == '' ? null : value;
                      page = 1;
                    }),
                  ),
                  if (items.isEmpty) const Text('Chưa có hồ sơ ứng tuyển.'),
                  for (final item in items)
                    Card(
                      child: ListTile(
                        title: Text(_candidateName(item)),
                        subtitle: Text(
                          '${(item['job'] as Map)['title']} · ${item['status']}',
                        ),
                        onTap: () =>
                            context.push('/employer/candidates/${item['id']}'),
                        trailing: const Icon(Icons.chevron_right),
                      ),
                    ),
                  _Pagination(
                    page: page,
                    pages: response['totalPages'] as int,
                    onPage: (value) => setState(() => page = value),
                  ),
                ],
              );
            },
          ),
    );
  }
}

String _candidateName(Map<String, dynamic> candidate) {
  final user = (candidate['studentProfile'] as Map)['user'] as Map;
  final name = '${user['lastName'] ?? ''} ${user['firstName'] ?? ''}'.trim();
  return name.isEmpty ? 'Ứng viên' : name;
}

class ApiEmployerCandidateDetailScreen extends ConsumerStatefulWidget {
  const ApiEmployerCandidateDetailScreen({required this.id, super.key});
  final String id;
  @override
  ConsumerState<ApiEmployerCandidateDetailScreen> createState() =>
      _ApiEmployerCandidateDetailScreenState();
}

class _ApiEmployerCandidateDetailScreenState
    extends ConsumerState<ApiEmployerCandidateDetailScreen> {
  bool busy = false;
  Future<void> update(String status) async {
    final noteController = TextEditingController();
    final accepted = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text('Chuyển trạng thái thành $status?'),
        content: status == 'REJECTED'
            ? TextField(
                controller: noteController,
                maxLength: 1000,
                decoration: const InputDecoration(labelText: 'Lý do từ chối'),
              )
            : null,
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
    final note = noteController.text.trim();
    noteController.dispose();
    if (!mounted || accepted != true) return;
    if (status == 'REJECTED' && note.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng nhập lý do từ chối.')),
      );
      return;
    }
    setState(() => busy = true);
    try {
      await ref
          .read(employerRecruitmentRepositoryProvider)
          .updateCandidate(widget.id, status, note: note.isEmpty ? null : note);
      ref.invalidate(_candidate(widget.id));
      ref.invalidate(_history(widget.id));
      ref.invalidate(_candidates);
      ref.invalidate(_dashboard);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể cập nhật trạng thái.')),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> download(Map cv) async {
    setState(() => busy = true);
    try {
      final bytes = await ref
          .read(employerRecruitmentRepositoryProvider)
          .downloadCandidateCv(widget.id);
      if (!mounted) return;
      await FilePicker.saveFile(
        fileName: cv['name'] as String,
        bytes: bytes,
        mimeType: cv['mimeType'] as String,
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(const SnackBar(content: Text('Không thể tải CV.')));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => EmployerPage(
    title: 'Hồ sơ ứng viên',
    child: ref
        .watch(_candidate(widget.id))
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) =>
              _Retry(onRetry: () => ref.invalidate(_candidate(widget.id))),
          data: (candidate) {
            const transitions = <String, List<String>>{
              'SUBMITTED': ['UNDER_REVIEW', 'REJECTED'],
              'UNDER_REVIEW': ['SHORTLISTED', 'REJECTED'],
              'SHORTLISTED': ['INTERVIEWING', 'REJECTED'],
              'INTERVIEWING': ['OFFERED', 'REJECTED'],
              'OFFERED': ['HIRED', 'REJECTED'],
            };
            final profile = candidate['studentProfile'] as Map;
            final cv = candidate['cv'] as Map?;
            final options =
                transitions[candidate['status']] ?? const <String>[];
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  _candidateName(candidate),
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text(
                  '${(candidate['job'] as Map)['title']} · ${candidate['status']}',
                ),
                Text('Trường: ${profile['university'] ?? 'Chưa cung cấp'}'),
                Text('Ngành: ${profile['major'] ?? 'Chưa cung cấp'}'),
                if (candidate['coverLetter'] != null)
                  Text('Thư ứng tuyển: ${candidate['coverLetter']}'),
                if (cv != null)
                  OutlinedButton(
                    onPressed: busy ? null : () => download(cv),
                    child: Text('Tải CV: ${cv['name']}'),
                  ),
                for (final status in options)
                  OutlinedButton(
                    onPressed: busy ? null : () => update(status),
                    child: Text('Chuyển sang $status'),
                  ),
                Text(
                  'Lịch sử trạng thái',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                ref
                    .watch(_history(widget.id))
                    .when(
                      loading: () => const LinearProgressIndicator(),
                      error: (_, _) => TextButton(
                        onPressed: () => ref.invalidate(_history(widget.id)),
                        child: const Text('Không tải được lịch sử · Thử lại'),
                      ),
                      data: (events) => Column(
                        children: [
                          for (final event
                              in events.cast<Map<String, dynamic>>())
                            ListTile(
                              title: Text(event['status'] as String),
                              subtitle: Text(event['createdAt'] as String),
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

class _Pagination extends StatelessWidget {
  const _Pagination({
    required this.page,
    required this.pages,
    required this.onPage,
  });
  final int page, pages;
  final ValueChanged<int> onPage;
  @override
  Widget build(BuildContext context) => pages <= 1
      ? const SizedBox.shrink()
      : Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            TextButton(
              onPressed: page > 1 ? () => onPage(page - 1) : null,
              child: const Text('Trước'),
            ),
            Text('$page / $pages'),
            TextButton(
              onPressed: page < pages ? () => onPage(page + 1) : null,
              child: const Text('Tiếp'),
            ),
          ],
        );
}

class _Retry extends StatelessWidget {
  const _Retry({required this.onRetry});
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => Center(
    child: TextButton(
      onPressed: onRetry,
      child: const Text('Không thể tải dữ liệu. Thử lại'),
    ),
  );
}
