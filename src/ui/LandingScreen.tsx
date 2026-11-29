import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { FpsCounter } from "../components/FpsCounter";
import { TulparMark } from "../components/TulparMark";
import { palette } from "../constants/palette";
import { GameScene } from "../game/GameScene";

export function LandingScreen() {
  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <GameScene />
      <View style={styles.shade} />

      <View style={styles.topBar}>
        <View style={styles.brandLockup}>
          <TulparMark size={44} />
          <View>
            <Text style={styles.brandName}>TULPAR</Text>
            <Text style={styles.brandCaption}>ANADOLU'NUN HIZ EFSANESİ</Text>
          </View>
        </View>
        <View style={styles.locationTag}>
          <View style={styles.locationDot} />
          <Text style={styles.locationText}>İSTANBUL · BOĞAZ GECESİ</Text>
        </View>
      </View>

      <View style={styles.hero}>
        <Text style={styles.eyebrow}>TULPAR KUPASI'NA GİDEN YOL</Text>
        <Text style={styles.title}>Yol seni çağırıyor.</Text>
        <Text style={styles.subtitle}>
          Anadolu'nun yollarında kendi efsaneni yaz.
        </Text>
        <View style={styles.stageCard}>
          <View style={styles.stageNumber}>
            <Text style={styles.stageNumberText}>01</Text>
          </View>
          <View style={styles.stageCopy}>
            <Text style={styles.stageTitle}>MOTORLAR ISINIYOR</Text>
            <Text style={styles.stageDescription}>Oyun motoru ve sahne kurulumu</Text>
          </View>
          <View style={styles.stageStatus}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>HAZIRLIK</Text>
          </View>
        </View>
      </View>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.footerOverline}>ANADOLU'DAN İLHAMLA</Text>
          <Text style={styles.footerText}>Bir yarış daha. Bir hikâye daha.</Text>
        </View>
        <View style={styles.previewNote}>
          <Text style={styles.previewTitle}>WEB ÖNİZLEMESİ</Text>
          <Text style={styles.previewText}>3B sahne Expo Go'da açılır</Text>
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
    backgroundColor: "rgba(8, 13, 24, 0.12)",
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1,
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
    backgroundColor: "rgba(8, 13, 24, 0.68)",
    borderColor: "rgba(242, 210, 139, 0.28)",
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
  subtitle: {
    color: "#C4CED9",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 7,
  },
  stageCard: {
    alignItems: "center",
    backgroundColor: "rgba(13, 22, 37, 0.88)",
    borderColor: "rgba(216, 170, 85, 0.28)",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    marginTop: 23,
    maxWidth: 460,
    paddingHorizontal: 13,
    paddingVertical: 12,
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
  bottomBar: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1,
  },
  footerOverline: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 2.1,
  },
  footerText: {
    color: "#C4CED9",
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
