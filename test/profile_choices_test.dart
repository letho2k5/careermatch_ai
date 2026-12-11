import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:careermatch_ai/features/student_profile/student_draft.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('work preferences update the shared draft', (tester) async {
    appRouter.go('/student-profile-setup-2');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pumpAndSettle();
    final container = ProviderScope.containerOf(
      tester.element(find.byType(CareerMatchApp)),
    );
    final remote = find.text('Hoàn toàn từ xa (Remote)');
    await tester.ensureVisible(remote);
    await tester.tap(remote);
    await tester.pump();
    expect(container.read(careerDraftProvider).workModes, contains('Remote'));
    await tester.tap(remote);
    await tester.pump();
    expect(
      container.read(careerDraftProvider).workModes,
      isNot(contains('Remote')),
    );
    final availability = find.text('Sau 1 tháng (Sau kỳ thi tốt nghiệp)');
    await tester.ensureVisible(availability);
    await tester.tap(availability);
    await tester.pump();
    expect(
      container.read(careerDraftProvider).startAvailability,
      'Sau 1 tháng (Sau kỳ thi tốt nghiệp)',
    );
  });
}
