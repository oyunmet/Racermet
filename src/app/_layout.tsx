import { Stack } from "expo-router";
import { palette } from "../constants/palette";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.ink },
      }}
    />
  );
}
