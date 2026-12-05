import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/palette";
import { CAREER_FINALE_TEXT } from "../data/career";
import { formatGold } from "../data/economy";
import { formatRaceTime } from "../utils/formatRaceTime";

export type RacePhase = "tutorial" | "countdown" | "racing" | "paused" | "finished";

type RaceSummary = {
  modeTitle: string;
  modeObjective: string;
  modeOutcome: "won" | "lost" | null;
  trackName: string;
  duelReward: string | null;
  storageNotice: string | null;
  economyReward: {
    gold: number;
    experience: number;
    totalGold: number;
    totalExperience: number;
    level: number;
    rankTitle: string;
    leveledUp: boolean;
  } | null;
  economyRewardError: string | null;
  raceTimeSeconds: number;
  bestLapTimeSeconds: number | null;
  driftScore: number;
  damage: number;
  position: number;
  participantCount: number;
  careerResult: CareerRaceResult | null;
};

export type CareerRaceResult = {
  eventTitle: string;
  speaker: string;
  dialogue: string;
  campaignComplete: boolean;
  status: "completed" | "replay" | "failed" | "save-error";
  starsAwarded: number;
  totalStars: number;
  nextEventTitle: string | null;
  unlockedRegion: boolean;
  saveError: string | null;
};

type RaceOverlaysProps = {
  phase: RacePhase;
  countdownValue: number | null;
  tutorialStep: number;
  tutorialStorageWarning: string | null;
  compactLayout: boolean;
  compactPortraitLayout: boolean;
  gyroEnabled: boolean;
  gyroUnavailable: boolean;
  graphicsQualityLabel: string;
  summary: RaceSummary;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onResume: () => void;
  onToggleGyro: () => void;
  onCycleGraphicsQuality: () => void;
  onRestart: () => void;
  onMenu: () => void;
  careerMode: boolean;
};

const TUTORIAL_STEPS = [
  {
    kicker: "SÜRÜŞ OKULU · 1 / 4",
    title: "Yönünü seç",
    body: "Telefon ve tablette soldaki direksiyon simidini parmağınla çevir. Bilgisayarda A / D veya ← / → ile dön.",
  },
  {
    kicker: "SÜRÜŞ OKULU · 2 / 4",
    title: "Hızını ayarla",
    body: "Gazla hızlan, frenle yavaşla. Web önizlemesinde W / ↑ gaz, S / ↓ fren görevini görür.",
  },
  {
    kicker: "SÜRÜŞ OKULU · 3 / 4",
    title: "Virajda kaydır",
    body: "Hızlı bir virajda el frenini tutup direksiyonu çevirerek drift başlat; komboyu korudukça puanın artar.",
  },
  {
    kicker: "SÜRÜŞ OKULU · 4 / 4",
    title: "Nitroyu doğru anda kullan",
    body: "Nitro kısa süreli hız kazandırır. Drift ve temiz sürüş bonusları nitro çubuğunu yeniden doldurur.",
  },
] as const;

