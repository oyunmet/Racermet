import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { palette } from "../constants/palette";
import { RACE_MODES, type RaceModeId } from "../data/raceModes";
import { getRegionTrack } from "../data/regions";
import { STARTER_VEHICLE } from "../data/vehicles";
import { loadGarageSelection } from "../store/garage";

export function ModeSelectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    trackId?: string;
    weather?: string;
    timeOfDay?: string;
    dynamicWeather?: string;
  }>();
  const [selectedMode, setSelectedMode] = useState<RaceModeId>("classic");
  const [notice, setNotice] = useState<string | null>(null);
  const route = getRegionTrack(params.trackId);
  const mode = RACE_MODES.find((item) => item.id === selectedMode) ?? RACE_MODES[0]!;

  const startRace = async () => {
    try {
      const garage = await loadGarageSelection();
      router.push({
        pathname: "/drive",
        params: {
          vehicleId: garage.vehicleId,
          vehicleColor: garage.color,
          vinylId: garage.vinylId,
          rimId: garage.rimId,
          trackId: route.track.id,
          weather: params.weather ?? route.recommendedWeather,
          timeOfDay: params.timeOfDay ?? route.defaultTime,
          dynamicWeather: params.dynamicWeather ?? "true",
          mode: selectedMode,
        },
      });
    } catch {
      setNotice("Garaj kaydı okunamadı; Tulpar Prototip ile yarış başlatılıyor.");
      router.push({
        pathname: "/drive",
        params: {
          vehicleId: STARTER_VEHICLE.id,
          vehicleColor: STARTER_VEHICLE.color,
          vinylId: "stock",
          rimId: "silver",
          trackId: route.track.id,
          weather: params.weather ?? route.recommendedWeather,
          timeOfDay: params.timeOfDay ?? route.defaultTime,
          dynamicWeather: params.dynamicWeather ?? "true",
          mode: selectedMode,
        },
      });
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pist seçimine dön"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ PİSTLER</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>12 FARKLI KURAL SETİ</Text>
          <Text style={styles.title}>YARIŞ MODU SEÇ</Text>
        </View>
        <View style={styles.trackBadge}>
          <Text style={styles.trackRegion}>{route.region.name.toLocaleUpperCase("tr-TR")}</Text>
          <Text numberOfLines={1} style={styles.trackName}>{route.track.name}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.modeViewport}
        contentContainerStyle={styles.modeGrid}
        showsVerticalScrollIndicator={false}
      >
        {RACE_MODES.map((item) => {
          const selected = item.id === selectedMode;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}. ${item.rule}`}
              accessibilityState={{ selected }}
              onPress={() => {
                setSelectedMode(item.id);
                setNotice(null);
              }}
              style={({ pressed }) => [
                styles.modeCard,
                selected && styles.modeCardSelected,
                pressed && styles.modeCardPressed,
              ]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.modeMark, selected && styles.modeMarkSelected]}>
                  {item.mark}
                </Text>
                <Text style={styles.modeCategory}>{item.category}</Text>
              </View>
              <Text numberOfLines={1} style={styles.modeName}>{item.name}</Text>
              <Text numberOfLines={2} style={styles.modeDescription}>{item.description}</Text>
              <Text numberOfLines={2} style={styles.modeRule}>{item.rule}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.selectedSummary}>
          <Text style={styles.selectedEyebrow}>SEÇİLİ MOD · {mode.category}</Text>
          <Text style={styles.selectedTitle}>{mode.name}</Text>
          <Text numberOfLines={2} style={styles.selectedRule}>{mode.rule}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => void startRace()}
          style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}
        >
          <Text style={styles.startButtonText}>YARIŞA BAŞLA</Text>
          <Text style={styles.startArrow}>→</Text>
        </Pressable>
      </View>
      {notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 13,
    paddingBottom: 10,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    marginBottom: 10,
    minHeight: 48,
  },
  backButton: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  backText: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  headerCopy: { flex: 1 },
  eyebrow: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  title: {
    color: palette.cream,
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 2,
  },
  trackBadge: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    maxWidth: "34%",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  trackRegion: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  trackName: {
    color: palette.cream,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2,
  },
  modeViewport: { flex: 1 },
  modeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    paddingBottom: 10,
  },
  modeCard: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 2,
    flexBasis: "24%",
    flexGrow: 1,
    minHeight: 104,
    paddingHorizontal: 11,
    paddingVertical: 9,
    shadowColor: "#4E422F",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  modeCardSelected: {
    backgroundColor: "#FFF7E8",
    borderColor: palette.gold,
  },
  modeCardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  cardTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modeMark: {
    color: "#7B8898",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  modeMarkSelected: { color: palette.gold },
  modeCategory: {
    color: "#66737C",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1,
  },
  modeName: {
    color: palette.cream,
    fontSize: 12,
    fontWeight: "900",
    marginTop: 5,
  },
  modeDescription: {
    color: "#56636D",
    fontSize: 8,
    lineHeight: 12,
    marginTop: 3,
  },
  modeRule: {
    color: palette.goldLight,
    fontSize: 7,
    lineHeight: 10,
    marginTop: 5,
  },
  footer: {
    alignItems: "center",
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 3,
    flexDirection: "row",
    gap: 14,
    justifyContent: "space-between",
    paddingHorizontal: 13,
    paddingVertical: 9,
    shadowColor: "#4E422F",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 9,
  },
  selectedSummary: { flex: 1 },
  selectedEyebrow: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  selectedTitle: {
    color: palette.cream,
    fontSize: 12,
    fontWeight: "900",
    marginTop: 2,
  },
  selectedRule: {
    color: palette.muted,
    fontSize: 8,
    lineHeight: 11,
    marginTop: 2,
  },
  startButton: {
    alignItems: "center",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    elevation: 3,
    minHeight: 46,
    paddingHorizontal: 17,
    shadowColor: palette.red,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 7,
  },
  startButtonText: {
    color: "#FFF3DC",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  startArrow: { color: palette.goldLight, fontSize: 18, fontWeight: "800" },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  notice: {
    color: "#995124",
    fontSize: 8,
    marginTop: 5,
    textAlign: "right",
  },
});
