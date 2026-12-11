import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_buttons.dart';
import '../../student_home/student_app_shell.dart';
import '../../auth/data/auth_session.dart';
import '../student_draft.dart';
import '../student_profile_repository.dart';
import 'career_interests_card.dart';

class ProfileSetupOneScreen extends ConsumerStatefulWidget {
  const ProfileSetupOneScreen({super.key});
  @override
  ConsumerState<ProfileSetupOneScreen> createState() =>
      _ProfileSetupOneScreenState();
}

class _ProfileSetupOneScreenState extends ConsumerState<ProfileSetupOneScreen> {
  final _form = GlobalKey<FormState>();
  late final TextEditingController _name, _phone, _university, _major;
  AuthSession? _session;
  bool _loading = false;
  bool _saving = false;
  bool _loadFailed = false;
  int? _completion;
  @override
  void initState() {
    super.initState();
    final d = ref.read(careerDraftProvider);
    _name = TextEditingController(text: d.fullName);
    _phone = TextEditingController(text: d.phone);
    _university = TextEditingController(text: d.university);
    _major = TextEditingController(text: d.major);
    if (ProviderScope.containerOf(
      context,
      listen: false,
    ).exists(authSessionProvider)) {
      _session = ref.read(authSessionProvider);
      if (_session?.phase == SessionPhase.signedIn) {
        _loading = true;
        _loadProfile();
      }
    }
  }

