import { useColorScheme } from "react-native";

const light = {
  bg: "#FAFAF9",
  card: "#FFFFFF",
  border: "#E7E5E4",
  text: "#18181B",
  muted: "#71717A",
  ink: "#18181B", // main button
  onInk: "#FAFAFA",
  danger: "#DC2626",
  chip: "#F4F4F5",
  focus: "#18181B", // border of the field being edited
};

const dark: typeof light = {
  bg: "#0A0A0B",
  card: "#141416",
  border: "#27272A",
  text: "#FAFAFA",
  muted: "#A1A1AA",
  ink: "#FAFAFA",
  onInk: "#18181B",
  danger: "#F87171",
  chip: "#1F1F23",
  focus: "#FAFAFA",
};

export type Theme = typeof light;

/** The sign-in and sign-up screens are always dark with a cobalt accent, whatever the phone setting is. */
export const authTheme: Theme = {
  bg: "#07090D",
  card: "#0D1118",
  border: "#252C3A",
  text: "#F4F6FA",
  muted: "#9AA3B5",
  ink: "#3A66F0", // main button
  onInk: "#FFFFFF",
  danger: "#F87171",
  chip: "#161B26",
  focus: "#6C93FF",
};

export const COBALT = "#4F7CFF";

/** Colors that follow the phone's light / dark setting. */
export const useTheme = (): Theme => (useColorScheme() === "dark" ? dark : light);

export const radius = { card: 16, control: 12, pill: 999 } as const;