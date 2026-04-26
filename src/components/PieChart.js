import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme/colors';

const PieChart = ({ data = [], size = 'full' }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) return null;

  const barHeight = size === 'full' ? 12 : 8;

  return (
    <View style={styles.container}>
      {/* Stacked horizontal bar */}
      <View style={[styles.bar, { height: barHeight, borderRadius: barHeight / 2 }]}>
        {data.map((segment, i) => {
          const pct = (segment.value / total) * 100;
          if (pct <= 0) return null;
          return (
            <View
              key={i}
              style={{
                width: `${pct}%`,
                backgroundColor: segment.color,
                height: barHeight,
                borderTopLeftRadius: i === 0 ? barHeight / 2 : 0,
                borderBottomLeftRadius: i === 0 ? barHeight / 2 : 0,
                borderTopRightRadius: i === data.length - 1 ? barHeight / 2 : 0,
                borderBottomRightRadius: i === data.length - 1 ? barHeight / 2 : 0,
              }}
            />
          );
        })}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {data.map((segment, i) => {
          const pct = ((segment.value / total) * 100).toFixed(1);
          return (
            <View key={i} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: segment.color }]} />
              <Text style={styles.legendLabel} numberOfLines={1}>
                {segment.label}
              </Text>
              <Text style={styles.legendValue}>{pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  bar: {
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: Colors.bgElevated,
  },
  legend: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.md,
    marginBottom: Spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  legendLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginRight: Spacing.xs,
  },
  legendValue: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});

export default PieChart;
