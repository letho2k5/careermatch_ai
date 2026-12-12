import 'dart:io';

import 'package:careermatch_ai/app/app_router.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  test('integration matrix covers every named screen route once', () async {
    final document = await File('docs/integration/integration-matrix.md')
        .readAsString();
    final rows = RegExp(
      r'^\| (?:ST|JB|CG|EM|AD)-\d\d \| `([^`]+)` \|',
      multiLine: true,
    ).allMatches(document).map((match) => match.group(1)!).toList();
    final routes = appRouter.configuration.routes
        .whereType<GoRoute>()
        .where((route) => route.path != '/')
        .map((route) => route.path)
        .toSet();
    expect(rows, hasLength(100));
    expect(rows.toSet(), hasLength(100));
    expect(rows.toSet(), routes);
  });
}
