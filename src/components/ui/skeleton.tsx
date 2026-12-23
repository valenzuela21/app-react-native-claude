import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View, type DimensionValue } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Card } from './card';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
}

/**
 * Pulsing placeholder shown while content loads.
 *
 * The animation starts in an effect, so the server-rendered markup is a static
 * block and hydration has nothing to mismatch. The native driver is disabled on
 * web, where react-native-web drives opacity through CSS instead.
 */
export function Skeleton({ width = '100%', height = 14, radius = Radius.sm }: SkeletonProps) {
  const theme = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 650,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: theme.surfaceMuted,
        opacity,
      }}
    />
  );
}

/** Card-shaped placeholder matching the silhouette of a vehicle card. */
export function SkeletonCard() {
  return (
    <Card>
      <View style={styles.row}>
        <Skeleton width={110} height={22} radius={Radius.sm} />
        <Skeleton width={84} height={22} radius={Radius.pill} />
      </View>
      <Skeleton width="60%" height={14} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
});
