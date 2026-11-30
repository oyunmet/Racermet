import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  REGION_CATALOG,
  REGION_TRACKS,
  type RegionTrackDefinition,
} from "../data/regions";
import {
  TIME_OPTIONS,
  WEATHER_OPTIONS,
  type TimeOfDay,
  type WeatherCondition,
} from "../game/track/environment";
import { palette } from "../constants/palette";

export function RegionSelectScreen() {
  const router = useRouter();
  const [regionId, setRegionId] = useState(REGION_CATALOG[0]!.id);
  const [weather, setWeather] = useState<WeatherCondition>(
    REGION_CATALOG[0]!.recommendedWeather,
  );
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(REGION_CATALOG[0]!.defaultTime);
  const [dynamicWeather, setDynamicWeather] = useState(true);
  const [selectedTrackId, setSelectedTrackId] = useState(
    REGION_TRACKS[0]!.track.id,
  );

  const region = REGION_CATALOG.find((item) => item.id === regionId) ?? REGION_CATALOG[0]!;
  const regionTracks = useMemo(
    () => REGION_TRACKS.filter((entry) => entry.region.id === regionId),
    [regionId],
  );
  const selectedTrack =
    regionTracks.find((entry) => entry.track.id === selectedTrackId) ??
    regionTracks[0]!;

  const chooseRegion = (nextRegionId: string) => {
    const nextRegion = REGION_CATALOG.find((item) => item.id === nextRegionId);
    const firstTrack = REGION_TRACKS.find((entry) => entry.region.id === nextRegionId);
    if (!nextRegion || !firstTrack) return;
    setRegionId(nextRegion.id);
    setSelectedTrackId(firstTrack.track.id);
    setWeather(nextRegion.recommendedWeather);
    setTimeOfDay(nextRegion.defaultTime);
  };

  const chooseRaceMode = (route: RegionTrackDefinition) => {
    router.push({
      pathname: "/modes",
      params: {
        trackId: route.track.id,
        weather,
        timeOfDay,
        dynamicWeather: String(dynamicWeather),
      },
    });
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ana menüye dön"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ MENÜ</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>ANADOLU'NUN YOLLARI</Text>
          <Text style={styles.title}>BÖLGE SEÇ</Text>
        </View>
        <Text style={styles.routeCount}>8 BÖLGE · 16 PİST</Text>
      </View>

      <View style={styles.content}>
        <ScrollView
          contentContainerStyle={styles.regionList}
          style={styles.regionListViewport}
          showsVerticalScrollIndicator={false}
        >
          {REGION_CATALOG.map((item, index) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${item.name} bölgesini seç`}
              onPress={() => chooseRegion(item.id)}
              style={({ pressed }) => [
                styles.regionButton,
                regionId === item.id && styles.regionButtonActive,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.regionIndex, { borderColor: item.accentColor }]}>
                <Text style={[styles.regionIndexText, { color: item.accentColor }]}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
              </View>
              <View style={styles.regionCopy}>
                <Text style={styles.regionName}>{item.name}</Text>
                <Text style={styles.regionWeather}>{item.description}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.selectionPanel}>
          <View style={[styles.regionHero, { backgroundColor: region.distantColor }]}>
            <View style={styles.heroWash} />
            <View style={styles.heroGlow} />
            <Text style={styles.regionLabel}>BÖLGE · {region.name.toLocaleUpperCase("tr-TR")}</Text>
            <Text style={styles.regionTitle}>{region.description}</Text>
            <Text style={styles.trackCount}>BU BÖLGEDE {regionTracks.length} PİST</Text>
          </View>

          <Text style={styles.sectionLabel}>ROTA</Text>
          <View style={styles.trackOptions}>
            {regionTracks.map((route) => {
              const active = selectedTrack.track.id === route.track.id;
              return (
                <Pressable
                  key={route.track.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${route.track.name} rotasını seç`}
                  onPress={() => setSelectedTrackId(route.track.id)}
                  style={({ pressed }) => [
                    styles.trackOption,
                    active && styles.trackOptionActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.trackOptionName}>{route.track.name}</Text>
                  <Text style={styles.trackOptionDescription}>{route.routeDescription}</Text>
                  <Text style={styles.trackOptionMeta}>
                    {Math.round(route.track.length)} M · {route.track.lapCount} TUR
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.conditionRow}>
            <View style={styles.conditionGroup}>
              <Text style={styles.sectionLabel}>HAVA</Text>
              <View style={styles.optionWrap}>
                {WEATHER_OPTIONS.map((option) => (
                  <ChoiceButton
                    key={option.id}
                    label={option.label}
                    active={weather === option.id}
                    accent={region.accentColor}
                    onPress={() => setWeather(option.id)}
                  />
                ))}
              </View>
            </View>
            <View style={styles.conditionGroup}>
              <Text style={styles.sectionLabel}>ZAMAN</Text>
              <View style={styles.optionWrap}>
                {TIME_OPTIONS.map((option) => (
                  <ChoiceButton
                    key={option.id}
                    label={option.label}
                    active={timeOfDay === option.id}
                    accent={region.accentColor}
                    onPress={() => setTimeOfDay(option.id)}
                  />
                ))}
              </View>
            </View>
          </View>

          <View style={styles.footerRow}>
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Yarışta hava ve zaman geçişini aç"
              accessibilityState={{ checked: dynamicWeather }}
              onPress={() => setDynamicWeather((enabled) => !enabled)}
              style={[styles.dynamicToggle, dynamicWeather && styles.dynamicToggleActive]}
            >
              <View style={[styles.toggleDot, dynamicWeather && styles.toggleDotActive]} />
              <Text style={styles.dynamicText}>
                {dynamicWeather ? "HAVA VE ZAMAN DEĞİŞİR" : "SABİT KOŞULLAR"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => chooseRaceMode(selectedTrack)}
              style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}
            >
              <Text style={styles.startButtonText}>MOD SEÇ</Text>
              <Text style={styles.startArrow}>→</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ChoiceButton({
  label,
  active,
  accent,
  onPress,
}: {
  label: string;
  active: boolean;
  accent: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceButton,
        active && { borderColor: accent, backgroundColor: `${accent}22` },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.choiceText, active && { color: accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 16,
    minHeight: 52,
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
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 2,
  },
  title: {
    color: palette.cream,
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 3,
    marginTop: 2,
  },
  routeCount: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
    minHeight: 0,
  },
  regionList: {
    gap: 6,
    paddingBottom: 10,
    width: "100%",
  },
  regionListViewport: {
    flexGrow: 0,
    flexShrink: 0,
    width: 244,
  },
  regionButton: {
    alignItems: "center",
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 13,
    borderWidth: 1,
    elevation: 1,
    flexDirection: "row",
    minHeight: 56,
    paddingHorizontal: 8,
  },
  regionButtonActive: {
    backgroundColor: "#FFF8E9",
    borderColor: palette.gold,
  },
  regionIndex: {
    alignItems: "center",
    borderColor: palette.gold,
    borderRadius: 8,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  regionIndexText: {
    fontSize: 9,
    fontWeight: "900",
  },
  regionCopy: {
    flex: 1,
    marginLeft: 9,
  },
  regionName: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "900",
  },
  regionWeather: {
    color: palette.muted,
    fontSize: 6,
    lineHeight: 10,
    marginTop: 3,
  },
  selectionPanel: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 18,
    borderWidth: 1,
    elevation: 3,
    flex: 1,
    minWidth: 0,
    padding: 14,
  },
  regionHero: {
    borderRadius: 12,
    justifyContent: "center",
    minHeight: 94,
    overflow: "hidden",
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  heroGlow: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 100,
    height: 140,
    position: "absolute",
    right: -10,
    top: -70,
    width: 240,
  },
  heroWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255,255,255,0.34)",
  },
  regionLabel: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  regionTitle: {
    color: palette.cream,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 5,
    maxWidth: "80%",
  },
  trackCount: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginTop: 7,
  },
  sectionLabel: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  trackOptions: {
    flexDirection: "row",
    gap: 8,
  },
  trackOption: {
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    minHeight: 70,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  trackOptionActive: {
    backgroundColor: "#FFF8E9",
    borderColor: palette.gold,
  },
  trackOptionName: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "900",
  },
  trackOptionDescription: {
    color: palette.muted,
    fontSize: 7,
    lineHeight: 11,
    marginTop: 4,
  },
  trackOptionMeta: {
    color: palette.goldLight,
    fontSize: 6,
    fontWeight: "900",
    marginTop: 5,
  },
  conditionRow: {
    flexDirection: "row",
    gap: 14,
    marginTop: 10,
  },
  conditionGroup: {
    flex: 1,
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  choiceButton: {
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  choiceText: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
  },
  footerRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  dynamicToggle: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    paddingVertical: 7,
  },
  dynamicToggleActive: {},
  toggleDot: {
    backgroundColor: "#68727C",
    borderRadius: 5,
    height: 8,
    width: 8,
  },
  toggleDotActive: {
    backgroundColor: palette.green,
  },
  dynamicText: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  startButton: {
    alignItems: "center",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    elevation: 2,
    minHeight: 40,
    paddingHorizontal: 15,
    shadowColor: palette.red,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.17,
    shadowRadius: 6,
  },
  startButtonText: {
    color: "#FFF3DC",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  startArrow: {
    color: palette.goldLight,
    fontSize: 15,
    fontWeight: "700",
  },
  notice: {
    color: "#995124",
    fontSize: 7,
    marginTop: 5,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});
