import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../cv_repository.dart';
import '../../jobs/widgets/job_widgets.dart';

class ApiCvScreen extends ConsumerStatefulWidget {
  const ApiCvScreen({super.key});
  @override
  ConsumerState<ApiCvScreen> createState() => _ApiCvScreenState();
}

class _ApiCvScreenState extends ConsumerState<ApiCvScreen> {
  late Future<List<dynamic>> future;
  bool busy = false;
  double? progress;
  @override
  void initState() {
    super.initState();
    future = ref.read(cvRepositoryProvider).list();
  }

  void reload() =>
      setState(() => future = ref.read(cvRepositoryProvider).list());
  void message(String text) =>
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));

  Future<void> upload() async {
    try {
      final file = await FilePicker.pickFile(
        type: FileType.custom,
        allowedExtensions: const ['pdf', 'docx'],
      );
      if (!mounted || file == null) return;
      final size = file.lengthSync() ?? await file.length();
      if (!mounted) return;
      final extension = file.name.split('.').last.toLowerCase();
      if (!['pdf', 'docx'].contains(extension) ||
          size == null ||
          size <= 0 ||
          size > 10 * 1024 * 1024) {
        message('Chọn tệp PDF hoặc DOCX có dung lượng từ 1 byte đến 10 MiB.');
        return;
      }
      final bytes = await file.readAsBytes();
      if (!mounted) return;
      if (bytes.isEmpty || bytes.length > 10 * 1024 * 1024) {
        message('Dung lượng tệp không hợp lệ hoặc vượt quá 10 MiB.');
        return;
      }
      setState(() {
        busy = true;
        progress = null;
      });
      await ref
          .read(cvRepositoryProvider)
          .upload(
            bytes: bytes,
            name: file.name,
            onProgress: (sent, total) {
              if (mounted && total > 0) setState(() => progress = sent / total);
            },
          );
      if (!mounted) return;
      reload();
      message('Đã tải CV lên.');
    } catch (_) {
      if (mounted) {
        message('Không thể tải CV lên. Kiểm tra tệp và kết nối rồi thử lại.');
      }
    } finally {
      if (mounted) {
        setState(() {
          busy = false;
          progress = null;
        });
      }
    }
  }

  Future<void> action(Future<void> Function() run) async {
    setState(() => busy = true);
    try {
      await run();
      if (mounted) reload();
    } catch (_) {
      if (mounted) message('Không thể cập nhật CV. Vui lòng thử lại.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> rename(Map<String, dynamic> cv) async {
    final controller = TextEditingController(text: cv['name'] as String);
    final name = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Đổi tên CV'),
        content: TextField(controller: controller, maxLength: 180),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () =>
                Navigator.pop(dialogContext, controller.text.trim()),
            child: const Text('Lưu'),
          ),
        ],
      ),
    );
    controller.dispose();
    if (!mounted || name == null || name.isEmpty) return;
    await action(() async {
      await ref.read(cvRepositoryProvider).rename(cv['id'] as String, name);
    });
  }

  Future<void> confirmDelete(Map<String, dynamic> cv) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Xóa CV?'),
        content: Text('Xóa ${cv['name']} khỏi hồ sơ của bạn?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Xóa'),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true) return;
    await action(
      () => ref.read(cvRepositoryProvider).delete(cv['id'] as String),
    );
  }

  Future<void> download(Map<String, dynamic> cv) async {
    setState(() => busy = true);
    try {
      final bytes = await ref
          .read(cvRepositoryProvider)
          .download(cv['id'] as String);
      if (!mounted) return;
      final destination = await FilePicker.saveFile(
        fileName: cv['name'] as String,
        bytes: bytes,
        mimeType: cv['mimeType'] as String? ?? 'application/octet-stream',
        dialogTitle: 'Lưu CV',
      );
      if (mounted && destination != null) message('Đã lưu CV.');
    } catch (_) {
      if (mounted) message('Không thể tải hoặc lưu CV. Vui lòng thử lại.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => JobScreenScaffold(
    title: 'Quản lý CV',
    body: FutureBuilder<List<dynamic>>(
      future: future,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Center(
            child: TextButton(
              onPressed: reload,
              child: const Text('Không thể tải CV. Thử lại'),
            ),
          );
        }
        final cvs = snapshot.data!.cast<Map<String, dynamic>>();
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const Text('Hỗ trợ PDF và DOCX tối đa 10 MiB.'),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: busy ? null : upload,
              icon: const Icon(Icons.upload_file),
              label: const Text('Tải CV lên'),
            ),
            if (busy) LinearProgressIndicator(value: progress),
            if (cvs.isEmpty)
              const Padding(
                padding: EdgeInsets.all(20),
                child: Text('Bạn chưa có CV trên máy chủ.'),
              ),
            for (final cv in cvs)
              Card(
                child: ListTile(
                  title: Text(cv['name'] as String),
                  subtitle: Text(
                    '${cv['size']} byte${cv['isDefault'] == true ? ' · Mặc định' : ''}',
                  ),
                  trailing: PopupMenuButton<String>(
                    enabled: !busy,
                    onSelected: (choice) {
                      if (choice == 'rename') {
                        rename(cv);
                      }
                      if (choice == 'download') {
                        download(cv);
                      }
                      if (choice == 'default') {
                        action(() async {
                          await ref
                              .read(cvRepositoryProvider)
                              .setDefault(cv['id'] as String);
                        });
                      }
                      if (choice == 'delete') {
                        confirmDelete(cv);
                      }
                    },
                    itemBuilder: (_) => const [
                      PopupMenuItem(
                        value: 'download',
                        child: Text('Tải xuống'),
                      ),
                      PopupMenuItem(value: 'rename', child: Text('Đổi tên')),
                      PopupMenuItem(
                        value: 'default',
                        child: Text('Đặt mặc định'),
                      ),
                      PopupMenuItem(value: 'delete', child: Text('Xóa CV')),
                    ],
                  ),
                ),
              ),
          ],
        );
      },
    ),
  );
}
