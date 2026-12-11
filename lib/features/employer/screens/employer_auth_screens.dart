import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/network/api_error.dart';
import '../../../core/widgets/app_buttons.dart';
import '../../auth/data/auth_repository.dart';
import '../../auth/data/auth_session.dart';
import '../state/employer_demo_state.dart';
import 'employer_widgets.dart';

class EmployerSignupScreen extends ConsumerStatefulWidget {
  const EmployerSignupScreen({super.key});
  @override
  ConsumerState<EmployerSignupScreen> createState() =>
      _EmployerSignupScreenState();
}

class _EmployerSignupScreenState extends ConsumerState<EmployerSignupScreen> {
  final _form = GlobalKey<FormState>();
  String _password = '';
  String _email = '';
  bool _accepted = false;
  bool _busy = false;

  Future<void> _register() async {
    if (_busy || !_form.currentState!.validate()) return;
    if (!_accepted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng đồng ý với điều khoản.')),
      );
      return;
    }
    setState(() => _busy = true);
    try {
      await ref
          .read(authRepositoryProvider)
          .register(_email, _password, AccountRole.employer);
      _password = '';
      if (mounted) context.go('/email-verification', extra: _email.trim());
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiError.fromException(error).message)),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => EmployerPage(
    title: 'Đăng ký nhà tuyển dụng',
    child: Form(
      key: _form,
      child: EmployerFormBody(
        children: [
          const SizedBox(height: 12),
          const Text(
            'CAREERMATCH RECRUITER',
            style: TextStyle(
              color: AppColors.blue,
              fontWeight: FontWeight.w700,
              letterSpacing: 1,
            ),
          ),
          employerSectionTitle('Tạo tài khoản doanh nghiệp'),
          const Text(
            'Đăng ký tài khoản nhà tuyển dụng để quản lý cơ hội nghề nghiệp.',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 16),
          const _AuthField(
            label: 'Người đại diện',
            requiredField: true,
            companyKey: 'representative',
          ),
          _AuthField(
            label: 'Email công việc',
            requiredField: true,
            email: true,
            companyKey: 'email',
            onChanged: (value) => _email = value,
          ),
          const _AuthField(
            label: 'Tên miền công ty',
            requiredField: true,
            hint: 'congty.vn',
            companyKey: 'domain',
          ),
          const _AuthField(
            label: 'Số điện thoại',
            requiredField: true,
            phone: true,
            companyKey: 'phone',
          ),
          const _AuthField(
            label: 'Tên pháp lý doanh nghiệp',
            requiredField: true,
            companyKey: 'name',
          ),
          const _AuthField(
            label: 'Mã số thuế',
            requiredField: true,
            companyKey: 'tax',
          ),
          _AuthField(
            label: 'Mật khẩu',
            requiredField: true,
            obscure: true,
            onChanged: (v) => _password = v,
            validator: (value) {
              final v = value ?? '';
              return v.length < 12 ||
                      v.length > 128 ||
                      !RegExp(r'[A-Z]').hasMatch(v) ||
                      !RegExp(r'[a-z]').hasMatch(v) ||
                      !RegExp(r'\d').hasMatch(v) ||
                      !RegExp(r'[^A-Za-z0-9]').hasMatch(v)
                  ? 'Cần 12–128 ký tự, chữ hoa, chữ thường, số và ký tự đặc biệt'
                  : null;
            },
          ),
          _AuthField(
            label: 'Xác nhận mật khẩu',
            requiredField: true,
            obscure: true,
            validator: (v) => (v?.isEmpty ?? true)
                ? 'Vui lòng xác nhận mật khẩu'
                : v == _password
                ? null
                : 'Mật khẩu chưa khớp',
          ),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            value: _accepted,
            onChanged: (value) => setState(() => _accepted = value ?? false),
            title: const Text(
              'Tôi đồng ý với Điều khoản và Chính sách bảo mật',
              style: TextStyle(fontSize: 12),
            ),
            controlAffinity: ListTileControlAffinity.leading,
          ),
          employerDemoNotice(
            'Thông tin doanh nghiệp được bổ sung sau khi xác minh email và đăng nhập.',
          ),
          const SizedBox(height: 16),
          AppPrimaryButton(
            label: _busy ? 'Đang tạo tài khoản...' : 'Tạo tài khoản',
            onPressed: _busy ? null : _register,
          ),
          Center(
            child: TextButton(
              onPressed: () => context.go('/employer/login'),
              child: const Text('Đã có tài khoản? Đăng nhập'),
            ),
          ),
        ],
      ),
    ),
  );
}

