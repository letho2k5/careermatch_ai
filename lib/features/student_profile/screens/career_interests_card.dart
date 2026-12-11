import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../student_home/student_app_shell.dart';
import '../student_skills_repository.dart';

class CareerInterestsCard extends ConsumerStatefulWidget {
  const CareerInterestsCard({super.key});
  @override
  ConsumerState<CareerInterestsCard> createState() => _State();
}

class _State extends ConsumerState<CareerInterestsCard> {
  List<Map<String, dynamic>> categories = [];
  Set<String> selected = {};
  bool loading = true;
  bool failed = false;
  bool saving = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      failed = false;
    });
    try {
      final repo = ref.read(studentSkillsRepositoryProvider);
      final results = await Future.wait([repo.categories(), repo.interests()]);
      if (!mounted) return;
      setState(() {
        categories = results[0];
        selected = results[1].map((e) => e['categoryId'] as String).toSet();
      });
    } catch (_) {
      if (mounted) setState(() => failed = true);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _save() async {
    setState(() => saving = true);
    try {
      await ref
          .read(studentSkillsRepositoryProvider)
          .replaceInterests(selected.toList());
      await _load();
      if (mounted && !failed) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã lưu sở thích nghề nghiệp.')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể lưu sở thích. Vui lòng thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => SectionCard(
    title: 'Sở thích nghề nghiệp',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (loading) const LinearProgressIndicator(),
        if (failed)
          TextButton(
            onPressed: _load,
            child: const Text('Không thể tải sở thích. Thử lại'),
          ),
        if (!loading && !failed && categories.isEmpty)
          const Text('Chưa có danh mục nghề nghiệp.'),
        if (!loading && !failed)
          Wrap(
            spacing: 8,
            children: [
              for (final category in categories)
                FilterChip(
                  label: Text(category['name'] as String),
                  selected: selected.contains(category['id']),
                  onSelected: saving
                      ? null
                      : (value) => setState(() {
                          final id = category['id'] as String;
                          if (value) {
                            selected.add(id);
                          } else {
                            selected.remove(id);
                          }
                        }),
                ),
            ],
          ),
        if (!failed)
          TextButton(
            onPressed: loading || saving ? null : _save,
            child: const Text('Lưu sở thích'),
          ),
      ],
    ),
  );
}
