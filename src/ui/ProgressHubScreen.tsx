import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { palette } from "../constants/palette";
import { formatGold } from "../data/economy";
import {
  ACHIEVEMENTS,
  getActiveSeasonalEvent,
  getChallengeDefinitions,
  type ChallengeDefinition,
} from "../data/progression";
import { RACE_MODES } from "../data/raceModes";
import { REGION_TRACKS } from "../data/regions";
import { formatRaceTime } from "../utils/formatRaceTime";
import { loadGarageSelection } from "../store/garage";
import {
  claimProgressReward,
  getAchievementProgress,
  getClaimableSeasonalEvents,
  loadPlayerProgress,
  type PlayerProgress,
  type ProgressRewardKind,
  type RaceProgressRecord,
} from "../store/playerProgress";

type HubTab = "GÖREVLER" | "BAŞARIMLAR" | "SIRALAMA" | "ETKİNLİK";

const TABS: readonly HubTab[] = ["GÖREVLER", "BAŞARIMLAR", "SIRALAMA", "ETKİNLİK"];

export function ProgressHubScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<HubTab>("GÖREVLER");
  const [challengePeriod, setChallengePeriod] = useState<"daily" | "weekly">("daily");
  const [selectedTrackId, setSelectedTrackId] = useState(REGION_TRACKS[0]!.track.id);
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setProgress(await loadPlayerProgress());
      setNotice(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "İlerleme kaydı okunamadı.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const activeEvent = useMemo(() => getActiveSeasonalEvent(), []);
  const claimableEvents = useMemo(
    () => (progress ? getClaimableSeasonalEvents(progress) : []),
    [progress],
  );
  const challenges = useMemo(() => {
    if (!progress) return [];
    return getChallengeDefinitions(
      challengePeriod,
      challengePeriod === "daily" ? progress.daily.periodKey : progress.weekly.periodKey,
    );
  }, [challengePeriod, progress]);

  const claimReward = async (kind: ProgressRewardKind, id: string) => {
    if (workingId) return;
    setWorkingId(id);
    setNotice(null);
    try {
      const result = await claimProgressReward(kind, id);
      setProgress(result.progress);
      setNotice(
        result.reward
          ? `Ödül eklendi: ${formatGold(result.reward.gold)} Altın ve ${formatGold(result.reward.experience)} XP.`
          : "Bu ödül daha önce alınmış.",
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Ödül alınamadı.");
    } finally {
      setWorkingId(null);
    }
  };

  const launchSeasonEvent = async () => {
    setNotice(null);
    try {
      const selection = await loadGarageSelection();
      router.push({
        pathname: "/drive",
        params: {
          vehicleId: selection.vehicleId,
          vehicleColor: selection.color,
          vinylId: selection.vinylId,
          rimId: selection.rimId,
          trackId: activeEvent.trackId,
          weather: activeEvent.weather,
          timeOfDay: activeEvent.timeOfDay,
          dynamicWeather: "false",
          mode: activeEvent.modeId,
          eventId: activeEvent.periodId,
        },
      });
    } catch {
      setNotice("Etkinlik başlatılamadı. Önce garaj kaydını kontrol et.");
    }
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
          <Text style={styles.eyebrow}>SÜRÜCÜ KAYDI · YEREL</Text>
          <Text style={styles.title}>GÖREVLER & BAŞARIMLAR</Text>
        </View>
        {progress && (
          <View style={styles.streakBadge}>
            <Text style={styles.streakLabel}>GÜNLÜK SERİ</Text>
            <Text style={styles.streakValue}>{progress.login.streakDays} GÜN</Text>
          </View>
        )}
      </View>

      <View style={styles.tabs}>
        {TABS.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item }}
            onPress={() => {
              setTab(item);
              setNotice(null);
            }}
            style={[styles.tabButton, tab === item && styles.tabButtonActive]}
          >
            <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item}</Text>
          </Pressable>
        ))}
      </View>

      {notice && (
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          {notice}
        </Text>
      )}

      {loading ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>KAYITLAR YÜKLENİYOR</Text>
        </View>
      ) : !progress ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>İLERLEME AÇILAMADI</Text>
          <Text style={styles.emptyBody}>{notice ?? "Yerel kayıt okunamadı."}</Text>
          <ActionButton label="YENİDEN DENE" onPress={() => void refresh()} />
        </View>
      ) : (
        <ScrollView
          key={tab}
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
        >
          {tab === "GÖREVLER" && (
            <ChallengesPanel
              progress={progress}
              period={challengePeriod}
              challenges={challenges}
              workingId={workingId}
              onSelectPeriod={setChallengePeriod}
              onClaim={(kind, id) => void claimReward(kind, id)}
            />
          )}
          {tab === "BAŞARIMLAR" && (
            <AchievementsPanel
              progress={progress}
              workingId={workingId}
              onClaim={(id) => void claimReward("achievement", id)}
            />
          )}
          {tab === "SIRALAMA" && (
            <LeaderboardPanel
              progress={progress}
              trackId={selectedTrackId}
              onSelectTrack={setSelectedTrackId}
            />
          )}
          {tab === "ETKİNLİK" && (
            <EventsPanel
              progress={progress}
              activeEvent={activeEvent}
              claimableEvents={claimableEvents}
              workingId={workingId}
              onJoin={() => void launchSeasonEvent()}
              onClaim={(id) => void claimReward("event", id)}
            />
          )}
        </ScrollView>
      )}
    </View>
  );
}

