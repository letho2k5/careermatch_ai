import 'package:careermatch_ai/features/onboarding/screens/onboarding_screens.dart';
import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('role selection fits a 320 pixel viewport', (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const MaterialApp(home: ChooseRoleScreen()));
    await tester.pumpAndSettle();
  });

  testWidgets('email verification fits a 320 pixel viewport', (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    appRouter.go('/email-verification');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pumpAndSettle();
  });

  testWidgets('reset password fits a 320 pixel viewport', (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    appRouter.go('/reset-password');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pumpAndSettle();
  });
}
