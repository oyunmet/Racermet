import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { FpsCounter } from "../components/FpsCounter";
import { TulparMark } from "../components/TulparMark";
import { palette } from "../constants/palette";
import { GameScene } from "../game/GameScene";
import { recordDailyLogin } from "../store/playerProgress";

export function LandingScreen() {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const compactLayout = screenWidth < 760;
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    void recordDailyLogin().catch((error: unknown) => {
      setLoginError(
        error instanceof Error ? `Günlük giriş kaydedilemedi: ${error.message}` : "Günlük giriş kaydedilemedi.",
      );
    });
  }, []);

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <GameScene />
      <View style={styles.shade} />

      <View style={[styles.topBar, compactLayout && styles.topBarCompact]}>
        <View style={styles.brandLockup}>
          <TulparMark size={compactLayout ? 36 : 44} />
          <View>
            <Text style={styles.brandName}>TULPAR</Text>
            <Text style={styles.brandCaption}>ANADOLU'NUN HIZ EFSANESİ</Text>
          </View>
        </View>
        <View style={[styles.topActions, compactLayout && styles.topActionsCompact]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/progress")}
            style={({ pressed }) => [styles.progressButton, pressed && styles.driveButtonPressed]}
          >
            <Text style={styles.progressButtonText}>GÖREVLER</Text>
          </Pressable>
          <View style={styles.locationTag}>
            <View style={styles.locationDot} />
            <Text style={styles.locationText}>8 BÖLGE · 16 PİST</Text>
          </View>
        </View>
      </View>

      <View style={[styles.hero, compactLayout && styles.heroCompact]}>
        <Text style={styles.eyebrow}>TULPAR KUPASI'NA GİDEN YOL</Text>
        <Text style={[styles.title, compactLayout && styles.titleCompact]}>Yol seni çağırıyor.</Text>
        <Text style={[styles.subtitle, compactLayout && styles.subtitleCompact]}>
          Anadolu'nun yollarında kendi efsaneni yaz.
        </Text>
        <View style={styles.stageCard}>
          <View style={styles.stageNumber}>
            <Text style={styles.stageNumberText}>08</Text>
          </View>
          <View style={styles.stageCopy}>
            <Text style={styles.stageTitle}>TULPAR KUPASI</Text>
            <Text style={styles.stageDescription}>8 bölge · 8 patron · 56 etkinlik</Text>
          </View>
          <View style={styles.stageStatus}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>HİKÂYE</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/career")}
          style={({ pressed }) => [styles.driveButton, pressed && styles.driveButtonPressed]}
        >
          <Text style={styles.driveButtonText}>KARİYERE DEVAM ET</Text>
          <Text style={styles.driveButtonArrow}>→</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/regions")}
          style={({ pressed }) => [styles.freeDriveButton, pressed && styles.driveButtonPressed]}
        >
          <Text style={styles.garageButtonText}>SERBEST YARIŞ · 12 MOD</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/garage")}
          style={({ pressed }) => [styles.garageButton, pressed && styles.driveButtonPressed]}
        >
          <Text style={styles.garageButtonText}>GARAJ · 14 ARAÇ</Text>
        </Pressable>
        {loginError && <Text accessibilityLiveRegion="polite" style={styles.loginError}>{loginError}</Text>}
      </View>

      <View style={[styles.bottomBar, compactLayout && styles.bottomBarCompact]}>
        <View>
          <Text style={styles.footerOverline}>ANADOLU'DAN İLHAMLA</Text>
          <Text style={styles.footerText}>Bir yarış daha. Bir hikâye daha.</Text>
        </View>
        <View style={[styles.previewNote, compactLayout && styles.previewNoteCompact]}>
          <Text style={styles.previewTitle}>BÖLGESEL YARIŞLAR</Text>
          <Text style={styles.previewText}>Hava ve zaman pistte değişebilir</Text>
        </View>
        <FpsCounter />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    justifyContent: "space-between",
    overflow: "hidden",
    paddingHorizontal: "5%",
    paddingVertical: "3.2%",
  },
  shade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(243, 240, 232, 0.16)",
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1,
  },
  topBarCompact: {
    alignItems: "flex-start",
    flexDirection: "column",
    gap: 10,
  },
  topActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  topActionsCompact: {
    alignSelf: "stretch",
    justifyContent: "space-between",
    width: "100%",
  },
  progressButton: {
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "#E6D8B7",
    borderRadius: 99,
    borderWidth: 1,
    elevation: 3,
    paddingHorizontal: 13,
    paddingVertical: 9,
    shadowColor: "#6C5731",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  progressButtonText: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  brandLockup: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  brandName: {
    color: palette.cream,
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: 5,
  },
  brandCaption: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.8,
    marginTop: 3,
  },
  locationTag: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "#E6D8B7",
    borderRadius: 99,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  locationDot: {
    backgroundColor: palette.red,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  locationText: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  hero: {
    alignSelf: "flex-start",
    maxWidth: 610,
    paddingBottom: 16,
    paddingTop: 14,
    zIndex: 1,
  },
  heroCompact: {
    alignSelf: "stretch",
    maxWidth: "100%",
    paddingBottom: 8,
    paddingTop: 8,
    width: "100%",
  },
  eyebrow: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 3,
  },
  title: {
    color: palette.cream,
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1.2,
    marginTop: 12,
  },
  titleCompact: {
    fontSize: 30,
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  subtitle: {
    color: "#53616B",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 7,
  },
  subtitleCompact: {
    fontSize: 14,
    lineHeight: 21,
  },
  stageCard: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderColor: "#E4D7BD",
    borderRadius: 19,
    borderWidth: 1,
    elevation: 4,
    flexDirection: "row",
    marginTop: 23,
    maxWidth: 460,
    paddingHorizontal: 13,
    paddingVertical: 12,
    shadowColor: "#58472B",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.11,
    shadowRadius: 12,
  },
  stageNumber: {
    alignItems: "center",
    backgroundColor: "rgba(216, 170, 85, 0.14)",
    borderRadius: 10,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  stageNumberText: {
    color: palette.goldLight,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 1,
  },
  stageCopy: {
    flex: 1,
    marginLeft: 12,
  },
  stageTitle: {
    color: palette.cream,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  stageDescription: {
    color: palette.muted,
    fontSize: 11,
    marginTop: 4,
  },
  stageStatus: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    marginLeft: 10,
  },
  statusDot: {
    backgroundColor: palette.gold,
    borderRadius: 4,
    height: 6,
    width: 6,
  },
  statusText: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },
  driveButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 18,
    justifyContent: "center",
    marginTop: 14,
    elevation: 5,
    minHeight: 50,
    paddingHorizontal: 21,
    shadowColor: palette.red,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 9,
  },
  driveButtonText: {
    color: "#FFF3DC",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
  },
  driveButtonArrow: {
    color: palette.goldLight,
    fontSize: 19,
    fontWeight: "700",
    marginTop: -2,
  },
  driveButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
  garageButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderColor: "#E6D8B7",
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 7,
    minHeight: 36,
    paddingHorizontal: 18,
  },
  freeDriveButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderColor: "#E6D8B7",
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 7,
    minHeight: 35,
    paddingHorizontal: 18,
  },
  garageButtonText: {
    color: palette.goldLight,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  loginError: {
    color: "#995124",
    fontSize: 8,
    lineHeight: 12,
    marginTop: 6,
  },
  bottomBar: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1,
  },
  bottomBarCompact: {
    alignItems: "stretch",
    flexDirection: "column",
    gap: 9,
  },
  footerOverline: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 2.1,
  },
  footerText: {
    color: "#53616B",
    fontSize: 11,
    marginTop: 5,
  },
  previewNote: {
    alignItems: "center",
    borderLeftColor: palette.line,
    borderLeftWidth: 1,
    borderRightColor: palette.line,
    borderRightWidth: 1,
    paddingHorizontal: 24,
  },
  previewNoteCompact: {
    alignItems: "flex-start",
    borderRightWidth: 0,
    paddingHorizontal: 0,
    paddingLeft: 12,
  },
  previewTitle: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.7,
  },
  previewText: {
    color: palette.cream,
    fontSize: 10,
    marginTop: 5,
  },
});
