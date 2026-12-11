import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../student_home/student_app_shell.dart';
import '../student_draft.dart';
import '../student_skills_repository.dart';

const _levels = {
  'BEGINNER': 'Cơ bản',
  'INTERMEDIATE': 'Trung cấp',
  'ADVANCED': 'Nâng cao',
  'EXPERT': 'Chuyên gia',
};

/// Skills are loaded from the authenticated API, never from demo defaults.
class StudentApiSkillsScreen extends ConsumerStatefulWidget {
  const StudentApiSkillsScreen({super.key});
  @override
  ConsumerState<StudentApiSkillsScreen> createState() => _State();
}

class _State extends ConsumerState<StudentApiSkillsScreen> {
  List<Map<String, dynamic>> _skills = [];
  bool _loading = true;
  bool _busy = false;
  bool _failed = false;
  String _query = '';
  StudentSkillsRepository get _repo =>
      ref.read(studentSkillsRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _failed = false;
    });
    try {
      final items = await _repo.skills();
      if (mounted) {
        final skills = <String, String>{};
        for (final item in items) {
          final skill = item['skill'];
          final proficiency = item['proficiency'];
          if (skill is Map &&
              skill['name'] is String &&
              proficiency is String) {
            skills[skill['name'] as String] =
                _levels[proficiency] ?? proficiency;
          }
        }
        final draft = ref.read(careerDraftProvider);
        ref
            .read(careerDraftProvider.notifier)
            .update(draft.copyWith(hardSkills: skills, softSkills: []));
        setState(() => _skills = items);
      }
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _change(Future<void> Function() action) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await action();
      await _load();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể cập nhật kỹ năng. Vui lòng thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _catalog() async {
    final selected = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (_) =>
          _CatalogDialog(existing: _skills.map((s) => s['skillId']).toSet()),
    );
    if (selected != null && mounted) {
      await _change(() => _repo.add(selected['id'] as String, 'BEGINNER'));
    }
  }

  @override
  Widget build(BuildContext context) {
    final visible = _skills.where((item) {
      final skill = item['skill'];
      return skill is Map &&
          (skill['name'] as String? ?? '').toLowerCase().contains(
            _query.toLowerCase(),
          );
    });
    return StudentPage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          StudentBackRow(
            title: 'Kỹ năng của bạn',
            trailing: TextButton(
              onPressed: _busy ? null : () => context.go('/student-experience'),
              child: const Text('Lưu thay đổi'),
            ),
          ),
          const Text('SDG 8 • Năng lực tuyển dụng công bằng'),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  onChanged: (value) => setState(() => _query = value),
                  decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.search),
                    hintText: 'Tìm kiếm kỹ năng',
                  ),
                ),
              ),
              IconButton(
                onPressed: _busy || _loading ? null : _catalog,
                tooltip: 'Thêm kỹ năng',
                icon: const Icon(Icons.add_circle_outline),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: 'Kỹ năng của bạn',
            child: Column(
              children: [
                if (_loading) const LinearProgressIndicator(),
                if (_failed)
                  TextButton(
                    onPressed: _load,
                    child: const Text('Không thể tải kỹ năng. Thử lại'),
                  ),
                if (!_loading && !_failed && visible.isEmpty)
                  const Text('Chưa có kỹ năng phù hợp.'),
                if (!_failed)
                  for (final item in visible) _skillRow(item),
              ],
            ),
          ),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: _busy || _loading || _failed
                ? null
                : () => context.go('/student-experience'),
            child: const Text('Xác nhận kỹ năng'),
          ),
        ],
      ),
    );
  }

  Widget _skillRow(Map<String, dynamic> item) {
    final skill = item['skill'] as Map;
    final id = item['skillId'] as String;
    final level = item['proficiency'] as String;
    return ListTile(
      title: Text(skill['name'] as String),
      subtitle: DropdownButton<String>(
        value: _levels.containsKey(level) ? level : null,
        hint: const Text('Chọn trình độ'),
        items: _levels.entries
            .map((e) => DropdownMenuItem(value: e.key, child: Text(e.value)))
            .toList(),
        onChanged: _busy
            ? null
            : (v) {
                if (v != null && v != level) _change(() => _repo.update(id, v));
              },
      ),
      trailing: IconButton(
        tooltip: 'Xóa kỹ năng ${skill['name']}',
        icon: const Icon(Icons.close),
        onPressed: _busy ? null : () => _change(() => _repo.remove(id)),
      ),
    );
  }
}

class _CatalogDialog extends ConsumerStatefulWidget {
  const _CatalogDialog({required this.existing});
  final Set<dynamic> existing;
  @override
  ConsumerState<_CatalogDialog> createState() => _CatalogDialogState();
}

class _CatalogDialogState extends ConsumerState<_CatalogDialog> {
  final controller = TextEditingController();
  List<Map<String, dynamic>> items = [];
  bool loading = true;
  bool failed = false;
  int generation = 0;
  int page = 1;
  @override
  void initState() {
    super.initState();
    _search();
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    final current = ++generation;
    setState(() {
      loading = true;
      failed = false;
    });
    try {
      final result = await ref
          .read(studentSkillsRepositoryProvider)
          .search(controller.text.trim(), page: page);
      if (mounted && current == generation) setState(() => items = result);
    } catch (_) {
      if (mounted && current == generation) setState(() => failed = true);
    } finally {
      if (mounted && current == generation) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Thêm kỹ năng'),
    content: SizedBox(
      width: double.maxFinite,
      height: 340,
      child: Column(
        children: [
          TextField(
            controller: controller,
            onSubmitted: (_) {
              page = 1;
              _search();
            },
            decoration: InputDecoration(
              hintText: 'Tìm kỹ năng',
              suffixIcon: IconButton(
                onPressed: () {
                  page = 1;
                  _search();
                },
                icon: const Icon(Icons.search),
              ),
            ),
          ),
          if (loading) const LinearProgressIndicator(),
          if (failed)
            TextButton(
              onPressed: _search,
              child: const Text('Không thể tải danh mục. Thử lại'),
            ),
          if (!loading && !failed && items.isEmpty)
            const Text('Không tìm thấy kỹ năng.'),
          Expanded(
            child: ListView(
              children: [
                for (final item in items)
                  ListTile(
                    title: Text(item['name'] as String),
                    enabled: !widget.existing.contains(item['id']),
                    trailing: widget.existing.contains(item['id'])
                        ? const Icon(Icons.check)
                        : const Icon(Icons.add),
                    onTap: () => Navigator.pop(context, item),
                  ),
              ],
            ),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              TextButton(
                onPressed: loading || page <= 1
                    ? null
                    : () {
                        page--;
                        _search();
                      },
                child: const Text('Trang trước'),
              ),
              Text('Trang $page'),
              TextButton(
                onPressed: loading || items.length < 100
                    ? null
                    : () {
                        page++;
                        _search();
                      },
                child: const Text('Trang sau'),
              ),
            ],
          ),
        ],
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Đóng'),
      ),
    ],
  );
}
