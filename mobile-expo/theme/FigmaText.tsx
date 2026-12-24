import React from 'react';
import { Text as NativeText, TextProps } from 'react-native';

/** Roboto Flex is loaded by App before screens are rendered. */
export default function FigmaText({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[{ fontFamily: 'RobotoFlex' }, style]} />;
}
