import 'package:careermatch_ai/app/app_router.dart';
import 'package:careermatch_ai/app/career_match_app.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('CV progress identifies the demo and opens the result', (
    tester,
  ) async {
    appRouter.go('/cv-progress');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pump();
    expect(find.text('Tiến trình minh họa (Demo)'), findsOneWidget);
    expect(find.text('Không tải lên hoặc phân tích tệp'), findsOneWidget);
    await tester.pump(const Duration(seconds: 4));
    await tester.pumpAndSettle();
    expect(find.text('Kết quả phân tích CV'), findsOneWidget);
  });

  testWidgets('cancel stops the demo and returns to CV upload', (tester) async {
    appRouter.go('/cv-progress');
    await tester.pumpWidget(
      ProviderScope(child: CareerMatchApp(router: appRouter)),
    );
    await tester.pump();
    final cancel = find.widgetWithText(OutlinedButton, 'Hủy mô phỏng');
    await tester.ensureVisible(cancel);
    await tester.tap(cancel);
    await tester.pumpAndSettle();
    expect(find.text('Tải lên CV / Resume'), findsOneWidget);
    await tester.pump(const Duration(seconds: 4));
    expect(find.text('Kết quả phân tích CV'), findsNothing);
  });
}
