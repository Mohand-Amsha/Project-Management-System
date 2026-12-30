import { StatusBar } from "expo-status-bar";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useReduceMotion } from "@/hooks/useReduceMotion";
import { BEATS, BEAT_MS, TOTAL_SECONDS, defaultBeat, nextBeat, type AuthMode } from "@/lib/beats";
import { COBALT, authTheme as t } from "@/theme";

const COPY: Record<AuthMode, string> = {
  login: "Pick your sprint back up right where you left it.",
  signup: "Set up a workspace for your team and run your first sprint.",
};

/* ---------------------------------- glow ---------------------------------- */

const GLOW_RINGS = 30;
const GLOW_SIZE = 620;
const glowShift = (beat: number) => (beat - 2.5) * 26;

/**
 * Soft cobalt light behind the headline. React Native has no radial gradient,
 * so it is a stack of faint circles. Only its position (transform) changes with the beat.
 */
function Glow({ beat, reduceMotion }: { beat: number; reduceMotion: boolean }) {
  const [x] = useState(() => new Animated.Value(glowShift(beat)));

  useEffect(() => {
    const to = glowShift(beat);
    if (reduceMotion) {
      x.setValue(to);
      return;
    }
    const move = Animated.timing(x, { toValue: to, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    move.start();
    return () => move.stop();
  }, [beat, reduceMotion, x]);

  return (
    <Animated.View pointerEvents="none" style={[styles.glow, { transform: [{ translateX: x }] }]}>
      {Array.from({ length: GLOW_RINGS }, (_, i) => {
        const size = 90 + (i * (GLOW_SIZE - 90)) / (GLOW_RINGS - 1);
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              width: size,
              height: size,
              borderRadius: size / 2,
              top: (GLOW_SIZE - size) / 2,
              left: (GLOW_SIZE - size) / 2,
              backgroundColor: COBALT,
              opacity: 0.015,
            }}
          />
        );
      })}
    </Animated.View>
  );
}

/* -------------------------------- scrubber -------------------------------- */

type SegmentState = "past" | "active" | "future";