export function RaceOverlays({
  phase,
  countdownValue,
  tutorialStep,
  tutorialStorageWarning,
  compactLayout,
  compactPortraitLayout,
  gyroEnabled,
  gyroUnavailable,
  graphicsQualityLabel,
  summary,
  onTutorialNext,
  onTutorialSkip,
  onResume,
  onToggleGyro,
  onCycleGraphicsQuality,
  onRestart,
  onMenu,
  careerMode,
}: RaceOverlaysProps) {
  if (phase === "racing") return null;

  if (phase === "countdown") {
    return (
      <View pointerEvents="none" style={styles.countdownLayer}>
        <View style={styles.countdownBadge}>
          <Text style={styles.countdownText}>{countdownValue === 0 ? "BAŞLA" : countdownValue}</Text>
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.countdownHint}>
          {countdownValue === 0
            ? "GAZ VE DİREKSİYON HAZIR"
            : "KONTROLLER GERİ SAYIMDAN SONRA AÇILIR"}
        </Text>
        {tutorialStorageWarning && (
          <Text style={styles.countdownWarning}>{tutorialStorageWarning}</Text>
        )}
      </View>
    );
  }

  const step = TUTORIAL_STEPS[tutorialStep] ?? TUTORIAL_STEPS[0]!;
  const lastTutorialStep = tutorialStep >= TUTORIAL_STEPS.length - 1;

  if (phase === "tutorial" && compactLayout) {
    return (
      <View
        pointerEvents="box-none"
        style={[
          styles.backdrop,
          styles.tutorialCompactBackdrop,
          compactPortraitLayout && styles.tutorialCompactBackdropPortrait,
        ]}
      >
        <View style={styles.tutorialStrip}>
          <View style={styles.tutorialCopy}>
            <Text numberOfLines={1} style={styles.tutorialCompactKicker}>
              {step.kicker}
            </Text>
            <Text numberOfLines={1} style={styles.tutorialCompactTitle}>
              {step.title}
            </Text>
            <Text
              numberOfLines={2}
              ellipsizeMode="tail"
              style={styles.tutorialCompactBody}
            >
              {step.body}
            </Text>
            {tutorialStorageWarning && (
              <Text numberOfLines={1} style={styles.tutorialCompactWarning}>
                {tutorialStorageWarning}
              </Text>
            )}
          </View>
          <View style={styles.tutorialCompactActions}>
            <ActionButton
              label={lastTutorialStep ? "HAZIRIM" : "İLERİ"}
              onPress={onTutorialNext}
              primary
              compact
            />
            <ActionButton label="ATLA" onPress={onTutorialSkip} compact />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.backdrop}>
      <ScrollView
        style={styles.cardScroll}
        contentContainerStyle={styles.card}
        showsVerticalScrollIndicator={false}
      >
        {phase === "tutorial" ? (
          <>
            <Text style={styles.kicker}>{step.kicker}</Text>
            <Text style={styles.title}>{step.title}</Text>
            <Text style={styles.body}>{step.body}</Text>
            {tutorialStorageWarning && (
              <Text style={styles.storageWarning}>{tutorialStorageWarning}</Text>
            )}
            <View style={styles.actions}>
              <ActionButton
                label={lastTutorialStep ? "YARIŞA HAZIRIM" : "DEVAM ET"}
                onPress={onTutorialNext}
                primary
              />
              <ActionButton label="ÖĞRETİCİYİ ATLA" onPress={onTutorialSkip} />
            </View>
          </>
        ) : phase === "paused" ? (
          <>
            <Text style={styles.kicker}>TULPAR KUPASI</Text>
            <Text style={styles.title}>Yarış duraklatıldı</Text>
            <Text style={styles.body}>Hazır olduğunda kaldığın turdan devam edebilirsin.</Text>
            <View style={styles.actions}>
              <ActionButton label="SÜRÜŞE DEVAM ET" onPress={onResume} primary />
              <ActionButton
                label={
                  gyroUnavailable
                    ? "JİROSKOP · SENSÖR YOK"
                    : `JİROSKOP · ${gyroEnabled ? "AÇIK" : "KAPALI"}`
                }
                onPress={onToggleGyro}
              />
              <ActionButton
                label={`GRAFİK KALİTESİ · ${graphicsQualityLabel}`}
                onPress={onCycleGraphicsQuality}
              />
              <ActionButton label="YARIŞI YENİDEN BAŞLAT" onPress={onRestart} />
              <ActionButton label="MENÜYE DÖN" onPress={onMenu} />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.kicker}>
              {summary.careerResult?.campaignComplete
                ? "TULPAR KUPASI · FİNAL"
                : `TULPAR KUPASI · ${summary.trackName.toLocaleUpperCase("tr-TR")}`}
            </Text>
            <Text style={styles.title}>
              {summary.careerResult?.campaignComplete
                ? "TULPAR KUPASI SENİN"
                : summary.modeOutcome === "won"
                  ? "Mod hedefi tamamlandı"
                  : "Mod hedefi kaçtı"}
            </Text>
            <Text style={styles.body}>
              {`${summary.modeTitle} · ${summary.modeObjective}`}
            </Text>
            <View style={styles.summaryGrid}>
              <SummaryItem
                label="MOD SONUCU"
                value={summary.modeOutcome === "won" ? "BAŞARI" : "TAMAMLANAMADI"}
              />
              <SummaryItem label="TOPLAM SÜRE" value={formatRaceTime(summary.raceTimeSeconds)} />
              <SummaryItem label="EN İYİ TUR" value={formatRaceTime(summary.bestLapTimeSeconds)} />
              <SummaryItem label="DRIFT PUANI" value={Math.floor(summary.driftScore).toLocaleString("tr-TR")} />
              <SummaryItem label="HASAR" value={`${Math.round(summary.damage)}%`} />
              {summary.duelReward && (
                <SummaryItem label="DÜELLO ÖDÜLÜ" value={`${summary.duelReward} · AÇILDI`} />
              )}
              <SummaryItem
                label="YARIŞ SIRASI"
                value={`${summary.position} / ${summary.participantCount}`}
              />
            </View>
            {summary.economyReward && (
              <View style={styles.economyRewardCard}>
                <Text style={styles.economyRewardTitle}>YARIŞ ÖDÜLÜ</Text>
                <Text style={styles.economyRewardMain}>
                  +{formatGold(summary.economyReward.gold)} ALTIN · +
                  {formatGold(summary.economyReward.experience)} XP
                </Text>
                <Text style={styles.economyRewardDetail}>
                  {`${formatGold(summary.economyReward.totalGold)} Altın · ${formatGold(summary.economyReward.totalExperience)} XP toplam · ${summary.economyReward.rankTitle} · Seviye ${summary.economyReward.level}`}
                </Text>
                {summary.economyReward.leveledUp && (
                  <Text style={styles.economyLevelUp}>SÜRÜCÜ SEVİYESİ YÜKSELDİ</Text>
                )}
              </View>
            )}
            {summary.careerResult && (
              <View style={styles.careerResultCard}>
                <View style={styles.careerResultHeader}>
                  <Text style={styles.careerResultEyebrow}>
                    {summary.careerResult.status === "completed"
                      ? "KARİYER ETABI TAMAMLANDI"
                      : summary.careerResult.status === "replay"
                        ? "KARİYER ETABI TEKRARLANDI"
                        : summary.careerResult.status === "save-error"
                          ? "KARİYER KAYDI HATASI"
                          : "KARİYER ETABI AÇIK"}
                  </Text>
                  <Text style={styles.careerStars}>
                    {summary.careerResult.starsAwarded > 0
                      ? `+${summary.careerResult.starsAwarded} ★`
                      : `${summary.careerResult.totalStars} ★`}
                  </Text>
                </View>
                <Text style={styles.careerEventTitle}>{summary.careerResult.eventTitle}</Text>
                <Text style={styles.careerDialogueSpeaker}>{summary.careerResult.speaker}</Text>
                <Text style={styles.careerDialogue}>{`“${summary.careerResult.dialogue}”`}</Text>
                {summary.careerResult.campaignComplete && (
                  <Text style={styles.careerFinale}>
                    {`KUPA SONRASI · ${CAREER_FINALE_TEXT}`}
                  </Text>
                )}
                {summary.careerResult.unlockedRegion && (
                  <Text style={styles.careerUnlockNotice}>YENİ BÖLGE AÇILDI</Text>
                )}
                {summary.careerResult.nextEventTitle &&
                  summary.careerResult.status === "completed" && (
                    <Text style={styles.careerNext}>
                      {`SIRADAKİ ETAP · ${summary.careerResult.nextEventTitle}`}
                    </Text>
                  )}
                {summary.careerResult.saveError && (
                  <Text style={styles.careerSaveError}>{summary.careerResult.saveError}</Text>
                )}
              </View>
            )}
            {summary.storageNotice && (
              <Text accessibilityLiveRegion="polite" style={styles.storageWarning}>
                {summary.storageNotice}
              </Text>
            )}
            {summary.economyRewardError && (
              <Text accessibilityLiveRegion="polite" style={styles.storageWarning}>
                {summary.economyRewardError}
              </Text>
            )}
            <View style={styles.actions}>
              <ActionButton label="YENİDEN YARIŞ" onPress={onRestart} primary />
              <ActionButton
                label={careerMode ? "KARİYERE DÖN" : "MENÜYE DÖN"}
                onPress={onMenu}
              />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  primary = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.tutorialCompactButton,
        primary && styles.primaryButton,
        pressed && styles.pressed,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.buttonText,
          compact && styles.tutorialCompactButtonText,
          primary && styles.primaryButtonText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    backgroundColor: "rgba(39, 49, 58, 0.32)",
    justifyContent: "center",
    paddingHorizontal: 20,
    zIndex: 10,
  },
  tutorialCompactBackdrop: {
    alignItems: "center",
    backgroundColor: "transparent",
    justifyContent: "flex-start",
    paddingHorizontal: 12,
    paddingTop: 48,
  },
  tutorialCompactBackdropPortrait: {
    paddingTop: 80,
  },
  tutorialStrip: {
    alignItems: "center",
    backgroundColor: palette.panel,
    borderColor: "#E4D6B6",
    borderRadius: 15,
    borderWidth: 1,
    elevation: 8,
    flexDirection: "row",
    gap: 8,
    maxWidth: 560,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowColor: "#342A1B",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    width: "100%",
  },
  tutorialCopy: {
    flex: 1,
    minWidth: 0,
  },
  tutorialCompactKicker: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  tutorialCompactTitle: {
    color: palette.cream,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 2,
  },
  tutorialCompactBody: {
    color: "#53616B",
    fontSize: 8,
    lineHeight: 11,
    marginTop: 2,
  },
  tutorialCompactWarning: {
    color: "#995124",
    fontSize: 7,
    marginTop: 2,
  },
  tutorialCompactActions: {
    flexDirection: "column",
    flexShrink: 0,
    gap: 5,
    width: 78,
  },
  tutorialCompactButton: {
    borderRadius: 10,
    minHeight: 44,
    paddingHorizontal: 5,
    width: "100%",
  },
  tutorialCompactButtonText: {
    fontSize: 8,
    letterSpacing: 0.5,
  },
  cardScroll: {
    flexGrow: 0,
    maxHeight: "92%",
    maxWidth: 520,
    width: "100%",
  },
  card: {
    backgroundColor: palette.panel,
    borderColor: "#E4D6B6",
    borderRadius: 22,
    borderWidth: 1,
    elevation: 10,
    padding: 22,
    width: "100%",
    shadowColor: "#342A1B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
  },
  kicker: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.8,
  },
  title: {
    color: palette.cream,
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: 0.3,
    marginTop: 7,
  },
  body: {
    color: "#53616B",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 9,
  },
  storageWarning: {
    color: "#995124",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 10,
  },
  careerResultCard: {
    backgroundColor: "rgba(216, 170, 85, 0.08)",
    borderColor: "rgba(216, 170, 85, 0.28)",
    borderRadius: 11,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  economyRewardCard: {
    backgroundColor: "#FBF5E9",
    borderColor: "#E9D9B7",
    borderRadius: 11,
    borderWidth: 1,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  economyRewardTitle: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  economyRewardMain: {
    color: palette.goldLight,
    fontSize: 11,
    fontWeight: "900",
    marginTop: 4,
  },
  economyRewardDetail: {
    color: "#53616B",
    fontSize: 8,
    marginTop: 3,
  },
  economyLevelUp: {
    color: palette.green,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 4,
  },
  careerResultHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  careerResultEyebrow: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  careerStars: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "900",
  },
  careerEventTitle: {
    color: palette.cream,
    fontSize: 11,
    fontWeight: "900",
    marginTop: 5,
  },
  careerDialogueSpeaker: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "800",
    marginTop: 6,
  },
  careerDialogue: {
    color: "#53616B",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 3,
  },
  careerFinale: {
    color: palette.goldLight,
    fontSize: 8,
    lineHeight: 13,
    marginTop: 8,
  },
  careerUnlockNotice: {
    color: palette.green,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 6,
  },
  careerNext: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "800",
    marginTop: 6,
  },
  careerSaveError: {
    color: "#A3443B",
    fontSize: 8,
    marginTop: 5,
  },
  actions: {
    gap: 8,
    marginTop: 18,
  },
  button: {
    alignItems: "center",
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 13,
    borderWidth: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  primaryButton: {
    backgroundColor: "#B62A2E",
    borderColor: "#E05D50",
  },
  buttonText: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  primaryButtonText: {
    color: "#FFF4DF",
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
  countdownLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9,
  },
  countdownBadge: {
    alignItems: "center",
    backgroundColor: palette.panel,
    borderColor: palette.gold,
    borderRadius: 30,
    borderWidth: 2,
    height: 122,
    justifyContent: "center",
    width: 122,
  },
  countdownText: {
    color: palette.goldLight,
    fontSize: 38,
    fontWeight: "900",
    letterSpacing: 1,
  },
  countdownHint: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 9,
    borderWidth: 1,
    color: palette.cream,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 9,
    paddingHorizontal: 12,
    paddingVertical: 7,
    textAlign: "center",
  },
  countdownWarning: {
    backgroundColor: "#FFF8E9",
    borderRadius: 7,
    color: "#995124",
    fontSize: 8,
    lineHeight: 12,
    marginTop: 9,
    maxWidth: 300,
    paddingHorizontal: 10,
    paddingVertical: 6,
    textAlign: "center",
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginTop: 17,
  },
  summaryItem: {
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: "46%",
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  summaryLabel: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  summaryValue: {
    color: palette.cream,
    fontSize: 14,
    fontVariant: ["tabular-nums"],
    fontWeight: "900",
    marginTop: 4,
  },
});
