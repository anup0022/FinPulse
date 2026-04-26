import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Spacing, Shadow } from '../theme/colors';

const Card = ({ children, style, accentColor, onPress }) => {
  const content = (
    <View style={[styles.container, style]}>
      {accentColor && (
        <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
      )}
      <View style={styles.inner}>{children}</View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadow.card,
  },
  accentBar: {
    height: 3,
    width: '100%',
  },
  inner: {
    padding: Spacing.lg,
  },
});

export default Card;