function Segment({
  label,
  range,
  state,
  running,
  reduceMotion,
  compact,
  onPress,
}: {
  label: string;
  range: string;
  state: SegmentState;
  running: boolean;
  reduceMotion: boolean;
  /** Very narrow phone: smaller labels so they are not cut off. */
  compact: boolean;
  onPress: () => void;
}) {
  const [width, setWidth] = useState(0);
  const [fill] = useState(() => new Animated.Value(state === "past" ? 1 : 0));

  useEffect(() => {
    if (running) {
      fill.setValue(0);
      const run = Animated.timing(fill, { toValue: 1, duration: BEAT_MS, easing: Easing.linear, useNativeDriver: true });
      run.start();
      return () => run.stop();
    }
    const target = state === "future" ? 0 : 1;
    if (reduceMotion) {
      fill.setValue(target);
      return;
    }
    const settle = Animated.timing(fill, { toValue: target, duration: 250, useNativeDriver: true });
    settle.start();
    return () => settle.stop();
  }, [running, state, reduceMotion, fill]);

  const active = state === "active";
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${label}, ${range}`}
      aria-selected={active}
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8 }}
      style={styles.segment}
    >
      <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View
          style={[
            styles.fill,
            {
              opacity: active ? 1 : 0.55,
              transform: [{ translateX: fill.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }],
            },
          ]}
        />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.segmentLabel, { fontSize: compact ? 10 : 11, color: active ? t.text : t.muted, fontWeight: active ? "600" : "400" }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/* ---------------------------------- screen ---------------------------------- */

/**
 * Shared shell of the sign-in and sign-up screens: dark canvas, cobalt glow,
 * the "beat by beat" headline with its 0–30s scrubber, and the form below.
 */
export function AuthScreen({ mode, children }: { mode: AuthMode; children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const compact = useWindowDimensions().width < 360;
  const [active, setActive] = useState(() => defaultBeat(mode));
  const [playing, setPlaying] = useState(false);

  const autoplay = playing && !reduceMotion;
  useEffect(() => {
    if (!autoplay) return;
    const id = setInterval(() => setActive((i) => nextBeat(i)), BEAT_MS);
    return () => clearInterval(id);
  }, [autoplay]);

  const pick = (index: number) => {
    setActive(index);
    setPlaying(false);
  };

  const beat = BEATS[active];

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <StatusBar style="light" />
      <Glow beat={active} reduceMotion={reduceMotion} />
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.column}>
              <View style={styles.brandRow}>
                <View style={styles.mark}>
                  <View style={styles.dot} />
                  <View style={styles.dot} />
                  <View style={styles.dot} />
                  <View style={styles.dot} />
                </View>
                <Text style={styles.brand}>ProjectFlow</Text>
              </View>

              <Text style={styles.eyebrow}>SPRINT FLOW</Text>
              <Text accessibilityRole="header" style={styles.headline}>
                ProjectFlow, beat by beat.
              </Text>
              <Text style={styles.line}>{COPY[mode]}</Text>

              <View style={styles.scrubber}>
                <Text accessibilityLiveRegion={autoplay ? "none" : "polite"} style={styles.caption}>
                  {beat.caption[mode]}
                </Text>

                <View accessibilityRole="tablist" style={[styles.segments, compact && { gap: 4 }]}>
                  {BEATS.map((b, i) => (
                    <Segment
                      key={b.id}
                      label={b.label}
                      range={`${b.from} to ${b.to} seconds`}
                      state={i === active ? "active" : i < active ? "past" : "future"}
                      running={autoplay && i === active}
                      reduceMotion={reduceMotion}
                      compact={compact}
                      onPress={() => pick(i)}
                    />
                  ))}
                </View>

                <View style={styles.scrubberFoot}>
                  <Text style={styles.time}>0s</Text>
                  {!reduceMotion && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setPlaying((p) => !p)}
                      hitSlop={8}
                      style={({ pressed }) => [styles.play, { opacity: pressed ? 0.7 : 1 }]}
                    >
                      <Text style={styles.playText}>{playing ? "Pause" : "Play preview"}</Text>
                    </Pressable>
                  )}
                  <Text style={styles.time}>{TOTAL_SECONDS}s</Text>
                </View>
              </View>

              <View style={styles.form}>{children}</View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },

  glow: { position: "absolute", top: -200, left: "50%", width: GLOW_SIZE, height: GLOW_SIZE, marginLeft: -GLOW_SIZE / 2 },

  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 28 },
  mark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: t.ink,
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "center",
    justifyContent: "center",
    gap: 3,
    padding: 7,
  },
  dot: { width: 6, height: 6, borderRadius: 1.5, backgroundColor: "#FFFFFF" },
  brand: { fontSize: 17, fontWeight: "700", letterSpacing: -0.3, color: t.text },

  eyebrow: { fontSize: 11, fontWeight: "500", letterSpacing: 2, color: t.muted },
  headline: { fontSize: 34, lineHeight: 38, fontWeight: "700", letterSpacing: -1.1, color: t.text, marginTop: 10, maxWidth: 300 },
  line: { fontSize: 15, lineHeight: 21, color: t.muted, marginTop: 10 },

  scrubber: { marginTop: 26 },
  caption: { minHeight: 42, fontSize: 14, lineHeight: 21, color: "#D5DAE5" },
  segments: { flexDirection: "row", gap: 6, marginTop: 14 },
  segment: { flex: 1, gap: 7 },
  track: { height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" },
  fill: { height: 4, width: "100%", borderRadius: 2, backgroundColor: COBALT },
  segmentLabel: { fontSize: 11 },
  scrubberFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  time: { fontSize: 11, color: "#5E6679" },
  play: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  playText: { fontSize: 12, color: "#D5DAE5" },

  form: { marginTop: 34 },
});