  Future<void> _loadProfile() async {
    final accountId = _session?.account?.id;
    if (mounted) {
      setState(() {
        _loading = true;
        _loadFailed = false;
      });
    }
    try {
      final profile = await ref
          .read(studentProfileRepositoryProvider)
          .getProfile();
      if (!mounted || accountId != _session?.account?.id) return;
      final user = profile['user'];
      if (user is! Map) throw const FormatException('Invalid profile');
      _name.text = [
        user['lastName'],
        user['firstName'],
      ].whereType<String>().where((value) => value.trim().isNotEmpty).join(' ');
      _phone.text = profile['phone'] as String? ?? '';
      _university.text = profile['university'] as String? ?? '';
      _major.text = profile['major'] as String? ?? '';
      final current = ref.read(careerDraftProvider);
      ref
          .read(careerDraftProvider.notifier)
          .update(
            current.copyWith(
              schoolYear: profile['graduationYear']?.toString() ?? '',
            ),
          );
      _save();
      try {
        final percentage = await ref
            .read(studentProfileRepositoryProvider)
            .completion();
        if (mounted && accountId == _session?.account?.id) {
          setState(() => _completion = percentage);
        }
      } catch (_) {
        if (mounted) setState(() => _completion = null);
      }
    } catch (_) {
      if (mounted && accountId == _session?.account?.id) {
        setState(() => _loadFailed = true);
      }
    } finally {
      if (mounted && accountId == _session?.account?.id) {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _continue() async {
    if (!_form.currentState!.validate()) return;
    if (_session?.phase != SessionPhase.signedIn) {
      _save();
      context.go('/student-profile-setup-2');
      return;
    }
    final accountId = _session?.account?.id;
    final parts = _name.text.trim().split(RegExp(r'\s+'));
    setState(() => _saving = true);
    try {
      await ref
          .read(studentProfileRepositoryProvider)
          .updateProfile(
            firstName: parts.last,
            lastName: parts.length > 1
                ? parts.sublist(0, parts.length - 1).join(' ')
                : '',
            phone: _phone.text.trim(),
            university: _university.text.trim(),
            major: _major.text.trim(),
            graduationYear: int.tryParse(
              ref.read(careerDraftProvider).schoolYear,
            ),
          );
      if (!mounted || accountId != _session?.account?.id) return;
      _save();
      context.go('/student-profile-setup-2');
    } catch (_) {
      if (mounted && accountId == _session?.account?.id) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể lưu hồ sơ. Vui lòng thử lại.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _university.dispose();
    _major.dispose();
    super.dispose();
  }

  void _save() {
    final current = ref.read(careerDraftProvider);
    ref
        .read(careerDraftProvider.notifier)
        .update(
          current.copyWith(
            fullName: _name.text.trim(),
            phone: _phone.text.trim(),
            university: _university.text.trim(),
            major: _major.text.trim(),
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(careerDraftProvider);
    return StudentPage(
      bottomAction: AppPrimaryButton(
        label: 'Tiếp tục bước 2: Kỹ năng & Mục tiêu',
        icon: Icons.arrow_forward,
        onPressed: _loading || _saving || _loadFailed ? null : _continue,
      ),
      child: Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_loading) const LinearProgressIndicator(),
            if (_completion != null) Text('Hoàn thiện hồ sơ: $_completion%'),
            if (_loadFailed)
              TextButton(
                onPressed: _loadProfile,
                child: const Text('Không thể tải hồ sơ. Thử lại'),
              ),
            StudentBackRow(
              title: 'Thiết lập hồ sơ',
              trailing: TextButton(
                onPressed: () => context.go('/student-home'),
                child: const Text('Bỏ qua'),
              ),
            ),
            const ProfileStepIndicator(step: 1, label: 'Cá nhân & Học vấn'),
            const SizedBox(height: 12),
            _infoBanner(),
            const SizedBox(height: 12),
            _avatarCard(context),
            const SizedBox(height: 12),
            SectionCard(
              title: 'Thông tin cá nhân',
              trailing: const DemoPill(label: 'Bước 1/3'),
              child: Column(
                children: [
                  TextFormField(
                    controller: _name,
                    textCapitalization: TextCapitalization.words,
                    decoration: profileInput(
                      'Họ và tên *',
                      hint: 'Nguyễn Văn An',
                    ),
                    validator: (v) => v == null || v.trim().length < 2
                        ? 'Nhập họ và tên'
                        : null,
                    onChanged: (_) => _save(),
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: _phone,
                    keyboardType: TextInputType.phone,
                    decoration: profileInput(
                      'Số điện thoại *',
                      hint: '0912 345 678',
                    ),
                    validator: (v) =>
                        v == null || v.replaceAll(RegExp(r'\D'), '').length < 9
                        ? 'Nhập số điện thoại hợp lệ'
                        : null,
                    onChanged: (_) => _save(),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            SectionCard(
              title: 'Học vấn & Chuyên môn',
              child: Column(
                children: [
                  TextFormField(
                    controller: _university,
                    decoration: profileInput(
                      'Trường Đại học *',
                      hint: 'Đại học Bách Khoa - ĐHQG TP.HCM',
                    ),
                    validator: (v) => v == null || v.trim().isEmpty
                        ? 'Nhập trường đại học'
                        : null,
                    onChanged: (_) => _save(),
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: _major,
                    decoration: profileInput(
                      'Chuyên ngành đào tạo *',
                      hint: 'Khoa học Máy tính / Công nghệ Thông tin',
                    ),
                    validator: (v) => v == null || v.trim().isEmpty
                        ? 'Nhập chuyên ngành'
                        : null,
                    onChanged: (_) => _save(),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: draft.schoolYear.isEmpty
                        ? null
                        : draft.schoolYear,
                    decoration: profileInput('Niên khóa dự kiến tốt nghiệp *'),
                    items:
                        <String>{
                              '2024',
                              '2025',
                              '2026',
                              '2027',
                              '2028',
                              if (draft.schoolYear.isNotEmpty) draft.schoolYear,
                            }
                            .map(
                              (y) => DropdownMenuItem(value: y, child: Text(y)),
                            )
                            .toList(),
                    onChanged: (v) => ref
                        .read(careerDraftProvider.notifier)
                        .update(
                          ref
                              .read(careerDraftProvider)
                              .copyWith(schoolYear: v ?? ''),
                        ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            SectionCard(
              title: 'Tình trạng tìm việc',
              trailing: const DemoPill(label: 'Ưu tiên AI'),
              child: Column(
                children: [
                  const Text(
                    'Chọn mục tiêu nghề nghiệp để nhà tuyển dụng tiếp cận đúng thời điểm.',
                    style: TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                  for (final choice in const [
                    (
                      'Thực tập',
                      'Đang tìm thực tập',
                      'Khuyến nghị Năm 3-4',
                      'Tìm kiếm kỳ thực tập tốt nghiệp (3 - 6 tháng) có trợ cấp công bằng',
                    ),
                    (
                      'Full-time',
                      'Đang tìm việc Full-time',
                      'Sắp tốt nghiệp',
                      'Sẵn sàng nhận việc chính thức, lộ trình đào tạo Junior rõ ràng',
                    ),
                    (
                      'Tham khảo',
                      'Chỉ tham khảo thị trường',
                      'Chế độ ẩn danh',
                      'Khảo sát dải lương, tiêu chuẩn kỹ năng cho các năm sau',
                    ),
                  ])
                    _statusOption(
                      draft.jobStatus == choice.$1,
                      choice.$2,
                      choice.$3,
                      choice.$4,
                      () {
                        final current = ref.read(careerDraftProvider);
                        ref
                            .read(careerDraftProvider.notifier)
                            .update(current.copyWith(jobStatus: choice.$1));
                      },
                    ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'Bảo mật chuẩn ISO theo tiêu chuẩn việc làm SDG 8',
              style: TextStyle(fontSize: 11, color: AppColors.success),
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }

  Widget _infoBanner() => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: AppColors.blueTint.withValues(alpha: .46),
      borderRadius: BorderRadius.circular(12),
    ),
    child: const Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(Icons.auto_awesome, color: AppColors.navy, size: 18),
        SizedBox(width: 8),
        Expanded(
          child: Text(
            'Hồ sơ thông minh với SDG 8\nDữ liệu cá nhân & trường học giúp AI đề xuất đúng học bổng, vị trí thực tập phù hợp và mức đãi ngộ minh bạch.',
            style: TextStyle(fontSize: 12, height: 1.35, color: AppColors.navy),
          ),
        ),
      ],
    ),
  );
  Widget _avatarCard(BuildContext context) => Center(
    child: Column(
      children: [
        Stack(
          children: [
            ClipOval(
              child: Image.asset(
                'assets/images/student_avatar.png',
                width: 86,
                height: 86,
                fit: BoxFit.cover,
              ),
            ),
            Positioned(
              right: 0,
              bottom: 0,
              child: CircleAvatar(
                radius: 15,
                backgroundColor: AppColors.blue,
                child: IconButton(
                  padding: EdgeInsets.zero,
                  onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Chọn ảnh đại diện sẽ được bổ sung sau.'),
                    ),
                  ),
                  icon: const Icon(
                    Icons.camera_alt,
                    size: 16,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        const Text(
          'Chạm biểu tượng để đổi ảnh chụp',
          style: TextStyle(fontSize: 11, color: AppColors.textMuted),
        ),
      ],
    ),
  );
  Widget _statusOption(
    bool selected,
    String title,
    String tag,
    String subtitle,
    VoidCallback onTap,
  ) => Padding(
    padding: const EdgeInsets.only(top: 8),
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFFEAF1FF) : AppColors.surfaceMuted,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: selected ? AppColors.blue : Colors.transparent,
          ),
        ),
        child: Row(
          children: [
            Icon(
              selected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: selected ? AppColors.blue : AppColors.textMuted,
              size: 18,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 12,
                          ),
                        ),
                      ),
                      Text(
                        tag,
                        style: const TextStyle(
                          fontSize: 10,
                          color: AppColors.success,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 10,
                      color: AppColors.textSecondary,
                      height: 1.25,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class ProfileSetupTwoScreen extends ConsumerStatefulWidget {
  const ProfileSetupTwoScreen({super.key});
  @override
  ConsumerState<ProfileSetupTwoScreen> createState() =>
      _ProfileSetupTwoScreenState();
}

class _ProfileSetupTwoScreenState extends ConsumerState<ProfileSetupTwoScreen> {
  final _newRole = TextEditingController();
  static const _suggestedDistricts = ['Tân Bình', 'Bình Thạnh', 'Q.7'];
  @override
  void dispose() {
    _newRole.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final d = ref.watch(careerDraftProvider);
    final ctrl = ref.read(careerDraftProvider.notifier);
    return StudentPage(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          StudentBackRow(
            title: 'Thiết lập hồ sơ',
            trailing: TextButton(
              onPressed: () => context.go('/education'),
              child: const Text('Bỏ qua'),
            ),
          ),
          const ProfileStepIndicator(step: 2, label: 'Định hướng'),
          const SizedBox(height: 14),
          if (ProviderScope.containerOf(
                context,
                listen: false,
              ).exists(authSessionProvider) &&
              ref.read(authSessionProvider).phase == SessionPhase.signedIn) ...[
            const CareerInterestsCard(),
            const SizedBox(height: 12),
          ],
          SectionCard(
            title: 'Định hướng & Mục tiêu nghề nghiệp',
            trailing: const DemoPill(label: 'AI Match'),
            child: const Text(
              'Hệ sinh thái AI sẽ đối sánh các cơ hội việc làm theo đúng kỳ vọng và năng lực của bạn. Khuyến nghị theo tiêu chuẩn việc làm SDG 8.',
              style: TextStyle(fontSize: 12, height: 1.4),
            ),
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: '1. Vị trí mong muốn *',
            trailing: Text(
              'Tối đa 3 vị trí',
              style: TextStyle(fontSize: 11, color: AppColors.textMuted),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    for (final role in d.targetRoles)
                      InputChip(
                        label: Text(role),
                        onDeleted: () => ctrl.update(
                          d.copyWith(
                            targetRoles: [...d.targetRoles]..remove(role),
                          ),
                        ),
                      ),
                  ],
                ),
                TextButton.icon(
                  onPressed: () => _addRole(context, d, ctrl),
                  icon: const Icon(Icons.add_circle_outline),
                  label: const Text('Thêm vị trí'),
                ),
                const Text(
                  'Backend & Data đang là các nhóm nghề có nhu cầu tuyển dụng cao. (Gợi ý minh họa)',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: '2. Hình thức làm việc',
            trailing: const Text(
              'Chọn nhiều hình thức',
              style: TextStyle(fontSize: 10, color: AppColors.textMuted),
            ),
            child: Column(
              children: [
                for (final option in const [
                  (
                    'On-site',
                    'Tại văn phòng (On-site)',
                    'Học hỏi trực tiếp cùng mentor tại công ty',
                    Icons.apartment_outlined,
                  ),
                  (
                    'Hybrid',
                    'Linh hoạt (Hybrid)',
                    'Kết hợp làm việc từ xa & tại trụ sở',
                    Icons.sync_alt,
                  ),
                  (
                    'Remote',
                    'Hoàn toàn từ xa (Remote)',
                    'Làm việc trực tuyến mọi lúc mọi nơi',
                    Icons.home_work_outlined,
                  ),
                ]) ...[
                  _WorkModeChoice(
                    title: option.$2,
                    subtitle: option.$3,
                    icon: option.$4,
                    selected: d.workModes.contains(option.$1),
                    onTap: () {
                      final modes = [...d.workModes];
                      if (modes.contains(option.$1)) {
                        modes.remove(option.$1);
                      } else {
                        modes.add(option.$1);
                      }
                      ctrl.update(d.copyWith(workModes: modes));
                    },
                  ),
                  if (option.$1 != 'Remote') const SizedBox(height: 7),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: '3. Địa điểm ưu tiên',
            trailing: const DemoPill(label: 'Khu vực TP.HCM'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: d.city,
                  isExpanded: true,
                  decoration: profileInput('Thành phố'),
                  items:
                      const ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ']
                          .map(
                            (x) => DropdownMenuItem(value: x, child: Text(x)),
                          )
                          .toList(),
                  onChanged: (v) => ctrl.update(d.copyWith(city: v ?? d.city)),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Gợi ý gần bạn:',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
                Wrap(
                  spacing: 4,
                  children: _suggestedDistricts
                      .map(
                        (x) => ActionChip(
                          label: Text('+ $x'),
                          onPressed: () =>
                              ctrl.update(d.copyWith(city: '${d.city} • $x')),
                        ),
                      )
                      .toList(),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: '4. Mức trợ cấp / lương mong đợi',
            trailing: const DemoPill(label: 'SDG 8 • công bằng'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Định kỳ thực nhận hàng tháng',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
                Center(
                  child: Text(
                    '${d.salary.toStringAsFixed(1)} - ${(d.salary + 4).toStringAsFixed(1)} triệu VNĐ / tháng',
                    style: const TextStyle(
                      color: AppColors.navy,
                      fontWeight: FontWeight.w700,
                      fontSize: 16,
                    ),
                  ),
                ),
                Slider(
                  value: d.salary,
                  min: 0,
                  max: 16,
                  divisions: 16,
                  label: '${d.salary.round()} triệu',
                  onChanged: (v) => ctrl.update(d.copyWith(salary: v)),
                ),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('0 triệu', style: TextStyle(fontSize: 10)),
                    Text('10 triệu', style: TextStyle(fontSize: 10)),
                    Text('20+ triệu', style: TextStyle(fontSize: 10)),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: '5. Thời gian có thể bắt đầu làm việc',
            child: Column(
              children: [
                for (final option in const [
                  (
                    'Sẵn sàng ngay trong 2 tuần tới',
                    'Ưu tiên kết nối các đợt tuyển phỏng vấn nhanh',
                  ),
                  (
                    'Sau 1 tháng (Sau kỳ thi tốt nghiệp)',
                    'Thích hợp xếp lịch thử việc linh động',
                  ),
                  (
                    'Linh hoạt theo thỏa thuận tuyển dụng',
                    'Trao đổi trực tiếp trong phỏng vấn',
                  ),
                ]) ...[
                  _AvailabilityChoice(
                    title: option.$1,
                    subtitle: option.$2,
                    selected: d.startAvailability == option.$1,
                    onTap: () =>
                        ctrl.update(d.copyWith(startAvailability: option.$1)),
                  ),
                  if (option.$1 != 'Linh hoạt theo thỏa thuận tuyển dụng')
                    const SizedBox(height: 7),
                ],
              ],
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: AppSecondaryButton(
                  label: 'Quay lại',
                  onPressed: () => context.go('/student-profile-setup-1'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AppPrimaryButton(
                  label: 'Tiếp tục (Bước 3)',
                  onPressed: () {
                    if (d.targetRoles.isEmpty || d.workModes.isEmpty) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Chọn ít nhất một vị trí và hình thức làm việc.',
                          ),
                        ),
                      );
                      return;
                    }
                    context.go('/education');
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _addRole(
    BuildContext context,
    CareerDraft d,
    CareerDraftController ctrl,
  ) async {
    if (d.targetRoles.length >= 3) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Bạn có thể chọn tối đa 3 vị trí.')),
      );
      return;
    }
    final value = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Thêm vị trí mong muốn'),
        content: TextField(
          controller: _newRole,
          decoration: const InputDecoration(hintText: 'Ví dụ: UX Designer'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, _newRole.text.trim()),
            child: const Text('Thêm'),
          ),
        ],
      ),
    );
    _newRole.clear();
    if (value != null && value.isNotEmpty) {
      ctrl.update(
        ref
            .read(careerDraftProvider)
            .copyWith(
              targetRoles: [
                ...ref.read(careerDraftProvider).targetRoles,
                value,
              ],
            ),
      );
    }
  }
}

class _WorkModeChoice extends StatelessWidget {
  const _WorkModeChoice({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    checked: selected,
    child: Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(9),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(9),
        child: Container(
          padding: const EdgeInsets.all(9),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(9),
            border: Border.all(
              color: selected ? AppColors.blue : AppColors.outline,
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: AppColors.blueTint,
                  borderRadius: BorderRadius.circular(7),
                ),
                child: Icon(icon, size: 17, color: AppColors.blue),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: AppColors.navy,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 9,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(
                selected ? Icons.check_circle : Icons.circle_outlined,
                size: 18,
                color: selected ? AppColors.blue : AppColors.textMuted,
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _AvailabilityChoice extends StatelessWidget {
  const _AvailabilityChoice({
    required this.title,
    required this.subtitle,
    required this.selected,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    checked: selected,
    inMutuallyExclusiveGroup: true,
    child: Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(9),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(9),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(9),
            border: Border.all(
              color: selected ? AppColors.blue : AppColors.outline,
            ),
          ),
          child: Row(
            children: [
              Icon(
                selected ? Icons.radio_button_checked : Icons.radio_button_off,
                size: 17,
                color: selected ? AppColors.blue : AppColors.textMuted,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: AppColors.navy,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 9,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