function ChallengesPanel({
  progress,
  period,
  challenges,
  workingId,
  onSelectPeriod,
  onClaim,
}: {
  progress: PlayerProgress;
  period: "daily" | "weekly";
  challenges: ChallengeDefinition[];
  workingId: string | null;
  onSelectPeriod: (period: "daily" | "weekly") => void;
  onClaim: (kind: "daily" | "weekly", id: string) => void;
}) {
  const periodProgress = period === "daily" ? progress.daily : progress.weekly;
  return (
    <View>
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>BUGÜNÜN GİRİŞ ÖDÜLÜ</Text>
          <Text style={styles.summaryValue}>
            {progress.login.lastReward
              ? `+${formatGold(progress.login.lastReward.gold)} ALTIN`
              : "GİRİŞ YAP"}
          </Text>
          <Text style={styles.summaryHint}>
            {progress.login.lastReward
              ? `+${formatGold(progress.login.lastReward.experience)} XP · ${progress.login.totalDays} toplam gün`
              : `${progress.login.totalDays} toplam giriş günü`}
          </Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>YARIŞ KAYDI</Text>
          <Text style={styles.summaryValue}>{progress.stats.races} YARIŞ</Text>
          <Text style={styles.summaryHint}>{progress.stats.wins} galibiyet · {progress.stats.podiums} podyum</Text>
        </View>
      </View>
      <View style={styles.periodSwitch}>
        {(["daily", "weekly"] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: period === value }}
            onPress={() => onSelectPeriod(value)}
            style={[styles.periodButton, period === value && styles.periodButtonActive]}
          >
            <Text style={[styles.periodText, period === value && styles.periodTextActive]}>
              {value === "daily" ? "GÜNLÜK GÖREVLER" : "HAFTALIK GÖREVLER"}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.sectionMeta}>
        {period === "daily" ? `YENİLENME · ${periodProgress.periodKey}` : `HAFTA · ${periodProgress.periodKey}`}
      </Text>
      <View style={styles.challengeGrid}>
        {challenges.map((challenge) => {
          const value = periodProgress.progress[challenge.id] ?? 0;
          const done = value >= challenge.target;
          const claimed = periodProgress.claimedRewardIds.includes(challenge.id);
          return (
            <View key={challenge.id} style={styles.challengeCard}>
              <View style={styles.challengeTop}>
                <View style={[styles.challengeMark, done && styles.challengeMarkDone]}>
                  <Text style={[styles.challengeMarkText, done && styles.challengeMarkTextDone]}>
                    {done ? "✓" : "↗"}
                  </Text>
                </View>
                <View style={styles.challengeCopy}>
                  <Text style={styles.challengeTitle}>{challenge.title}</Text>
                  <Text style={styles.challengeDescription}>{challenge.description}</Text>
                </View>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, (value / challenge.target) * 100)}%` },
                  ]}
                />
              </View>
              <View style={styles.challengeBottom}>
                <Text style={styles.challengeMeta}>
                  {`${Math.floor(value).toLocaleString("tr-TR")} / ${challenge.target.toLocaleString("tr-TR")}`}
                </Text>
                <Text style={styles.rewardMeta}>
                  +{formatGold(challenge.reward.gold)} ALTIN · +{formatGold(challenge.reward.experience)} XP
                </Text>
                {done && (
                  <RewardButton
                    label={
                      claimed
                        ? "ALINDI"
                        : workingId === challenge.id
                          ? "ALINIYOR"
                          : "ÖDÜLÜ AL"
                    }
                    disabled={claimed || workingId === challenge.id}
                    onPress={() => onClaim(period, challenge.id)}
                  />
                )}
              </View>
            </View>
          );
        })}
      </View>
      <Text style={styles.footerHint}>
        Görevler cihazında saklanır. Süresi dolan günlük ve haftalık hedefler yenilenir.
      </Text>
    </View>
  );
}

function AchievementsPanel({
  progress,
  workingId,
  onClaim,
}: {
  progress: PlayerProgress;
  workingId: string | null;
  onClaim: (id: string) => void;
}) {
  const [showUnlockedOnly, setShowUnlockedOnly] = useState(false);
  const unlockedCount = Object.keys(progress.unlockedAchievements).length;
  const achievements = ACHIEVEMENTS.filter(
    (achievement) => !showUnlockedOnly || !!progress.unlockedAchievements[achievement.id],
  );
  return (
    <View>
      <View style={styles.achievementSummary}>
        <View>
          <Text style={styles.sectionTitle}>SÜRÜCÜ ALMANAKI</Text>
          <Text style={styles.sectionMeta}>
            {unlockedCount} / {ACHIEVEMENTS.length} BAŞARIM AÇILDI
          </Text>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: showUnlockedOnly }}
          onPress={() => setShowUnlockedOnly((value) => !value)}
          style={[styles.filterPill, showUnlockedOnly && styles.filterPillActive]}
        >
          <Text style={styles.filterPillText}>{showUnlockedOnly ? "AÇILANLAR" : "TÜMÜ"}</Text>
        </Pressable>
      </View>
      <View style={styles.challengeGrid}>
        {achievements.map((achievement) => {
          const unlocked = !!progress.unlockedAchievements[achievement.id];
          const claimed = progress.claimedRewardIds.includes(`achievement:${achievement.id}`);
          const amount = getAchievementProgress(achievement.metric, progress);
          const visibleTitle = achievement.secret && !unlocked ? "GİZLİ BAŞARIM" : achievement.title;
          const visibleDescription =
            achievement.secret && !unlocked ? "İpucu: sürüşünü farklı yollarla geliştir." : achievement.description;
          return (
            <View key={achievement.id} style={[styles.challengeCard, !unlocked && styles.lockedCard]}>
              <View style={styles.challengeTop}>
                <View style={[styles.achievementMark, unlocked && styles.challengeMarkDone]}>
                  <Text style={[styles.challengeMarkText, unlocked && styles.challengeMarkTextDone]}>
                    {unlocked ? "★" : "·"}
                  </Text>
                </View>
                <View style={styles.challengeCopy}>
                  <Text style={[styles.challengeTitle, !unlocked && styles.lockedText]}>{visibleTitle}</Text>
                  <Text style={styles.challengeDescription}>{visibleDescription}</Text>
                </View>
                {unlocked && !claimed && (
                  <RewardButton
                    label={workingId === achievement.id ? "..." : "AL"}
                    disabled={workingId === achievement.id}
                    onPress={() => onClaim(achievement.id)}
                  />
                )}
                {claimed && <Text style={styles.claimedText}>ALINDI</Text>}
              </View>
              <View style={styles.challengeBottom}>
                <Text style={styles.challengeMeta}>
                  {unlocked
                    ? `AÇILDI · ${new Date(progress.unlockedAchievements[achievement.id]!).toLocaleDateString("tr-TR")}`
                    : `${Math.min(amount, achievement.target).toLocaleString("tr-TR")} / ${achievement.target.toLocaleString("tr-TR")}`}
                </Text>
                <Text style={styles.rewardMeta}>
                  +{formatGold(achievement.reward.gold)} ALTIN · +{formatGold(achievement.reward.experience)} XP
                </Text>
              </View>
              {!unlocked && (
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(100, (amount / achievement.target) * 100)}%` },
                    ]}
                  />
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function LeaderboardPanel({
  progress,
  trackId,
  onSelectTrack,
}: {
  progress: PlayerProgress;
  trackId: string;
  onSelectTrack: (trackId: string) => void;
}) {
  const currentTrack =
    REGION_TRACKS.find((route) => route.track.id === trackId) ?? REGION_TRACKS[0]!;
  const matchingRaces = progress.races.filter((race) => race.trackId === currentTrack.track.id);
  const lapTimes = matchingRaces
    .filter((race) => race.modeId === "time-trial" && race.won && race.bestLapTimeSeconds !== null)
    .sort((a, b) => a.bestLapTimeSeconds! - b.bestLapTimeSeconds!)
    .slice(0, 5);
  const driftScores = [...matchingRaces]
    .sort((a, b) => b.driftScore - a.driftScore)
    .slice(0, 5);
  return (
    <View>
      <Text style={styles.sectionTitle}>PISTİN YEREL SIRALAMASI</Text>
      <Text style={styles.sectionMeta}>BU CİHAZDAKİ SON {progress.races.length} YARIŞ</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.trackChips}
      >
        {REGION_TRACKS.map((route) => (
          <Pressable
            key={route.track.id}
            accessibilityRole="button"
            accessibilityState={{ selected: trackId === route.track.id }}
            onPress={() => onSelectTrack(route.track.id)}
            style={[styles.trackChip, trackId === route.track.id && styles.trackChipActive]}
          >
            <Text style={[styles.trackChipText, trackId === route.track.id && styles.trackChipTextActive]}>
              {route.track.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.leaderboardGrid}>
        <LeaderboardCard
          title="EN HIZLI TUR"
          subtitle={`${currentTrack.region.name} · ${currentTrack.track.name}`}
          races={lapTimes}
          value={(race) => formatRaceTime(race.bestLapTimeSeconds)}
          empty="Bu pistte zamana karşı sonuç yok."
        />
        <LeaderboardCard
          title="EN YÜKSEK DRIFT"
          subtitle={`${currentTrack.region.name} · ${currentTrack.track.name}`}
          races={driftScores}
          value={(race) => `${Math.floor(race.driftScore).toLocaleString("tr-TR")} PUAN`}
          empty="Bu pistte kayıtlı drift sonucu yok."
        />
      </View>
      <Text style={styles.footerHint}>
        Bu sıralamalar yerel kayıttır; çevrimiçi oyuncularla karşılaştırma yapmaz.
      </Text>
    </View>
  );
}

function LeaderboardCard({
  title,
  subtitle,
  races,
  value,
  empty,
}: {
  title: string;
  subtitle: string;
  races: RaceProgressRecord[];
  value: (race: RaceProgressRecord) => string;
  empty: string;
}) {
  return (
    <View style={styles.leaderboardCard}>
      <Text style={styles.leaderboardTitle}>{title}</Text>
      <Text numberOfLines={1} style={styles.leaderboardSubtitle}>{subtitle}</Text>
      {races.length === 0 ? (
        <Text style={styles.emptyBody}>{empty}</Text>
      ) : (
        races.map((race, index) => (
          <View key={race.id} style={styles.scoreRow}>
            <Text style={[styles.scoreRank, index === 0 && styles.scoreRankFirst]}>
              {String(index + 1).padStart(2, "0")}
            </Text>
            <View style={styles.scoreCopy}>
              <Text style={styles.scoreName}>SEN · {race.modeId.toLocaleUpperCase("tr-TR")}</Text>
              <Text style={styles.scoreDate}>{new Date(race.playedAt).toLocaleDateString("tr-TR")}</Text>
            </View>
            <Text style={styles.scoreValue}>{value(race)}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function EventsPanel({
  progress,
  activeEvent,
  claimableEvents,
  workingId,
  onJoin,
  onClaim,
}: {
  progress: PlayerProgress;
  activeEvent: ReturnType<typeof getActiveSeasonalEvent>;
  claimableEvents: ReturnType<typeof getActiveSeasonalEvent>[];
  workingId: string | null;
  onJoin: () => void;
  onClaim: (id: string) => void;
}) {
  const modeName = RACE_MODES.find((mode) => mode.id === activeEvent.modeId)?.name ?? activeEvent.modeId;
  const isComplete = progress.completedEventIds.includes(activeEvent.periodId);
  const isClaimed = progress.claimedRewardIds.includes(`event:${activeEvent.periodId}`);
  const trackName = activeEvent.trackName;
  return (
    <View>
      <Text style={styles.sectionTitle}>TAKVİM ETKİNLİĞİ</Text>
      <Text style={styles.sectionMeta}>{activeEvent.seasonLabel} · {activeEvent.periodId}</Text>
      <View style={styles.eventCard}>
        <View style={styles.eventStamp}>
          <Text style={styles.eventStampText}>TULPAR</Text>
          <Text style={styles.eventStampYear}>{new Date().getFullYear()}</Text>
        </View>
        <View style={styles.eventCopy}>
          <Text style={styles.eventTitle}>{activeEvent.title}</Text>
          <Text style={styles.eventDescription}>{activeEvent.description}</Text>
          <Text style={styles.eventMeta}>
            {`${trackName} · ${modeName} · ${activeEvent.weather.toLocaleUpperCase("tr-TR")} · ${activeEvent.timeOfDay.toLocaleUpperCase("tr-TR")}`}
          </Text>
          {activeEvent.availabilityLabel && (
            <Text style={styles.eventMeta}>YEREL SAAT · {activeEvent.availabilityLabel}</Text>
          )}
          <Text style={styles.rewardMeta}>
            ÖDÜL · +{formatGold(activeEvent.reward.gold)} ALTIN · +{formatGold(activeEvent.reward.experience)} XP
          </Text>
          {isComplete ? (
            <View style={styles.eventCompleteRow}>
              <Text style={styles.eventCompleteText}>ETKİNLİK TAMAMLANDI</Text>
              {!isClaimed && (
                <RewardButton
                  label={workingId === activeEvent.periodId ? "..." : "ÖDÜLÜ AL"}
                  disabled={workingId === activeEvent.periodId}
                  onPress={() => onClaim(activeEvent.periodId)}
                />
              )}
              {isClaimed && <Text style={styles.claimedText}>ALINDI</Text>}
            </View>
          ) : (
            <ActionButton label="ETKİNLİĞE KATIL" onPress={onJoin} />
          )}
        </View>
      </View>
      {claimableEvents.length > 0 && (
        <View style={styles.pastEvents}>
          <Text style={styles.sectionTitle}>BEKLEYEN ETKİNLİK ÖDÜLLERİ</Text>
          {claimableEvents.map((event) => (
            <View key={event.periodId} style={styles.pastEventRow}>
              <View style={styles.challengeCopy}>
                <Text style={styles.challengeTitle}>{event.title}</Text>
                <Text style={styles.challengeDescription}>{event.seasonLabel} · tamamlandı</Text>
              </View>
              <RewardButton
                label={workingId === event.periodId ? "..." : "ÖDÜLÜ AL"}
                disabled={workingId === event.periodId}
                onPress={() => onClaim(event.periodId)}
              />
            </View>
          ))}
        </View>
      )}
      <View style={styles.secretCard}>
        <Text style={styles.secretTitle}>ANADOLU'NUN GİZLİ KESTİRMELERİ</Text>
        <Text style={styles.secretDescription}>
          {progress.discoveredShortcutIds.length}/{REGION_TRACKS.reduce(
            (total, route) => total + route.track.shortcuts.length,
            0,
          )} rota bulundu · Bir pisti en az bir kez tamamla; kestirme ipucu açılır.
        </Text>
        <View style={styles.shortcutList}>
          {REGION_TRACKS.flatMap((route) =>
            route.track.shortcuts.map((shortcut) => {
              const discovered = progress.discoveredShortcutIds.includes(shortcut.id);
              const routeVisited = progress.stats.trackIds.includes(route.track.id);
              return (
                <View key={shortcut.id} style={styles.shortcutCard}>
                  <Text style={styles.shortcutTrack}>
                    {route.region.name} · {route.track.name.split("·").at(-1)?.trim()}
                  </Text>
                  <Text style={styles.shortcutHint}>
                    {discovered
                      ? "KEŞFEDİLDİ · +100 ALTIN"
                      : routeVisited
                        ? shortcut.hint
                        : "İpucu için bu rotayı önce tamamla."}
                  </Text>
                </View>
              );
            }),
          )}
        </View>
      </View>
    </View>
  );
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
    >
      <Text style={styles.actionButtonText}>{label}</Text>
    </Pressable>
  );
}

function RewardButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.rewardButton, disabled && styles.rewardButtonDisabled]}
    >
      <Text style={styles.rewardButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 10,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 45,
  },
  backButton: {
    backgroundColor: "rgba(255,255,255,0.06)",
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
    letterSpacing: 1.7,
  },
  title: {
    color: palette.cream,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.6,
    marginTop: 2,
  },
  streakBadge: {
    alignItems: "flex-end",
    backgroundColor: "rgba(216,170,85,0.1)",
    borderColor: "rgba(216,170,85,0.26)",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  streakLabel: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1,
  },
  streakValue: {
    color: palette.cream,
    fontSize: 11,
    fontWeight: "900",
    marginTop: 2,
  },
  tabs: {
    borderBottomColor: palette.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 7,
    marginTop: 12,
    paddingBottom: 8,
  },
  tabButton: {
    borderColor: "transparent",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  tabButtonActive: {
    backgroundColor: "rgba(216,170,85,0.12)",
    borderColor: "rgba(216,170,85,0.32)",
  },
  tabText: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  tabTextActive: { color: palette.goldLight },
  content: { flex: 1 },
  contentInner: { paddingTop: 12, paddingBottom: 20 },
  notice: {
    color: palette.goldLight,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 7,
  },
  emptyState: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  emptyTitle: {
    color: palette.goldLight,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  emptyBody: {
    color: palette.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
  },
  summaryRow: { flexDirection: "row", gap: 10 },
  summaryCard: {
    backgroundColor: "#111A29",
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  summaryLabel: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  summaryValue: {
    color: palette.goldLight,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 4,
  },
  summaryHint: {
    color: "#C4CED9",
    fontSize: 8,
    marginTop: 3,
  },
  periodSwitch: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.045)",
    borderRadius: 9,
    flexDirection: "row",
    gap: 3,
    marginTop: 14,
    padding: 3,
  },
  periodButton: { borderRadius: 7, paddingHorizontal: 12, paddingVertical: 8 },
  periodButtonActive: { backgroundColor: "#263347" },
  periodText: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  periodTextActive: { color: palette.cream },
  sectionTitle: {
    color: palette.cream,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  sectionMeta: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginTop: 5,
  },
  challengeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 10,
  },
  challengeCard: {
    backgroundColor: "#111A29",
    borderColor: "rgba(242,210,139,0.17)",
    borderRadius: 12,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 260,
    padding: 12,
  },
  challengeTop: { alignItems: "center", flexDirection: "row", gap: 10 },
  challengeMark: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 10,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  challengeMarkDone: { backgroundColor: "rgba(107,189,143,0.16)" },
  challengeMarkText: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: "900",
  },
  challengeMarkTextDone: { color: palette.green },
  challengeCopy: { flex: 1 },
  challengeTitle: {
    color: palette.cream,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.25,
  },
  challengeDescription: {
    color: "#AEB9C8",
    fontSize: 8,
    lineHeight: 12,
    marginTop: 3,
  },
  progressBar: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 99,
    height: 5,
    marginTop: 11,
    overflow: "hidden",
  },
  progressFill: {
    backgroundColor: palette.gold,
    borderRadius: 99,
    height: "100%",
  },
  challengeBottom: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
    marginTop: 8,
  },
  challengeMeta: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  rewardMeta: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  rewardButton: {
    alignItems: "center",
    backgroundColor: "rgba(216,170,85,0.18)",
    borderColor: "rgba(216,170,85,0.4)",
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 28,
    paddingHorizontal: 10,
  },
  rewardButtonDisabled: { opacity: 0.58 },
  rewardButtonText: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  footerHint: {
    color: palette.muted,
    fontSize: 8,
    lineHeight: 12,
    marginTop: 14,
  },
  achievementSummary: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  filterPill: {
    borderColor: palette.line,
    borderRadius: 99,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterPillActive: {
    backgroundColor: "rgba(216,170,85,0.14)",
    borderColor: "rgba(216,170,85,0.35)",
  },
  filterPillText: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  achievementMark: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  lockedCard: { opacity: 0.78 },
  lockedText: { color: "#A7B2C0" },
  claimedText: {
    color: palette.green,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  trackChips: { gap: 7, paddingVertical: 11 },
  trackChip: {
    backgroundColor: "rgba(255,255,255,0.045)",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  trackChipActive: {
    backgroundColor: "rgba(216,170,85,0.14)",
    borderColor: "rgba(216,170,85,0.34)",
  },
  trackChipText: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "800",
  },
  trackChipTextActive: { color: palette.goldLight },
  leaderboardGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  leaderboardCard: {
    backgroundColor: "#111A29",
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 280,
    padding: 13,
  },
  leaderboardTitle: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  leaderboardSubtitle: {
    color: palette.muted,
    fontSize: 8,
    marginTop: 4,
  },
  scoreRow: {
    alignItems: "center",
    borderTopColor: "rgba(255,255,255,0.07)",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 9,
    marginTop: 8,
    paddingTop: 8,
  },
  scoreRank: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "900",
    width: 23,
  },
  scoreRankFirst: { color: palette.gold },
  scoreCopy: { flex: 1 },
  scoreName: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "800",
  },
  scoreDate: {
    color: palette.muted,
    fontSize: 7,
    marginTop: 3,
  },
  scoreValue: {
    color: palette.goldLight,
    fontSize: 9,
    fontWeight: "900",
    textAlign: "right",
  },
  eventCard: {
    backgroundColor: "#111A29",
    borderColor: "rgba(216,170,85,0.35)",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 15,
    marginTop: 11,
    padding: 15,
  },
  eventStamp: {
    alignItems: "center",
    backgroundColor: "rgba(216,170,85,0.12)",
    borderColor: "rgba(216,170,85,0.24)",
    borderRadius: 12,
    borderWidth: 1,
    height: 74,
    justifyContent: "center",
    width: 74,
  },
  eventStampText: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  eventStampYear: {
    color: palette.cream,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 4,
  },
  eventCopy: { flex: 1 },
  eventTitle: {
    color: palette.cream,
    fontSize: 14,
    fontWeight: "900",
  },
  eventDescription: {
    color: "#C4CED9",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 5,
  },
  eventMeta: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginTop: 8,
  },
  eventCompleteRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 10,
  },
  eventCompleteText: {
    color: palette.green,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  pastEvents: { marginTop: 18 },
  pastEventRow: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.035)",
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    padding: 11,
  },
  secretCard: {
    backgroundColor: "rgba(44,52,72,0.42)",
    borderColor: "rgba(168,179,200,0.2)",
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 18,
    padding: 13,
  },
  secretTitle: {
    color: palette.goldLight,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  secretDescription: {
    color: "#AEB9C8",
    fontSize: 8,
    lineHeight: 13,
    marginTop: 5,
  },
  shortcutList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 10,
  },
  shortcutCard: {
    backgroundColor: "rgba(255,255,255,0.035)",
    borderColor: "rgba(168,179,200,0.14)",
    borderRadius: 9,
    borderWidth: 1,
    flexBasis: "48%",
    flexGrow: 1,
    minWidth: 180,
    padding: 9,
  },
  shortcutTrack: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "800",
  },
  shortcutHint: {
    color: "#AEB9C8",
    fontSize: 7,
    lineHeight: 11,
    marginTop: 5,
  },
  actionButton: {
    alignSelf: "flex-start",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 11,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  actionButtonText: {
    color: "#FFF3DC",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
});
