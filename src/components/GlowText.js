import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { Colors, FontSize, Shadow } from '../theme/colors';

const sizeMap = {
  sm: FontSize.sm,
  md: FontSize.md,
  lg: FontSize.xl,
  xl: FontSize.xxl,
  hero: FontSize.hero,
};

const GlowText = ({ children, style, glow = false, glowColor, size = 'md' }) => {
  const fontSize = sizeMap[size] || sizeMap.md;
  const isNumeric = /^[\d,.\-+%₹$€£ ]+$/.test(String(children));
  const color = glowColor || Colors.primary;

  return (
    <Text
      style={[
        styles.base,
        { fontSize },
        isNumeric && styles.mono,
        glow && Shadow.glow(color),
        glow && { color },
        style,
      ]}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  mono: {
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
});

export default GlowText;
