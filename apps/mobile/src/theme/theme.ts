import { MD3LightTheme } from "react-native-paper";

export const premiumTheme = {
  ...MD3LightTheme,
  roundness: 14,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#0f766e",
    secondary: "#0284c7",
    tertiary: "#d97706",
    background: "#f4f7fb",
    surface: "#ffffff",
    surfaceVariant: "#eef2ff"
  }
};
