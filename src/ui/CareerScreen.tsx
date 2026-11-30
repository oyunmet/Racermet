import { useCallback, useMemo, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { CAREER_BOSSES, CAREER_EVENTS, getCareerEventsForRegion, isCareerEventUnlocked } from "../data/career";
import { REGION_CATALOG } from "../data/regions";
import { palette } from "../constants/palette";
import { loadGarageSelection } from "../store/garage";
import {
  loadCareerIntroSeen,
  loadCareerProgress,
  saveCareerIntroSeen,
  type CareerProgress,
} from "../store/careerProgress";
import { TurkeyCareerMap } from "./TurkeyCareerMap";
import { CareerStoryOverlay } from "./CareerStoryOverlay";

export function CareerScreen() {
  const router = useRouter();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const compactLayout =
    screenWidth < 760 || (screenHeight > screenWidth && screenWidth < 1100);
  const [progress, setProgress] = useState<CareerProgress | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState(REGION_CATALOG[0]!.id);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [storyVisible, setStoryVisible] = useState(false);
  const [storySaving, setStorySaving] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      Promise.all([loadCareerProgress(), loadCareerIntroSeen()])
        .then(([saved, storySeen]) => {
          if (!active) return;
          setProgress(saved);
          setStoryVisible(!storySeen);
          const nextEvent = CAREER_EVENTS.find(
            (event) =>
              !saved.completedEventIds.includes(event.id) &&
              isCareerEventUnlocked(event, saved.completedEventIds),
          );
          if (nextEvent) {
            setSelectedRegionId(nextEvent.regionId);
            setSelectedEventId(nextEvent.id);
          } else {
            const finalEvent = CAREER_EVENTS[CAREER_EVENTS.length - 1]!;
            setSelectedRegionId(finalEvent.regionId);
            setSelectedEventId(finalEvent.id);
          }
          setStorageError(null);
        })
        .catch(() => {
          if (active) setStorageError("Kariyer kaydı okunamadı. Cihaz depolamasını kontrol et.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const selectedRegion =
    REGION_CATALOG.find((region) => region.id === selectedRegionId) ?? REGION_CATALOG[0]!;
  const regionEvents = useMemo(
    () => getCareerEventsForRegion(selectedRegion.id),
    [selectedRegion.id],
  );
  const selectedEvent =
    regionEvents.find((event) => event.id === selectedEventId) ??
    regionEvents.find(
      (event) =>
        !progress?.completedEventIds.includes(event.id) &&
        progress &&
        isCareerEventUnlocked(event, progress.completedEventIds),
    ) ??
    regionEvents[0]!;
  const boss = CAREER_BOSSES.find((item) => item.regionId === selectedRegion.id)!;
  const completedInRegion = regionEvents.filter((event) =>
    progress?.completedEventIds.includes(event.id),
  ).length;
  const availableRegionIds = progress
    ? REGION_CATALOG.filter((region) => {
        const firstEvent = getCareerEventsForRegion(region.id)[0];
        return firstEvent && isCareerEventUnlocked(firstEvent, progress.completedEventIds);
      }).map((region) => region.id)
    : [REGION_CATALOG[0]!.id];
  const completedBossRegionIds = progress
    ? CAREER_BOSSES.filter((regionBoss) => {
        const bossEvent = regionEventsForBoss(regionBoss.regionId);
        return bossEvent ? progress.completedEventIds.includes(bossEvent.id) : false;
      }).map((regionBoss) => regionBoss.regionId)
    : [];
  const selectedEventUnlocked =
    !!progress && isCareerEventUnlocked(selectedEvent, progress.completedEventIds);
  const selectedEventCompleted = !!progress?.completedEventIds.includes(selectedEvent.id);
  const completedCount = progress?.completedEventIds.length ?? 0;
  const totalEvents = CAREER_EVENTS.length;

  const continueStory = async () => {
    setStorySaving(true);
    setStoryError(null);
    try {
      await saveCareerIntroSeen();
      setStoryVisible(false);
    } catch {
      setStoryError("Hikâye ilerlemesi bu cihazda saklanamadı.");
    } finally {
      setStorySaving(false);
    }
  };

  const chooseRegion = (regionId: string) => {
    setSelectedRegionId(regionId);
    setLaunchError(null);
    const events = getCareerEventsForRegion(regionId);
    const next = events.find(
      (event) =>
        progress &&
        !progress.completedEventIds.includes(event.id) &&
        isCareerEventUnlocked(event, progress.completedEventIds),
    );
    setSelectedEventId(next?.id ?? events[events.length - 1]?.id ?? null);
  };

  const startEvent = async () => {
    if (!progress || !selectedEventUnlocked || !selectedEvent) return;
    setLaunchError(null);
    try {
      const selection = await loadGarageSelection();
      router.push({
        pathname: "/drive",
        params: {
          trackId: selectedEvent.trackId,
          mode: selectedEvent.modeId,
          weather: selectedEvent.weather,
          timeOfDay: selectedEvent.timeOfDay,
          dynamicWeather: "false",
          vehicleId: selection.vehicleId,
          vehicleColor: selection.color,
          vinylId: selection.vinylId,
          rimId: selection.rimId,
          careerEventId: selectedEvent.id,
        },
      });
    } catch {
      setLaunchError("Etkinlik başlatılamadı. Garaj kaydını kontrol et.");
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <View style={[styles.header, compactLayout && styles.headerCompact]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ana menüye dön"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ MENÜ</Text>
        </Pressable>
        <View style={[styles.headerCopy, compactLayout && styles.headerCopyCompact]}>
          <Text numberOfLines={compactLayout ? 1 : undefined} style={styles.eyebrow}>
            ANADOLU'NUN YOLLARI · HİKÂYE KAMPANYASI
          </Text>
          <Text
            adjustsFontSizeToFit={compactLayout}
            minimumFontScale={0.7}
            numberOfLines={1}
            style={[styles.title, compactLayout && styles.titleCompact]}
          >
            TÜRKİYE YOL HARİTASI
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hikâye girişini tekrar görüntüle"
          onPress={() => {
            setStoryError(null);
            setStoryVisible(true);
          }}
          style={styles.storyButton}
        >
          <Text style={styles.storyButtonText}>HİKÂYE</Text>
        </Pressable>
        <View style={[styles.stats, compactLayout && styles.statsCompact]}>
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>ETKİNLİK</Text>
            <Text style={styles.statValue}>{`${completedCount} / ${totalEvents}`}</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>KARİYER YILDIZI</Text>
            <Text style={styles.statValue}>{progress?.stars ?? "—"}</Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <Text style={styles.loadingText}>KARİYER KAYDI YÜKLENİYOR</Text>
        </View>
      ) : storageError || !progress ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{storageError ?? "Kariyer kaydı yüklenemedi."}</Text>
        </View>
      ) : (
        <View style={[styles.content, compactLayout && styles.contentCompact]}>
          <View style={[styles.mapColumn, compactLayout && styles.mapColumnCompact]}>
            <TurkeyCareerMap
              selectedRegionId={selectedRegion.id}
              unlockedRegionIds={availableRegionIds}
              completedBossRegionIds={completedBossRegionIds}
              onSelectRegion={chooseRegion}
            />
            <View style={styles.mapFooter}>
              <View style={styles.mapLegend}>
                <View style={[styles.legendDot, { backgroundColor: palette.gold }]} />
                <Text style={styles.legendText}>AÇIK</Text>
                <View style={[styles.legendDot, { backgroundColor: palette.green }]} />
                <Text style={styles.legendText}>PATRON GEÇİLDİ</Text>
                <View style={[styles.legendDot, { backgroundColor: "#708095" }]} />
                <Text style={styles.legendText}>KİLİTLİ</Text>
              </View>
              <View style={styles.regionSummary}>
                <View style={[styles.regionAccent, { backgroundColor: selectedRegion.accentColor }]} />
                <View style={styles.regionSummaryCopy}>
                  <Text style={styles.regionSummaryTitle}>
                    {selectedRegion.name.toLocaleUpperCase("tr-TR")}
                  </Text>
                  <Text numberOfLines={2} style={styles.regionSummaryDescription}>
                    {selectedRegion.description}
                  </Text>
                </View>
                <Text style={styles.regionEventCount}>{`${completedInRegion} / 7`}</Text>
              </View>
              <View style={styles.bossSummary}>
                <View style={[styles.bossSwatch, { backgroundColor: boss.color }]} />
                <View style={styles.bossCopy}>
                  <Text style={styles.bossEyebrow}>BÖLGE PATRONU</Text>
                  <Text style={styles.bossName}>{boss.name}</Text>
                  <Text style={styles.bossTitle}>{`${boss.title} · ${boss.vehicleName}`}</Text>
                </View>
                <Text style={styles.bossReward}>+3 ★</Text>
              </View>
            </View>
          </View>

          <View style={[styles.eventColumn, compactLayout && styles.eventColumnCompact]}>
            <View style={styles.eventHeader}>
              <View>
                <Text style={styles.eyebrow}>BÖLGE ETKİNLİKLERİ</Text>
                  <Text style={styles.eventTitle}>
                    {completedCount === totalEvents ? "Kupa tamamlandı" : "Sıradaki etap"}
                  </Text>
              </View>
              <Text style={styles.eventRegion}>{selectedRegion.name.toLocaleUpperCase("tr-TR")}</Text>
            </View>

            <ScrollView
              horizontal
              style={styles.eventCardViewport}
              contentContainerStyle={styles.eventCards}
              showsHorizontalScrollIndicator
              accessibilityLabel="Bölge etapları listesi"
            >
              {regionEvents.map((event) => {
                const unlocked = isCareerEventUnlocked(event, progress.completedEventIds);
                const completed = progress.completedEventIds.includes(event.id);
                const selected = selectedEvent.id === event.id;
                return (
                  <Pressable
                    key={event.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${event.title}, ${completed ? "tamamlandı" : unlocked ? "açık" : "kilitli"}`}
                    accessibilityState={{ selected, disabled: !unlocked }}
                    onPress={() => {
                      setSelectedEventId(event.id);
                      setLaunchError(null);
                    }}
                    style={[
                      styles.eventCard,
                      selected && styles.eventCardSelected,
                      !unlocked && styles.eventCardLocked,
                    ]}
                  >
                    <View style={styles.eventCardTop}>
                      <Text style={[styles.eventNumber, selected && styles.eventNumberSelected]}>
                        {String(event.stage).padStart(2, "0")}
                      </Text>
                      <Text style={styles.eventCardState}>
                        {completed ? "TAMAM" : unlocked ? "AÇIK" : "KİLİTLİ"}
                      </Text>
                    </View>
                    <Text numberOfLines={2} style={styles.eventCardTitle}>{event.title}</Text>
                    <Text numberOfLines={1} style={styles.eventCardMode}>{event.modeName}</Text>
                    <Text style={styles.eventCardReward}>{`+${event.rewardStars} ★`}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView
              style={styles.detailScroll}
              contentContainerStyle={styles.detailContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.briefingBlock}>
                <Text style={styles.briefingLabel}>
                  {selectedEvent.type === "boss" ? "PATRON DÜELLOSU" : "ETAP BRİFİNGİ"}
                </Text>
                <Text style={styles.briefingTitle}>{selectedEvent.title}</Text>
                <Text style={styles.briefingSummary}>
                  {`${selectedEvent.summary} · ${selectedEvent.trackName}`}
                </Text>
                <Text style={styles.briefingCopy}>{selectedEvent.briefing}</Text>
                {selectedEvent.type === "boss" && (
                  <Text style={styles.bossRule}>
                    {`PATRON KURALI · ${boss.specialRule}`}
                  </Text>
                )}
                <View style={styles.goalRow}>
                  <Text style={styles.goalTag}>{selectedEvent.modeName.toLocaleUpperCase("tr-TR")}</Text>
                  <Text style={styles.goalTag}>{selectedEvent.weather.toLocaleUpperCase("tr-TR")}</Text>
                  <Text style={styles.goalTag}>{selectedEvent.timeOfDay.toLocaleUpperCase("tr-TR")}</Text>
                </View>
              </View>

              <View style={styles.dialogueCard}>
                <View style={[styles.dialogueMark, { backgroundColor: boss.color }]} />
                <View style={styles.dialogueCopy}>
                  <Text style={styles.dialogueSpeaker}>{selectedEvent.dialogueSpeaker}</Text>
                  <Text style={styles.dialogueText}>{`“${selectedEvent.dialogue}”`}</Text>
                </View>
              </View>
            </ScrollView>

            {launchError && <Text style={styles.errorText}>{launchError}</Text>}
            {!selectedEventUnlocked && (
              <Text style={styles.lockedNotice}>Önce bu bölgedeki önceki etkinliği kazan.</Text>
            )}
            {selectedEventCompleted && (
              <Text style={styles.completedNotice}>Bu etap tamamlandı; yeniden oynayabilirsin.</Text>
            )}
            <Pressable
              accessibilityRole="button"
              disabled={!selectedEventUnlocked}
              onPress={() => void startEvent()}
              style={({ pressed }) => [
                styles.startButton,
                !selectedEventUnlocked && styles.startButtonDisabled,
                pressed && selectedEventUnlocked && styles.startButtonPressed,
              ]}
            >
              <Text style={styles.startButtonText}>
                {selectedEventUnlocked ? (selectedEventCompleted ? "ETABI TEKRARLA" : "ETKİNLİĞE BAŞLA") : "ETKİNLİK KİLİTLİ"}
              </Text>
              <Text style={styles.startArrow}>→</Text>
            </Pressable>
          </View>
        </View>
      )}
      {!loading && progress && storyVisible && (
        <CareerStoryOverlay
          saving={storySaving}
          error={storyError}
          onContinue={() => void continueStory()}
        />
      )}
    </View>
  );
}

function regionEventsForBoss(regionId: string) {
  return getCareerEventsForRegion(regionId).find((event) => event.type === "boss");
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    overflow: "hidden",
    paddingHorizontal: "4.3%",
    paddingVertical: "2.4%",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 18,
    minHeight: 58,
  },
  headerCompact: {
    alignItems: "center",
    columnGap: 8,
    flexWrap: "wrap",
    minHeight: 0,
    paddingBottom: 7,
    rowGap: 8,
  },
  backButton: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  backText: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  headerCopy: {
    flex: 1,
  },
  headerCopyCompact: {
    flexBasis: "58%",
    flexGrow: 1,
    minWidth: 190,
  },
  storyButton: {
    backgroundColor: palette.panel,
    borderColor: "#E6D8B7",
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: "center",
    marginRight: 8,
    minHeight: 34,
    paddingHorizontal: 11,
  },
  storyButtonText: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  eyebrow: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  title: {
    color: palette.cream,
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginTop: 4,
  },
  titleCompact: {
    fontSize: 16,
    letterSpacing: 0.35,
    marginTop: 2,
  },
  stats: {
    flexDirection: "row",
    gap: 8,
  },
  statsCompact: {
    alignSelf: "flex-end",
    marginLeft: "auto",
  },
  statPill: {
    alignItems: "center",
    backgroundColor: palette.deepNavy,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 76,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statLabel: {
    color: palette.muted,
    fontSize: 6,
    fontWeight: "800",
    letterSpacing: 1,
  },
  statValue: {
    color: palette.goldLight,
    fontSize: 11,
    fontWeight: "900",
    marginTop: 2,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    gap: 14,
    minHeight: 0,
    paddingTop: 13,
  },
  contentCompact: {
    flexDirection: "column",
    gap: 9,
    paddingTop: 5,
  },
  mapColumn: {
    flex: 0.94,
    justifyContent: "flex-start",
    minWidth: 0,
  },
  mapColumnCompact: {
    flex: 0,
    width: "100%",
  },
  mapFooter: {
    marginTop: 9,
  },
  mapLegend: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    marginBottom: 9,
  },
  legendDot: {
    borderRadius: 4,
    height: 6,
    width: 6,
  },
  legendText: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginRight: 5,
  },
  regionSummary: {
    alignItems: "center",
    backgroundColor: palette.deepNavy,
    borderColor: palette.line,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  regionAccent: {
    borderRadius: 3,
    height: 29,
    width: 3,
  },
  regionSummaryCopy: {
    flex: 1,
    marginLeft: 9,
  },
  regionSummaryTitle: {
    color: palette.cream,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  regionSummaryDescription: {
    color: palette.muted,
    fontSize: 8,
    marginTop: 3,
  },
  regionEventCount: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "900",
    marginLeft: 8,
  },
  bossSummary: {
    alignItems: "center",
    backgroundColor: palette.panel,
    borderColor: "#E8DEC9",
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    marginTop: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  bossSwatch: {
    borderRadius: 8,
    height: 30,
    width: 30,
  },
  bossCopy: {
    flex: 1,
    marginLeft: 9,
  },
  bossEyebrow: {
    color: palette.gold,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  bossName: {
    color: palette.cream,
    fontSize: 10,
    fontWeight: "900",
    marginTop: 3,
  },
  bossTitle: {
    color: palette.muted,
    fontSize: 8,
    marginTop: 2,
  },
  bossReward: {
    color: palette.goldLight,
    fontSize: 11,
    fontWeight: "900",
  },
  eventColumn: {
    flex: 1.06,
    minWidth: 0,
  },
  eventColumnCompact: {
    flex: 1,
    minHeight: 0,
    width: "100%",
  },
  eventHeader: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 9,
  },
  eventTitle: {
    color: palette.cream,
    fontSize: 15,
    fontWeight: "900",
    marginTop: 3,
  },
  eventRegion: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 3,
  },
  eventCardViewport: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 91,
  },
  eventCards: {
    flexDirection: "row",
    gap: 7,
    paddingRight: 8,
  },
  eventCard: {
    backgroundColor: palette.deepNavy,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 91,
    padding: 8,
    width: 112,
  },
  eventCardSelected: {
    backgroundColor: "#FFF7E7",
    borderColor: palette.gold,
  },
  eventCardLocked: {
    opacity: 0.56,
  },
  eventCardTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  eventNumber: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: "900",
  },
  eventNumberSelected: {
    color: palette.goldLight,
  },
  eventCardState: {
    color: palette.muted,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  eventCardTitle: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "800",
    lineHeight: 12,
    marginTop: 7,
    minHeight: 23,
  },
  eventCardMode: {
    color: palette.muted,
    fontSize: 7,
    marginTop: 3,
  },
  eventCardReward: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    marginTop: 5,
  },
  detailScroll: {
    flex: 1,
    marginTop: 9,
    minHeight: 0,
  },
  detailContent: {
    gap: 8,
    paddingBottom: 5,
  },
  briefingBlock: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  briefingLabel: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  briefingTitle: {
    color: palette.cream,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 5,
  },
  briefingSummary: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "700",
    marginTop: 4,
  },
  briefingCopy: {
    color: "#53616B",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 7,
  },
  bossRule: {
    color: palette.goldLight,
    fontSize: 8,
    lineHeight: 12,
    marginTop: 7,
  },
  goalRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 8,
  },
  goalTag: {
    backgroundColor: "#EFE8DA",
    borderRadius: 5,
    color: palette.muted,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.7,
    overflow: "hidden",
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  dialogueCard: {
    alignItems: "flex-start",
    backgroundColor: "#FBF4E6",
    borderColor: "#E9D9B7",
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    padding: 10,
  },
  dialogueMark: {
    borderRadius: 5,
    height: 8,
    marginTop: 2,
    width: 8,
  },
  dialogueCopy: {
    flex: 1,
    marginLeft: 8,
  },
  dialogueSpeaker: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  dialogueText: {
    color: palette.cream,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 4,
  },
  startButton: {
    alignItems: "center",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 7,
    elevation: 3,
    minHeight: 46,
    paddingHorizontal: 15,
    shadowColor: palette.red,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 7,
  },
  startButtonDisabled: {
    backgroundColor: "#D9D5CD",
    borderColor: palette.line,
  },
  startButtonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  startButtonText: {
    color: "#FFF8EE",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  startArrow: {
    color: palette.goldLight,
    fontSize: 17,
    fontWeight: "900",
  },
  lockedNotice: {
    color: "#A3443B",
    fontSize: 8,
    marginTop: 5,
  },
  completedNotice: {
    color: palette.green,
    fontSize: 8,
    marginTop: 5,
  },
  centerState: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  loadingText: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  errorText: {
    color: "#A3443B",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 5,
  },
});
