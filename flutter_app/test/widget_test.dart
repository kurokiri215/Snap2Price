import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:flutter_app/main.dart';

void main() {
  testWidgets('renders Snap2Price home screen', (WidgetTester tester) async {
    await tester.pumpWidget(const Snap2PriceApp());

    expect(find.text('Snap2Price'), findsOneWidget);
    expect(find.text('图片识别'), findsOneWidget);
    expect(find.text('自然语言筛选'), findsOneWidget);
    expect(find.byIcon(Icons.document_scanner_outlined), findsWidgets);
  });
}
