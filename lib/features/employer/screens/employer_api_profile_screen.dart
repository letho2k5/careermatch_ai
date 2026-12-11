import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../employer_profile_repository.dart';
import 'employer_widgets.dart';

/// Displays and updates only the authenticated employer's server records.
class EmployerApiProfileScreen extends ConsumerStatefulWidget {
  const EmployerApiProfileScreen({super.key, this.verificationOnly = false});
  final bool verificationOnly;
  @override
  ConsumerState<EmployerApiProfileScreen> createState() => _State();
}

class _State extends ConsumerState<EmployerApiProfileScreen> {
  final form = GlobalKey<FormState>();
  final fields = <String, TextEditingController>{
    for (final key in [
      'firstName',
      'lastName',
      'jobTitle',
      'department',
      'phone',
      'contactEmail',
      'displayName',
      'slug',
      'legalName',
      'businessNumber',
      'headquarters',
      'industry',
      'websiteUrl',
    ])
      key: TextEditingController(),
  };
  bool loading = true;
  bool busy = false;
  bool failed = false;
  bool hasCompany = false;
  Map<String, dynamic> status = {};
  String? employerStatus;
  Map<String, dynamic> progress = {};
  EmployerProfileRepository get repo =>
      ref.read(employerProfileRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    for (final c in fields.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      failed = false;
    });
    try {
      final results = await Future.wait([
        repo.getProfile(),
        repo.completion(),
        repo.verification(),
      ]);
      Map<String, dynamic>? company;
      try {
        company = await repo.company();
      } on DioException catch (error) {
        if (error.response?.statusCode != 404) rethrow;
      }
      if (!mounted) return;
      final profile = results[0];
      final user = profile['user'] as Map;
      for (final key in ['firstName', 'lastName']) {
        fields[key]!.text = user[key] as String? ?? '';
      }
      for (final key in ['jobTitle', 'department', 'phone', 'contactEmail']) {
        fields[key]!.text = profile[key] as String? ?? '';
      }
      for (final key in [
        'displayName',
        'slug',
        'legalName',
        'businessNumber',
        'headquarters',
        'industry',
        'websiteUrl',
      ]) {
        fields[key]!.text = company?[key] as String? ?? '';
      }
      setState(() {
        hasCompany = company != null;
        status = results[2];
        progress = results[1];
        employerStatus = profile['verificationStatus'] as String?;
      });
    } catch (_) {
      if (mounted) setState(() => failed = true);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _run(Future<void> Function() action) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await action();
      await _load();
      if (mounted && !failed) {
        ScaffoldMessenger.of(context)
            .showSnackBar(const SnackBar(content: Text('Đã lưu thay đổi.')));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể cập nhật. Kiểm tra dữ liệu và thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget _field(
    String key,
    String label, {
    bool required = false,
    String? Function(String?)? validator,
  }) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 6),
          child: Text(
            label,
            style: const TextStyle(
              color: AppColors.navy,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        TextFormField(
          controller: fields[key],
          enabled: !busy,
          decoration: InputDecoration(hintText: label),
          validator:
              validator ??
              (required
                  ? (v) => v == null || v.trim().isEmpty
                        ? 'Vui lòng nhập $label'
                        : null
                  : null),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) => EmployerPage(
    title: widget.verificationOnly
        ? 'Xác minh doanh nghiệp'
        : 'Thiết lập công ty',
    child: loading
        ? const Center(child: CircularProgressIndicator())
        : failed
        ? Center(
            child: TextButton(
              onPressed: _load,
              child: const Text('Không thể tải hồ sơ. Thử lại'),
            ),
          )
        : Form(
            key: form,
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (!widget.verificationOnly) ...[
                    const LinearProgressIndicator(
                      value: 1 / 3,
                      minHeight: 7,
                      borderRadius: BorderRadius.all(Radius.circular(8)),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Bước 1 / 3 · Hồ sơ doanh nghiệp',
                      style: TextStyle(color: AppColors.blue, fontSize: 12),
                    ),
                    employerSectionTitle('Thông tin công ty'),
                  ],
                  Text(
                    'Trạng thái xác minh công ty: ${status['verificationStatus'] ?? 'Chưa có công ty'}',
                  ),
                  Text(
                    'Trạng thái nhà tuyển dụng: ${employerStatus ?? 'Chưa xác định'}',
                  ),
                  const SizedBox(height: 8),
                  Text('Hoàn thiện hồ sơ: ${progress['percentage'] ?? 0}%'),
                  if (!widget.verificationOnly) ...[
                    const SizedBox(height: 16),
                    Text(
                      'Thông tin nhà tuyển dụng',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    _field('lastName', 'Họ'),
                    _field('firstName', 'Tên'),
                    _field('jobTitle', 'Chức danh'),
                    _field('department', 'Phòng ban'),
                    _field('phone', 'Điện thoại'),
                    _field('contactEmail', 'Email liên hệ'),
                    OutlinedButton(
                      onPressed: busy
                          ? null
                          : () => _run(() async {
                              final data = {
                                for (final key in [
                                  'firstName',
                                  'lastName',
                                  'jobTitle',
                                  'department',
                                  'phone',
                                  'contactEmail',
                                ])
                                  key: fields[key]!.text.trim().isEmpty
                                      ? null
                                      : fields[key]!.text.trim(),
                              };
                              await repo.updateProfile(data);
                            }),
                      child: const Text('Lưu hồ sơ nhà tuyển dụng'),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      hasCompany ? 'Thông tin công ty' : 'Tạo công ty',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    _field('displayName', 'Tên công ty', required: true),
                    _field(
                      'slug',
                      'Mã định danh (slug)',
                      required: true,
                      validator: (value) =>
                          value != null &&
                              RegExp(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
                                  .hasMatch(value.trim())
                          ? null
                          : 'Dùng chữ thường, số và dấu gạch ngang',
                    ),
                    _field('legalName', 'Tên pháp lý'),
                    _field('businessNumber', 'Mã số doanh nghiệp'),
                    _field('headquarters', 'Địa chỉ trụ sở'),
                    _field('industry', 'Lĩnh vực'),
                    _field('websiteUrl', 'Website'),
                    FilledButton(
                      onPressed: busy
                          ? null
                          : () {
                              if (!form.currentState!.validate()) return;
                              _run(() async {
                                final data = {
                                  for (final key in [
                                    'displayName',
                                    'slug',
                                    'legalName',
                                    'businessNumber',
                                    'headquarters',
                                    'industry',
                                    'websiteUrl',
                                  ])
                                    key: fields[key]!.text.trim().isEmpty
                                        ? null
                                        : fields[key]!.text.trim(),
                                };
                                if (hasCompany) {
                                  await repo.updateCompany(data);
                                } else {
                                  await repo.createCompany(data);
                                }
                              });
                            },
                      child: Text(hasCompany ? 'Lưu công ty' : 'Tạo công ty'),
                    ),
                  ],
                  const SizedBox(height: 12),
                  if (hasCompany)
                    OutlinedButton(
                      onPressed: busy
                          ? null
                          : () => _run(() async {
                              await repo.requestCompanyVerification();
                            }),
                      child: const Text('Gửi yêu cầu xác minh công ty'),
                    ),
                  if (hasCompany)
                    OutlinedButton(
                      onPressed: busy
                          ? null
                          : () => _run(() async {
                              await repo.requestEmployerVerification();
                            }),
                      child: const Text('Gửi yêu cầu xác minh nhà tuyển dụng'),
                    ),
                  if (!hasCompany && widget.verificationOnly)
                    TextButton(
                      onPressed: () => context.go('/employer/company/setup'),
                      child: const Text('Tạo công ty'),
                    ),
                ],
              ),
            ),
          ),
  );
}
