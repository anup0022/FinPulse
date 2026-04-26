import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, FontSize, Spacing } from '../theme/colors';

const StatBox = ({ label, value, change, prefix = '', compact = false }) => {
  const changeColor = change > 0 ? Colors.profit : change < 0 ? Colors.loss : Colors.textMuted;
  const changeArrow = change > 0 ? '▲' : change < 0 ? '▼' : '';
  const changeText = change != null ? `${changeArrow} ${Math.abs(change).toFixed(2)}%` : null;

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Text style={styles.label} numberOfLines={1}>{label}</Text>
      <Text style={[styles.value, compact && styles.valueCompact]} numberOfLines={1}>
        {prefix}{value}
      </Text>
      {changeText && (
        <Text style={[styles.change, { color: changeColor }]}>{changeText}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.sm,
  },
  compact: {
    paddingVertical: Spacing.xs,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
    fontWeight: '500',
  },
  value: {
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  valueCompact: {
    fontSize: FontSize.lg,
  },
  change: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginTop: Spacing.xs,
    fontVariant: ['tabular-nums'],
  },
});

export default StatBox;
