import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/services/theme';

type StyleMap = Record<string, any>;

export function useThemedStyles(styles: StyleMap): StyleMap {
  const { colors } = useTheme();

  return useMemo(() => {
    const themed: StyleMap = {};

    for (const [styleName, styleValue] of Object.entries(styles)) {
      const style = StyleSheet.flatten(styleValue) ?? {};
      const next = { ...style };

      if (next.backgroundColor) {
        const color = String(next.backgroundColor).toUpperCase();

        if (['#F4F6F2', '#FFFFFF'].includes(color)) {
          next.backgroundColor =
            color === '#FFFFFF' ? colors.surface : colors.background;
        } else if (
          ['#E8F2EB', '#EFF3EF', '#E8EDE8', '#E5EBE5'].includes(color)
        ) {
          next.backgroundColor = colors.surfaceAlt;
        } else if (color === '#256342') {
          next.backgroundColor = colors.header;
        } else if (['#FFF2D8', '#FFF2D6', '#E5F3E9'].includes(color)) {
          next.backgroundColor = colors.surfaceAlt;
        }
      }

      if (next.color) {
        const color = String(next.color).toUpperCase();

        if (['#17251E', '#142D2A', '#26352D', '#394A40'].includes(color)) {
          next.color = colors.text;
        } else if (
          ['#65736A', '#536158', '#42534A', '#526B59', '#87938A'].includes(
            color,
          )
        ) {
          next.color = colors.muted;
        } else if (
          ['#256342', '#22623E', '#145347'].includes(color)
        ) {
          next.color = colors.primary;
        } else if (['#8A2519', '#9E332C', '#8F302A'].includes(color)) {
          next.color = colors.error;
        }
        // Le blanc des textes de boutons reste blanc.
      }

      for (const property of [
        'borderColor',
        'borderTopColor',
        'borderBottomColor',
        'borderLeftColor',
        'borderRightColor',
      ]) {
        const color = next[property];

        if (
          typeof color === 'string' &&
          ['#DCE4DD', '#CBD6CD', '#CFD8D0', '#B8D7C2'].includes(
            color.toUpperCase(),
          )
        ) {
          next[property] = colors.border;
        }
      }

      themed[styleName] = next;
    }

    return themed;
  }, [colors, styles]);
}