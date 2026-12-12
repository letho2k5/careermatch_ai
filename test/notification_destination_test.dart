import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/notifications/admin_api_notifications_screen.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('notification destinations are restricted to role and known IDs', () {
    expect(
      notificationDestination(AccountRole.student, {'applicationId': 'a'}),
      '/applications/a',
    );
    expect(
      notificationDestination(AccountRole.employer, {'applicationId': 'a'}),
      '/employer/candidates/a',
    );
    expect(
      notificationDestination(AccountRole.admin, {'reportId': 'r'}),
      '/admin/reports/r',
    );
    expect(
      notificationDestination(AccountRole.student, {'reportId': 'r'}),
      isNull,
    );
    expect(
      notificationDestination(AccountRole.admin, {
        'url': 'https://example.invalid',
      }),
      isNull,
    );
    expect(notificationDestination(null, {'jobId': 'j'}), isNull);
  });
}
