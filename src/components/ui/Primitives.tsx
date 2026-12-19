import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  FadeInDown,
} from 'react-native-reanimated';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { useAppTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';

export function AnimatedSection({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
}) {
  return (
    <Animated.View entering={FadeInDown.duration(320).delay(delay)} style={style}>
      {children}
    </Animated.View>
  );
}

export function Card({
  children,
  style,
  highlighted = false,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  highlighted?: boolean;
}) {
  const { colors, studentUI } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        studentUI && { borderRadius: 20, gap: 12, shadowColor: '#14284D', shadowOffset: { width: 0, height: 3 }, shadowRadius: 9, shadowOpacity: 0.05, elevation: 1 },
        {
          backgroundColor: highlighted ? colors.primarySoft : colors.card,
          borderColor: highlighted ? colors.primaryBorder : colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export type BadgeTone = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'ai' | 'neutral';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors } = useAppTheme();
  const palette: Record<BadgeTone, { bg: string; fg: string }> = {
    primary: { bg: colors.primarySoft, fg: colors.primaryDark },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    error: { bg: colors.errorSoft, fg: colors.error },
    info: { bg: colors.infoSoft, fg: colors.info },
    ai: { bg: colors.accentAiSoft, fg: colors.accentAi },
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
  };
  const { bg, fg } = palette[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeLabel, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  multilineLabel = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  multilineLabel?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  const { colors, studentUI } = useAppTheme();
  const isDisabled = disabled || loading;

  const variantStyles: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.primary, fg: '#FFFFFF' },
    secondary: { bg: colors.primarySoft, fg: colors.primaryDark, border: colors.primaryBorder },
    outline: { bg: colors.card, fg: colors.text, border: colors.border },
    danger: { bg: colors.error, fg: '#FFFFFF' },
    ghost: { bg: 'transparent', fg: colors.primary },
  };
  const vs = variantStyles[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        studentUI && { paddingVertical: 11, borderRadius: 14 },
        {
          backgroundColor: vs.bg,
          borderColor: vs.border || 'transparent',
          borderWidth: vs.border ? 1 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={vs.fg} />
      ) : (
        <View style={styles.btnContent}>
          {icon}
          <Text style={[styles.btnLabel, { color: vs.fg }]} numberOfLines={multilineLabel || studentUI ? undefined : 1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function InputField({
  label,
  error,
  rightElement,
  inputRef,
  style,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  rightElement?: React.ReactNode;
  inputRef?: React.ComponentPropsWithRef<typeof TextInput>['ref'];
}) {
  const { colors, studentUI } = useAppTheme();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={styles.fieldGroup}>
      {label ? <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          studentUI && { minHeight: 50, borderRadius: 14 },
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : studentUI && focused ? colors.primary : colors.border,
          },
        ]}
      >
        <TextInput
          ref={inputRef}
          accessibilityLabel={label ?? props.placeholder}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text }, style]}
          {...props}
          onFocus={e => { if (studentUI) setFocused(true); props.onFocus?.(e); }}
          onBlur={e => { if (studentUI) setFocused(false); props.onBlur?.(e); }}
        />
        {rightElement}
      </View>
      {error ? <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text> : null}
    </View>
  );
}

export function SectionTitle({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, studentUI } = useAppTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, studentUI && { flexShrink: 1, fontSize: 18 }, { color: colors.text }]}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: studentUI ? colors.primaryDark : colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ChipBar({
  items,
  selectedKey,
  onSelect,
}: {
  items: Array<{ key: string; label: string }>;
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
    >
      {items.map((item) => {
        const active = item.key === selectedKey;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item.key)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.primary : colors.card,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SimpleBarChart({
  data,
  height = 170,
  barColor,
}: {
  data: Array<{ label: string; value: number }>;
  height?: number;
  barColor?: string;
}) {
  const { colors } = useAppTheme();
  if (!data || data.length === 0) return null;
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));
  const width = Math.max(300, data.length * 56);
  const plotHeight = height - 42;
  const fill = barColor || colors.primary;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Svg width={width} height={height}>
        {data.map((item, idx) => {
          const val = Number(item.value) || 0;
          const barH = Math.max(6, (val / max) * plotHeight);
          const x = idx * 56 + 14;
          const y = plotHeight - barH + 18;
          return (
            <React.Fragment key={`${item.label}-${idx}`}>
              <SvgText
                x={x + 14}
                y={y - 5}
                fontSize="10"
                fontWeight="700"
                fill={colors.textSecondary}
                textAnchor="middle"
              >
                {val > 999 ? `${(val / 1000).toFixed(1)}k` : String(val)}
              </SvgText>
              <Rect x={x} y={y} width={28} height={barH} rx={7} fill={fill} />
              <SvgText
                x={x + 14}
                y={height - 6}
                fontSize="10"
                fill={colors.textMuted}
                textAnchor="middle"
              >
                {item.label.slice(0, 7)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  button: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnLabel: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  inputWrap: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
