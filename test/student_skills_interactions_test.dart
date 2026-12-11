import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:careermatch_ai/features/student_profile/student_draft.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('add, reject duplicate, search and delete skills', (
    tester,
  ) async {
    appRouter.go('/student-skills');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pumpAndSettle();
    final container = ProviderScope.containerOf(
      tester.element(find.byType(CareerMatchApp)),
    );

    Future<void> addSkill(String name) async {
      await tester.tap(find.byTooltip('Thêm kỹ năng'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField).last, name);
      await tester.tap(find.widgetWithText(FilledButton, 'Thêm'));
      await tester.pumpAndSettle();
    }

    await addSkill('Kubernetes');
    expect(
      container.read(careerDraftProvider).hardSkills['Kubernetes'],
      'Cơ bản',
    );
    await addSkill('kubernetes');
    expect(
      container
          .read(careerDraftProvider)
          .hardSkills
          .keys
          .where((key) => key.toLowerCase() == 'kubernetes'),
      hasLength(1),
    );
    await tester.enterText(find.byType(TextField).first, 'không-tồn-tại');
    await tester.pump();
    expect(find.text('Không tìm thấy kỹ năng phù hợp.'), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, 'Kubernetes');
    await tester.pump();
    await tester.tap(find.byTooltip('Xóa kỹ năng Kubernetes'));
    await tester.pump();
    expect(
      container.read(careerDraftProvider).hardSkills,
      isNot(contains('Kubernetes')),
    );
  });
}
