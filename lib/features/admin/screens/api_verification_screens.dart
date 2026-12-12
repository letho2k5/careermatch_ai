import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../admin_verification_repository.dart';
import '../widgets/admin_widgets.dart';

typedef _VerificationQuery = ({bool employers, int page, String? status});
final _verificationList = FutureProvider.autoDispose
    .family<Map<String, dynamic>, _VerificationQuery>(
      (ref, query) => ref
          .watch(adminVerificationRepositoryProvider)
          .list(
            employers: query.employers,
            page: query.page,
            status: query.status,
          ),
    );
final _verificationDetail = FutureProvider.autoDispose
    .family<Map<String, dynamic>, ({bool employers, String id})>(
      (ref, query) => ref
          .watch(adminVerificationRepositoryProvider)
          .detail(employers: query.employers, id: query.id),
    );

class ApiVerificationHub extends ConsumerStatefulWidget {
  const ApiVerificationHub({super.key});
  @override
  ConsumerState<ApiVerificationHub> createState() => _ApiVerificationHubState();
}

class _ApiVerificationHubState extends ConsumerState<ApiVerificationHub> {
  bool employers = false;
  int page = 1;
  String? status = 'PENDING';
  @override
  Widget build(BuildContext context) {
    final query = (employers: employers, page: page, status: status);
    return AdminPage(
      title: 'Yêu cầu xác minh',
      child: Column(
        children: [
          SegmentedButton<bool>(
            segments: const [
              ButtonSegment(value: false, label: Text('Doanh nghiệp')),
              ButtonSegment(value: true, label: Text('Nhà tuyển dụng')),
            ],
            selected: {employers},
            onSelectionChanged: (value) => setState(() {
              employers = value.first;
              page = 1;
            }),
          ),
          DropdownButton<String>(
            value: status ?? '',
            items: const [
              DropdownMenuItem(value: '', child: Text('Tất cả')),
              DropdownMenuItem(
                value: 'UNVERIFIED',
                child: Text('Chưa xác minh'),
              ),
              DropdownMenuItem(value: 'PENDING', child: Text('Chờ xác minh')),
              DropdownMenuItem(value: 'VERIFIED', child: Text('Đã xác minh')),
              DropdownMenuItem(value: 'REJECTED', child: Text('Đã từ chối')),
            ],
            onChanged: (value) => setState(() {
              status = value == '' ? null : value;
              page = 1;
            }),
          ),
          Expanded(
            child: ref
                .watch(_verificationList(query))
                .when(
                  loading: () =>
                      const Center(child: CircularProgressIndicator()),
                  error: (_, _) => Center(
                    child: TextButton(
                      onPressed: () => ref.invalidate(_verificationList(query)),
                      child: const Text('Không tải được danh sách. Thử lại'),
                    ),
                  ),
                  data: (result) {
                    final items = (result['data'] as List)
                        .cast<Map<String, dynamic>>();
                    final pages =
                        ((result['total'] as int) / (result['limit'] as int))
                            .ceil();
                    return ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        if (items.isEmpty) const Text('Không có kết quả.'),
                        for (final item in items)
                          Card(
                            child: ListTile(
                              title: Text(
                                employers
                                    ? '${(item['user'] as Map)['email']}'
                                    : '${item['displayName']}',
                              ),
                              subtitle: Text('${item['verificationStatus']}'),
                              onTap: () => Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) => ApiVerificationDetail(
                                    id: item['id'] as String,
                                    employers: employers,
                                  ),
                                ),
                              ),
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
          ),
        ],
      ),
    );
  }
}

class ApiVerificationDetail extends ConsumerStatefulWidget {
  const ApiVerificationDetail({
    required this.id,
    this.employers = false,
    super.key,
  });
  final String id;
  final bool employers;
  @override
  ConsumerState<ApiVerificationDetail> createState() =>
      _ApiVerificationDetailState();
}

class _ApiVerificationDetailState extends ConsumerState<ApiVerificationDetail> {
  bool busy = false;
  Future<void> decide(bool approve) async {
    final reason = TextEditingController();
    final route = DialogRoute<String>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(approve ? 'Phê duyệt xác minh?' : 'Từ chối xác minh?'),
        content: TextField(
          controller: reason,
          maxLength: 500,
          decoration: const InputDecoration(
            labelText: 'Lý do (ít nhất 3 ký tự)',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () {
              final value = reason.text.trim();
              if (value.length >= 3) Navigator.pop(dialog, value);
            },
            child: const Text('Xác nhận'),
          ),
        ],
      ),
    );
    final value = await Navigator.of(context).push(route);
    await route.completed;
    reason.dispose();
    if (!mounted || value == null || busy) return;
    setState(() => busy = true);
    try {
      await ref
          .read(adminVerificationRepositoryProvider)
          .decide(
            employers: widget.employers,
            id: widget.id,
            approve: approve,
            reason: value,
          );
      if (!mounted) return;
      ref.invalidate(_verificationList);
      ref.invalidate(
        _verificationDetail((employers: widget.employers, id: widget.id)),
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Không thể xử lý xác minh. Kiểm tra trạng thái và thử lại.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final query = (employers: widget.employers, id: widget.id);
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.employers ? 'Nhà tuyển dụng' : 'Doanh nghiệp'),
      ),
      body: ref
          .watch(_verificationDetail(query))
          .when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, _) => Center(
              child: TextButton(
                onPressed: () => ref.invalidate(_verificationDetail(query)),
                child: const Text(
                  'Không tìm thấy hoặc không tải được hồ sơ. Thử lại',
                ),
              ),
            ),
            data: (item) => ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  widget.employers
                      ? '${(item['user'] as Map)['email']}'
                      : '${item['displayName']}',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text('Trạng thái: ${item['verificationStatus']}'),
                if (widget.employers) ...[
                  Text('Chức danh: ${item['jobTitle'] ?? 'Chưa cung cấp'}'),
                  Text(
                    'Công ty: ${(item['company'] as Map?)?['displayName'] ?? 'Chưa cung cấp'}',
                  ),
                ] else ...[
                  Text('Tên pháp lý: ${item['legalName'] ?? 'Chưa cung cấp'}'),
                  Text(
                    'Mã doanh nghiệp: ${item['businessNumber'] ?? 'Chưa cung cấp'}',
                  ),
                ],
                if (item['verificationStatus'] == 'PENDING') ...[
                  FilledButton(
                    onPressed: busy ? null : () => decide(true),
                    child: const Text('Phê duyệt'),
                  ),
                  OutlinedButton(
                    onPressed: busy ? null : () => decide(false),
                    child: const Text('Từ chối'),
                  ),
                ],
              ],
            ),
          ),
    );
  }
}
