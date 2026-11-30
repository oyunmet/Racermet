import { Pressable, StyleSheet, Text, View } from "react-native";
import { CAREER_PROLOGUE } from "../data/career";
import { palette } from "../constants/palette";

type CareerStoryOverlayProps = {
  saving: boolean;
  error: string | null;
  onContinue: () => void;
};

export function CareerStoryOverlay({
  saving,
  error,
  onContinue,
}: CareerStoryOverlayProps) {
  return (
    <View accessibilityViewIsModal style={styles.backdrop}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>TULPAR KUPASI · HİKÂYE GİRİŞİ</Text>
        <Text style={styles.title}>{CAREER_PROLOGUE.title}</Text>
        <Text style={styles.subtitle}>
          Babanın yarım kalan garajı ve Anadolu yollarında verilen bir söz.
        </Text>

        <View style={styles.beats}>
          {CAREER_PROLOGUE.beats.map((beat, index) => (
            <View key={beat.speaker} style={styles.beat}>
              <View style={styles.beatTop}>
                <View style={[styles.beatNumber, index === 2 && styles.finalBeatNumber]}>
                  <Text style={styles.beatNumberText}>{`0${index + 1}`}</Text>
                </View>
                <Text style={styles.speaker}>{beat.speaker}</Text>
              </View>
              <Text style={styles.storyText}>{beat.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <View style={styles.footerCopy}>
            <Text style={styles.footerTitle}>8 BÖLGE · 8 PATRON · 56 ETKİNLİK</Text>
            <Text style={styles.footerText}>
              Hikâyeyi daha sonra kariyer haritasından yeniden açabilirsin.
            </Text>
            {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={onContinue}
            style={({ pressed }) => [
              styles.continueButton,
              saving && styles.continueButtonDisabled,
              pressed && !saving && styles.continueButtonPressed,
            ]}
          >
            <Text style={styles.continueText}>
              {saving ? "KAYIT EDİLİYOR" : "KUPAYA BAŞLA"}
            </Text>
            <Text style={styles.continueArrow}>→</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(3, 7, 13, 0.86)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    padding: 20,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 20,
  },
  card: {
    backgroundColor: "#111A29",
    borderColor: "rgba(242, 210, 139, 0.42)",
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: 820,
    padding: 22,
    width: "100%",
  },
  eyebrow: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.8,
  },
  title: {
    color: palette.cream,
    fontSize: 23,
    fontWeight: "900",
    marginTop: 7,
  },
  subtitle: {
    color: "#C5CED9",
    fontSize: 11,
    marginTop: 5,
  },
  beats: {
    flexDirection: "row",
    gap: 9,
    marginTop: 17,
  },
  beat: {
    backgroundColor: "rgba(255,255,255,0.045)",
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    minHeight: 137,
    padding: 12,
  },
  beatTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  beatNumber: {
    alignItems: "center",
    backgroundColor: "rgba(216, 170, 85, 0.16)",
    borderRadius: 7,
    height: 23,
    justifyContent: "center",
    width: 23,
  },
  finalBeatNumber: {
    backgroundColor: "rgba(182, 42, 46, 0.4)",
  },
  beatNumberText: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
  },
  speaker: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1,
  },
  storyText: {
    color: "#D1D9E3",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 10,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
  },
  footerCopy: {
    flex: 1,
    marginRight: 14,
  },
  footerTitle: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  footerText: {
    color: palette.muted,
    fontSize: 8,
    marginTop: 5,
  },
  error: {
    color: "#E8A39B",
    fontSize: 8,
    marginTop: 5,
  },
  continueButton: {
    alignItems: "center",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    gap: 14,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: 15,
  },
  continueButtonDisabled: {
    opacity: 0.6,
  },
  continueButtonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  continueText: {
    color: "#FFF3DC",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  continueArrow: {
    color: palette.goldLight,
    fontSize: 17,
    fontWeight: "900",
  },
});
