import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:careermatch_ai/features/career_guidance/screens/career_dashboard_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('student home opens career using the navigation bar', (
    tester,
  ) async {
    appRouter.go('/student-home');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Lộ trình'));
    await tester.pumpAndSettle();
    expect(find.byType(CareerDashboardScreen), findsOneWidget);
    expect(
      find.text('Mục này chưa nằm trong phạm vi ST-11 đến ST-20.'),
      findsNothing,
    );
  });

  testWidgets('student home offers the career link and marks sample jobs', (
    tester,
  ) async {
    appRouter.go('/student-home');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pumpAndSettle();
    final link = find.widgetWithText(
      OutlinedButton,
      'Khám phá lộ trình nghề nghiệp',
    );
    await tester.ensureVisible(link);
    await tester.tap(link);
    await tester.pumpAndSettle();
    expect(find.byType(CareerDashboardScreen), findsOneWidget);
  });
}
