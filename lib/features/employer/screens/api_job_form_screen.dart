import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../student_profile/student_skills_repository.dart';
import '../employer_recruitment_repository.dart';
import 'employer_widgets.dart';

class ApiEmployerJobFormScreen extends ConsumerStatefulWidget {
  const ApiEmployerJobFormScreen({this.id, super.key});
  final String? id;
  @override
  ConsumerState<ApiEmployerJobFormScreen> createState() =>
      _ApiEmployerJobFormScreenState();
}

class _ApiEmployerJobFormScreenState
    extends ConsumerState<ApiEmployerJobFormScreen> {
  final form = GlobalKey<FormState>();
  final title = TextEditingController();
  final description = TextEditingController();
  final location = TextEditingController();
  final search = TextEditingController();
  final selected = <String, String>{};
  String employmentType = 'INTERNSHIP';
  String workMode = 'ONSITE';
  bool loading = false, busy = false, failed = false;
  List<Map<String, dynamic>> skills = [];
  int searchEpoch = 0;
  @override
  void initState() {
    super.initState();
    if (widget.id != null) load();
  }

  @override
  void dispose() {
    title.dispose();
    description.dispose();
    location.dispose();
    search.dispose();
    super.dispose();
  }

  Future<void> load() async {
    setState(() {
      loading = true;
      failed = false;
    });
    try {
      final job = await ref
          .read(employerRecruitmentRepositoryProvider)
          .job(widget.id!);
      if (!mounted) return;
      if (job['status'] != 'DRAFT' && job['status'] != 'REJECTED') {
        throw StateError('Job not editable');
      }
      title.text = job['title'] as String;
      description.text = job['description'] as String;
      location.text = job['location'] as String? ?? '';
      employmentType = job['employmentType'] as String;
      workMode = job['workMode'] as String;
      for (final item
          in (job['requiredSkills'] as List).cast<Map<String, dynamic>>()) {
        selected[item['skillId'] as String] =
            (item['skill'] as Map)['name'] as String;
      }
    } catch (_) {
      if (mounted) setState(() => failed = true);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> searchSkills() async {
    final epoch = ++searchEpoch;
    try {
      final result = await ref
          .read(studentSkillsRepositoryProvider)
          .search(search.text.trim());
      if (mounted && epoch == searchEpoch) setState(() => skills = result);
    } catch (_) {
      if (mounted && epoch == searchEpoch) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể tải danh mục kỹ năng.')),
        );
      }
    }
  }

  Future<void> save() async {
    if (busy || !form.currentState!.validate()) return;
    setState(() => busy = true);
    try {
      final data = {
        'title': title.text.trim(),
        'description': description.text.trim(),
        'location': location.text.trim().isEmpty ? null : location.text.trim(),
        'employmentType': employmentType,
        'workMode': workMode,
        'skillIds': selected.keys.toList(),
      };
      final repo = ref.read(employerRecruitmentRepositoryProvider);
      final job = widget.id == null
          ? await repo.createJob(data)
          : await repo.updateJob(widget.id!, data);
      final id = job['id'];
      if (id is! String || id.isEmpty) {
        throw const FormatException('Missing job ID');
      }
      if (mounted) context.go('/employer/jobs/$id');
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể lưu tin. Kiểm tra dữ liệu và thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => EmployerPage(
    title: widget.id == null ? 'Tạo tin tuyển dụng' : 'Sửa tin tuyển dụng',
    child: loading
        ? const Center(child: CircularProgressIndicator())
        : failed
        ? Center(
            child: TextButton(
              onPressed: load,
              child: const Text('Không thể tải tin. Thử lại'),
            ),
          )
        : Form(
            key: form,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                TextFormField(
                  controller: title,
                  maxLength: 180,
                  decoration: const InputDecoration(labelText: 'Tên công việc'),
                  validator: (v) => v == null || v.trim().isEmpty
                      ? 'Vui lòng nhập tên công việc'
                      : null,
                ),
                TextFormField(
                  controller: description,
                  maxLength: 20000,
                  maxLines: 5,
                  decoration: const InputDecoration(labelText: 'Mô tả'),
                  validator: (v) => v == null || v.trim().isEmpty
                      ? 'Vui lòng nhập mô tả'
                      : null,
                ),
                TextFormField(
                  controller: location,
                  maxLength: 180,
                  decoration: const InputDecoration(labelText: 'Địa điểm'),
                ),
                DropdownButtonFormField<String>(
                  initialValue: employmentType,
                  decoration: const InputDecoration(
                    labelText: 'Loại công việc',
                  ),
                  items: [
                    for (final v in [
                      'FULL_TIME',
                      'PART_TIME',
                      'CONTRACT',
                      'INTERNSHIP',
                      'TEMPORARY',
                    ])
                      DropdownMenuItem(value: v, child: Text(v)),
                  ],
                  onChanged: busy
                      ? null
                      : (v) => setState(() => employmentType = v!),
                ),
                DropdownButtonFormField<String>(
                  initialValue: workMode,
                  decoration: const InputDecoration(
                    labelText: 'Hình thức làm việc',
                  ),
                  items: [
                    for (final v in ['ONSITE', 'HYBRID', 'REMOTE'])
                      DropdownMenuItem(value: v, child: Text(v)),
                  ],
                  onChanged: busy ? null : (v) => setState(() => workMode = v!),
                ),
                const SizedBox(height: 16),
                Text(
                  'Kỹ năng yêu cầu',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Wrap(
                  spacing: 6,
                  children: [
                    for (final entry in selected.entries)
                      InputChip(
                        label: Text(entry.value),
                        onDeleted: busy
                            ? null
                            : () => setState(() => selected.remove(entry.key)),
                      ),
                  ],
                ),
                TextField(
                  controller: search,
                  decoration: InputDecoration(
                    labelText: 'Tìm kỹ năng',
                    suffixIcon: IconButton(
                      onPressed: searchSkills,
                      icon: const Icon(Icons.search),
                    ),
                  ),
                  onSubmitted: (_) => searchSkills(),
                ),
                for (final skill in skills)
                  ListTile(
                    title: Text(skill['name'] as String),
                    trailing: const Icon(Icons.add),
                    onTap: busy
                        ? null
                        : () => setState(
                            () => selected[skill['id'] as String] =
                                skill['name'] as String,
                          ),
                  ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: busy ? null : save,
                  child: Text(busy ? 'Đang lưu…' : 'Lưu tin nháp'),
                ),
              ],
            ),
          ),
  );
}