class EmployerLoginScreen extends ConsumerStatefulWidget {
  const EmployerLoginScreen({super.key});
  @override
  ConsumerState<EmployerLoginScreen> createState() =>
      _EmployerLoginScreenState();
}

class _EmployerLoginScreenState extends ConsumerState<EmployerLoginScreen> {
  final _form = GlobalKey<FormState>();
  String _email = '', _password = '';
  bool _busy = false;

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      final account = await ref
          .read(authSessionProvider)
          .login(_email, _password);
      _password = '';
      if (!mounted) return;
      context.go(accountHome(account.role));
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiError.fromException(error).message)),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => EmployerPage(
    title: 'Đăng nhập nhà tuyển dụng',
    child: Form(
      key: _form,
      child: EmployerFormBody(
        children: [
          const SizedBox(height: 28),
          const Icon(
            Icons.business_center_rounded,
            color: AppColors.navy,
            size: 56,
          ),
          employerSectionTitle('Chào mừng trở lại'),
          const Text(
            'Cổng thông tin nhà tuyển dụng CareerMatch',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 24),
          _AuthField(
            label: 'Email công việc',
            requiredField: true,
            email: true,
            onChanged: (value) => _email = value,
          ),
          _AuthField(
            label: 'Mật khẩu',
            requiredField: true,
            obscure: true,
            onChanged: (value) => _password = value,
            validator: (value) =>
                (value?.isEmpty ?? true) ? 'Vui lòng nhập Mật khẩu' : null,
          ),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(
              onPressed: () => context.go('/forgot-password'),
              child: const Text('Quên mật khẩu?'),
            ),
          ),
          const SizedBox(height: 16),
          AppPrimaryButton(
            label: _busy ? 'Đang đăng nhập...' : 'Đăng nhập',
            onPressed: _busy ? null : _submit,
          ),
          const SizedBox(height: 16),
          const Row(
            children: [
              Expanded(child: Divider()),
              Padding(
                padding: EdgeInsets.symmetric(horizontal: 12),
                child: Text('hoặc'),
              ),
              Expanded(child: Divider()),
            ],
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('SSO chưa được kết nối trong bản demo.'),
              ),
            ),
            icon: const Icon(Icons.g_mobiledata),
            label: const Text('Google Workspace'),
          ),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('SSO chưa được kết nối trong bản demo.'),
              ),
            ),
            icon: const Icon(Icons.window),
            label: const Text('Microsoft Azure'),
          ),
          Center(
            child: TextButton(
              onPressed: () => context.go('/employer/signup'),
              child: const Text('Tạo tài khoản nhà tuyển dụng'),
            ),
          ),
        ],
      ),
    ),
  );
}

class _AuthField extends ConsumerWidget {
  const _AuthField({
    required this.label,
    this.requiredField = false,
    this.email = false,
    this.phone = false,
    this.obscure = false,
    this.hint,
    this.validator,
    this.onChanged,
    this.companyKey,
  });
  final String label;
  final bool requiredField, email, phone, obscure;
  final String? hint;
  final String? Function(String?)? validator;
  final ValueChanged<String>? onChanged;
  final String? companyKey;
  @override
  Widget build(BuildContext context, WidgetRef ref) => Padding(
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
          obscureText: obscure,
          keyboardType: email
              ? TextInputType.emailAddress
              : phone
              ? TextInputType.phone
              : null,
          decoration: InputDecoration(hintText: hint ?? label),
          onChanged: (value) {
            onChanged?.call(value);
            if (companyKey != null) {
              ref
                  .read(employerDemoProvider.notifier)
                  .setCompanyField(companyKey!, value);
            }
          },
          validator:
              validator ??
              (value) {
                final text = value?.trim() ?? '';
                if (requiredField && text.isEmpty) {
                  return 'Vui lòng nhập $label';
                }
                if (email &&
                    !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(text)) {
                  return 'Email chưa hợp lệ';
                }
                if (phone && text.replaceAll(RegExp(r'\D'), '').length < 9) {
                  return 'Số điện thoại chưa hợp lệ';
                }
                if (obscure && text.length < 8) {
                  return 'Mật khẩu cần ít nhất 8 ký tự';
                }
                return null;
              },
        ),
      ],
    ),
  );
}
