import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  GARAGE_PAINTS,
  GARAGE_RIMS,
  GARAGE_VINYLS,
  getVehicleById,
  VEHICLES,
} from "../data/vehicles";
import type { VehicleProfile } from "../data/vehicles";
import { palette } from "../constants/palette";
import { formatGold, getDriverRank } from "../data/economy";
import {
  getVehicleUpgradeCost,
  MAX_VEHICLE_UPGRADE_LEVEL,
  getUpgradedVehicleTuning,
  VEHICLE_UPGRADES,
  type VehicleUpgradeId,
} from "../data/vehicleUpgrades";
import {
  buyGarageCosmetic,
  buyGarageVehicle,
  loadGarageProgress,
  loadCareerStars,
  loadGarageSelection,
  saveGarageSelection,
  sellGarageVehicle,
  upgradeGarageVehicle,
  type GarageProgress,
  type GarageSelection,
} from "../store/garage";
import { GarageVehiclePreview } from "./GarageVehiclePreview";

type GarageTab = "vehicle" | "upgrades";

export function GarageScreen() {
  const router = useRouter();
  const [selection, setSelection] = useState<GarageSelection>({
    vehicleId: VEHICLES[0]!.id,
    color: VEHICLES[0]!.color,
    vinylId: "stock",
    rimId: "silver",
  });
  const [previewId, setPreviewId] = useState(VEHICLES[0]!.id);
  const [careerStars, setCareerStars] = useState(0);
  const [progress, setProgress] = useState<GarageProgress | null>(null);
  const [tab, setTab] = useState<GarageTab>("vehicle");
  const [previewRotation, setPreviewRotation] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Garaj ilerlemesi yükleniyor.");

  useEffect(() => {
    let active = true;
    Promise.all([loadGarageSelection(), loadCareerStars(), loadGarageProgress()])
      .then(([savedSelection, stars, savedProgress]) => {
        if (!active) return;
        setSelection(savedSelection);
        setPreviewId(savedSelection.vehicleId);
        setCareerStars(stars);
        setProgress(savedProgress);
        setNotice("Yarış ödülleriyle Altın kazan; aracını ve parçalarını geliştir.");
      })
      .catch(() => {
        if (active) setNotice("Garaj kaydı okunamadı. Satın alma ve sürüş kilitli.");
      });
    return () => {
      active = false;
    };
  }, []);

  const previewVehicle = useMemo(() => getVehicleById(previewId), [previewId]);
  const selectedVehicle = getVehicleById(selection.vehicleId);
  const isOwned = (vehicle: VehicleProfile) =>
    progress?.ownedVehicleIds.includes(vehicle.id) ?? false;
  const canBuyVehicle = (vehicle: VehicleProfile) =>
    !isOwned(vehicle) && careerStars >= vehicle.unlockStars;
  const unlocked = isOwned(previewVehicle);
  const previewTuning = useMemo(
    () =>
      getUpgradedVehicleTuning(
        previewVehicle,
        progress?.upgradesByVehicleId[previewVehicle.id] ?? {},
      ),
    [previewVehicle, progress],
  );
  const visibleColor =
    previewVehicle.id === selection.vehicleId ? selection.color : previewVehicle.color;
  const rank = getDriverRank(progress?.experience ?? 0);
  const previewAppearance = {
    ...previewVehicle,
    color: visibleColor,
    vinylId: selection.vinylId,
    rimId: selection.rimId,
  };

  const selectVehicle = async (vehicle: VehicleProfile) => {
    setPreviewId(vehicle.id);
    setPreviewRotation(0);
    if (!isOwned(vehicle)) {
      setNotice(
        careerStars < vehicle.unlockStars
          ? `${vehicle.name} için ${vehicle.unlockStars} kariyer yıldızı gerekiyor.`
          : `${vehicle.name} satın alınmayı bekliyor.`,
      );
      return;
    }

    const nextSelection: GarageSelection = {
      ...selection,
      vehicleId: vehicle.id,
      color: vehicle.id === selection.vehicleId ? selection.color : vehicle.color,
    };
    try {
      await saveGarageSelection(nextSelection);
      setSelection(nextSelection);
      setNotice(`${vehicle.name} seçildi.`);
    } catch {
      setNotice("Araç seçimi kaydedilemedi. Depolama alanını kontrol et.");
    }
  };

  const selectPaint = async (color: string) => {
    if (!unlocked || previewVehicle.id !== selection.vehicleId || busy) return;
    const nextSelection = { ...selection, color };
    try {
      await saveGarageSelection(nextSelection);
      setSelection(nextSelection);
      setNotice("Boya seçimi kaydedildi.");
    } catch {
      setNotice("Boya seçimi kaydedilemedi. Depolama alanını kontrol et.");
    }
  };

  const selectCosmetic = async (kind: "vinyl" | "rim", cosmeticId: string) => {
    if (!progress || !unlocked || previewVehicle.id !== selection.vehicleId || busy) return;
    const ownedIds = kind === "vinyl" ? progress.ownedVinylIds : progress.ownedRimIds;
    let nextProgress = progress;
    if (!ownedIds.includes(cosmeticId as never)) {
      setBusy(true);
      try {
        nextProgress = await buyGarageCosmetic(kind, cosmeticId);
        setProgress(nextProgress);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Özelleştirme alınamadı.");
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    const nextSelection = kind === "vinyl"
      ? { ...selection, vinylId: cosmeticId as GarageSelection["vinylId"] }
      : { ...selection, rimId: cosmeticId as GarageSelection["rimId"] };
    try {
      await saveGarageSelection(nextSelection);
      setSelection(nextSelection);
      setNotice(kind === "vinyl" ? "Gövde deseni uygulandı." : "Jant rengi uygulandı.");
    } catch {
      setNotice("Görünüm kaydedilemedi. Depolama alanını kontrol et.");
    }
  };

  const buyPreviewVehicle = async () => {
    if (!progress || !canBuyVehicle(previewVehicle) || busy) return;
    setBusy(true);
    try {
      const nextProgress = await buyGarageVehicle(previewVehicle.id);
      setProgress(nextProgress);
      const nextSelection = {
        ...selection,
        vehicleId: previewVehicle.id,
        color: previewVehicle.color,
      };
      await saveGarageSelection(nextSelection);
      setSelection(nextSelection);
      setNotice(`${previewVehicle.name} satın alındı ve seçildi.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Araç satın alınamadı.");
    } finally {
      setBusy(false);
    }
  };

  const sellPreviewVehicle = async () => {
    if (!progress || !isOwned(previewVehicle) || busy) return;
    setBusy(true);
    try {
      const result = await sellGarageVehicle(previewVehicle.id);
      setProgress(result.progress);
      setNotice(`${previewVehicle.name} satıldı. ${formatGold(result.goldReceived)} Altın eklendi.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Araç satılamadı.");
    } finally {
      setBusy(false);
    }
  };

  const upgradePreviewVehicle = async (upgradeId: VehicleUpgradeId) => {
    if (!progress || !isOwned(previewVehicle) || busy) return;
    setBusy(true);
    try {
      const result = await upgradeGarageVehicle(previewVehicle.id, upgradeId);
      setProgress(result.progress);
      setNotice(`${VEHICLE_UPGRADES.find((item) => item.id === upgradeId)?.name} ${result.newLevel}. seviyeye yükseltildi.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Parça yükseltilemedi.");
    } finally {
      setBusy(false);
    }
  };

  const startDrive = () => {
    if (!isOwned(selectedVehicle)) return;
    router.push({
      pathname: "/drive",
      params: {
        vehicleId: selection.vehicleId,
        vehicleColor: selection.color,
        vinylId: selection.vinylId,
        rimId: selection.rimId,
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
          style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
        >
          <Text style={styles.backText}>‹ MENÜ</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>SÜRÜCÜ · {rank.title.toLocaleUpperCase("tr-TR")}</Text>
          <Text style={styles.title}>GARAJ</Text>
        </View>
        <View style={styles.headerBadges}>
          <View style={styles.goldBadge}>
            <Text style={styles.starLabel}>ALTIN</Text>
            <Text style={styles.goldValue}>{formatGold(progress?.gold ?? 0)}</Text>
          </View>
          <View style={styles.starBadge}>
            <Text style={styles.starLabel}>SEVİYE {rank.level}</Text>
            <Text style={styles.starValue}>{formatGold(progress?.experience ?? 0)} XP</Text>
          </View>
          <View style={styles.starBadge}>
            <Text style={styles.starLabel}>YILDIZ</Text>
            <Text style={styles.starValue}>{careerStars}</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <ScrollView
          contentContainerStyle={styles.vehicleList}
          showsVerticalScrollIndicator={false}
        >
          {VEHICLES.map((vehicle) => {
            const vehicleOwned = isOwned(vehicle);
            const isPreviewed = previewVehicle.id === vehicle.id;
            return (
              <Pressable
                key={vehicle.id}
                accessibilityRole="button"
                accessibilityLabel={`${vehicle.name}${vehicleOwned ? "" : ", kilitli"}`}
                onPress={() => void selectVehicle(vehicle)}
                style={({ pressed }) => [
                  styles.vehicleRow,
                  isPreviewed && styles.vehicleRowActive,
                  pressed && styles.buttonPressed,
                ]}
              >
                <View style={[styles.vehicleSwatch, { backgroundColor: vehicle.color }]} />
                <View style={styles.vehicleRowCopy}>
                  <Text numberOfLines={1} style={styles.vehicleName}>{vehicle.name}</Text>
                  <Text style={styles.vehicleMeta}>{vehicle.vehicleClass} SINIFI</Text>
                </View>
                <Text style={vehicleOwned ? styles.vehicleState : styles.lockedState}>
                  {vehicleOwned
                    ? "SAHİP"
                    : careerStars < vehicle.unlockStars
                      ? `${vehicle.unlockStars}★`
                      : `${formatGold(vehicle.priceGold)} A`}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          style={styles.previewPanel}
          contentContainerStyle={styles.panelContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.panelTabs}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === "vehicle" }}
              onPress={() => setTab("vehicle")}
              style={({ pressed }) => [
                styles.panelTab,
                tab === "vehicle" && styles.panelTabActive,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={[styles.panelTabText, tab === "vehicle" && styles.panelTabTextActive]}>
                ARAÇ VE GÖRÜNÜM
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === "upgrades" }}
              onPress={() => setTab("upgrades")}
              style={({ pressed }) => [
                styles.panelTab,
                tab === "upgrades" && styles.panelTabActive,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={[styles.panelTabText, tab === "upgrades" && styles.panelTabTextActive]}>
                PARÇA GELİŞTİR
              </Text>
            </Pressable>
          </View>

          {tab === "vehicle" ? (
            <>
              <View style={styles.previewHeading}>
                <View>
                  <Text style={styles.vehicleClass}>
                    {previewVehicle.vehicleClass.toUpperCase()} SINIFI · {previewVehicle.drivetrain.toUpperCase()}
                  </Text>
                  <Text style={styles.vehicleTitle}>{previewVehicle.name}</Text>
                </View>
                <Text style={styles.speedCap}>{Math.round(previewTuning.maxSpeedMps * 3.6)} KM/SA</Text>
              </View>

              <View style={styles.carPreview}>
                <GarageVehiclePreview vehicle={previewAppearance} rotation={previewRotation} />
                <View style={styles.rotationControls}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Aracı 45 derece sola döndür"
                    onPress={() => setPreviewRotation((rotation) => rotation - Math.PI / 4)}
                    style={({ pressed }) => [styles.rotateButton, pressed && styles.buttonPressed]}
                  >
                    <Text style={styles.rotateText}>↶</Text>
                  </Pressable>
                  <Text style={styles.rotateHint}>360° ÖNİZLEME</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Aracı 45 derece sağa döndür"
                    onPress={() => setPreviewRotation((rotation) => rotation + Math.PI / 4)}
                    style={({ pressed }) => [styles.rotateButton, pressed && styles.buttonPressed]}
                  >
                    <Text style={styles.rotateText}>↷</Text>
                  </Pressable>
                </View>
              </View>

              <Text style={styles.description}>{previewVehicle.description}</Text>
              <View style={styles.statsGrid}>
                <StatBar label="HIZ" value={previewTuning.maxSpeedMps / 72} text={`${Math.round(previewTuning.maxSpeedMps * 3.6)} KM/SA`} />
                <StatBar label="İVMELENME" value={previewTuning.accelerationMultiplier / 1.55} text={`${Math.round(previewTuning.accelerationMultiplier * 100)}%`} />
                <StatBar label="FREN" value={previewTuning.brakingMultiplier / 1.55} text={`${Math.round(previewTuning.brakingMultiplier * 100)}%`} />
                <StatBar label="TUTUŞ" value={previewTuning.gripMultiplier / 1.65} text={`${Math.round(previewTuning.gripMultiplier * 100)}%`} />
                <StatBar label="NİTRO" value={previewTuning.nitroMultiplier / 1.55} text={`${Math.round(previewTuning.nitroMultiplier * 100)}%`} />
                <StatBar label="AĞIRLIK" value={1 - (previewTuning.massKg - 850) / 1_200} text={`${Math.round(previewTuning.massKg)} KG`} />
              </View>

              <View style={styles.paintSection}>
                <Text style={styles.paintLabel}>BOYA · {selectedVehicle.id === previewVehicle.id ? "SEÇİLİ ARAÇ" : "ÖNİZLEME"}</Text>
                <View style={styles.paintRow}>
                  {GARAGE_PAINTS.map((color) => (
                    <Pressable
                      key={color}
                      accessibilityRole="button"
                      accessibilityLabel={`Boya rengi ${color}`}
                      disabled={!unlocked || previewVehicle.id !== selection.vehicleId || busy}
                      onPress={() => void selectPaint(color)}
                      style={({ pressed }) => [
                        styles.paintOption,
                        { backgroundColor: color },
                        visibleColor === color && styles.paintOptionActive,
                        (!unlocked || previewVehicle.id !== selection.vehicleId) && styles.paintDisabled,
                        pressed && styles.buttonPressed,
                      ]}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.cosmeticSection}>
                <Text style={styles.paintLabel}>GÖVDE DESENİ · SATIN AL VEYA UYGULA</Text>
                <View style={styles.cosmeticRow}>
                  {GARAGE_VINYLS.map((vinyl) => {
                    const owned = progress?.ownedVinylIds.includes(vinyl.id) ?? false;
                    const active = selection.vinylId === vinyl.id;
                    return (
                      <Pressable
                        key={vinyl.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        disabled={!unlocked || previewVehicle.id !== selection.vehicleId || busy}
                        onPress={() => void selectCosmetic("vinyl", vinyl.id)}
                        style={({ pressed }) => [
                          styles.cosmeticOption,
                          active && styles.cosmeticOptionActive,
                          pressed && styles.buttonPressed,
                        ]}
                      >
                        <View style={[styles.cosmeticSwatch, { backgroundColor: vinyl.stripeColor ?? "#596273" }]} />
                        <Text numberOfLines={1} style={styles.cosmeticText}>
                          {owned ? vinyl.name : `${formatGold(vinyl.priceGold)} A`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.cosmeticSection}>
                <Text style={styles.paintLabel}>JANT · SATIN AL VEYA UYGULA</Text>
                <View style={styles.cosmeticRow}>
                  {GARAGE_RIMS.map((rim) => {
                    const owned = progress?.ownedRimIds.includes(rim.id) ?? false;
                    const active = selection.rimId === rim.id;
                    return (
                      <Pressable
                        key={rim.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        disabled={!unlocked || previewVehicle.id !== selection.vehicleId || busy}
                        onPress={() => void selectCosmetic("rim", rim.id)}
                        style={({ pressed }) => [
                          styles.cosmeticOption,
                          active && styles.cosmeticOptionActive,
                          pressed && styles.buttonPressed,
                        ]}
                      >
                        <View style={[styles.cosmeticSwatch, { backgroundColor: rim.color }]} />
                        <Text numberOfLines={1} style={styles.cosmeticText}>
                          {owned ? rim.name : `${formatGold(rim.priceGold)} A`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>
              <View style={styles.actionRow}>
                {unlocked ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      onPress={startDrive}
                      style={({ pressed }) => [styles.driveButton, pressed && styles.buttonPressed]}
                    >
                      <Text style={styles.driveButtonText}>BU ARAÇLA SÜR</Text>
                      <Text style={styles.driveArrow}>→</Text>
                    </Pressable>
                    {previewVehicle.id !== VEHICLES[0]!.id && (
                      <Pressable
                        accessibilityRole="button"
                        disabled={previewVehicle.id === selection.vehicleId || busy}
                        onPress={() => void sellPreviewVehicle()}
                        style={({ pressed }) => [
                          styles.sellButton,
                          (previewVehicle.id === selection.vehicleId || busy) && styles.disabledButton,
                          pressed && styles.buttonPressed,
                        ]}
                      >
                        <Text style={styles.sellButtonText}>SAT · {formatGold(Math.floor(previewVehicle.priceGold * 0.55))} A</Text>
                      </Pressable>
                    )}
                  </>
                ) : canBuyVehicle(previewVehicle) ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={!progress || busy}
                    onPress={() => void buyPreviewVehicle()}
                    style={({ pressed }) => [
                      styles.driveButton,
                      (!progress || busy) && styles.driveButtonDisabled,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Text style={[styles.driveButtonText, (!progress || busy) && styles.disabledButtonText]}>
                      {busy ? "İŞLENİYOR" : `SATIN AL · ${formatGold(previewVehicle.priceGold)} ALTIN`}
                    </Text>
                  </Pressable>
                ) : (
                  <View style={styles.lockNotice}>
                    <Text style={styles.sellButtonText}>{previewVehicle.unlockStars} YILDIZ GEREKİYOR</Text>
                  </View>
                )}
              </View>
            </>
          ) : (
            <>
              <View style={styles.upgradeHeading}>
                <View>
                  <Text style={styles.vehicleClass}>SEÇİLİ ARAÇ</Text>
                  <Text style={styles.vehicleTitle}>{previewVehicle.name}</Text>
                </View>
                <Text style={styles.goldValue}>{formatGold(progress?.gold ?? 0)} A</Text>
              </View>
              <View style={styles.upgradeGrid}>
                {VEHICLE_UPGRADES.map((upgrade) => {
                  const level =
                    progress?.upgradesByVehicleId[previewVehicle.id]?.[upgrade.id] ?? 0;
                  const owned = isOwned(previewVehicle);
                  const maxed = level >= MAX_VEHICLE_UPGRADE_LEVEL;
                  const cost = maxed ? 0 : getVehicleUpgradeCost(upgrade.id, level);
                  return (
                    <View key={upgrade.id} style={styles.upgradeCard}>
                      <View style={styles.upgradeCardHeader}>
                        <Text style={styles.upgradeName}>{upgrade.name}</Text>
                        <Text style={styles.upgradeLevel}>{level}/{MAX_VEHICLE_UPGRADE_LEVEL}</Text>
                      </View>
                      <Text numberOfLines={1} style={styles.upgradeDescription}>{upgrade.description}</Text>
                      <View style={styles.levelTrack}>
                        <View style={[styles.levelFill, { width: `${(level / MAX_VEHICLE_UPGRADE_LEVEL) * 100}%` }]} />
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        disabled={!owned || maxed || busy}
                        onPress={() => void upgradePreviewVehicle(upgrade.id)}
                        style={({ pressed }) => [
                          styles.upgradeButton,
                          (!owned || maxed || busy) && styles.disabledButton,
                          pressed && styles.buttonPressed,
                        ]}
                      >
                        <Text style={styles.upgradeButtonText}>
                          {!owned ? "ÖNCE SATIN AL" : maxed ? "TAM SEVİYE" : `${formatGold(cost)} ALTIN`}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
              <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function StatBar({ label, value, text }: { label: string; value: number; text: string }) {
  return (
    <View style={styles.stat}>
      <View style={styles.statHeader}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statValue}>{text}</Text>
      </View>
      <View style={styles.statTrack}>
        <View style={[styles.statFill, { width: `${Math.max(0, Math.min(value, 1)) * 100}%` }]} />
      </View>
    </View>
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
  starBadge: {
    alignItems: "center",
    backgroundColor: "rgba(216,170,85,0.12)",
    borderColor: "rgba(216,170,85,0.35)",
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 68,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  starLabel: {
    color: palette.muted,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  starValue: {
    color: palette.goldLight,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 2,
  },
  headerBadges: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  goldBadge: {
    alignItems: "center",
    backgroundColor: "rgba(216,170,85,0.16)",
    borderColor: "rgba(216,170,85,0.48)",
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 74,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  goldValue: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "900",
    marginTop: 2,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    gap: 14,
    marginTop: 12,
    minHeight: 0,
  },
  vehicleList: {
    gap: 6,
    paddingBottom: 12,
    width: 250,
  },
  vehicleRow: {
    alignItems: "center",
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 46,
    paddingHorizontal: 8,
  },
  vehicleRowActive: {
    backgroundColor: "#FFF8E9",
    borderColor: palette.gold,
  },
  vehicleSwatch: {
    borderColor: "#C9C2B5",
    borderRadius: 5,
    borderWidth: 1,
    height: 26,
    width: 26,
  },
  vehicleRowCopy: {
    flex: 1,
    marginLeft: 9,
  },
  vehicleName: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "800",
  },
  vehicleMeta: {
    color: palette.muted,
    fontSize: 6,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 3,
  },
  vehicleState: {
    color: "#80C99B",
    fontSize: 7,
    fontWeight: "900",
  },
  lockedState: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
  },
  previewPanel: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 18,
    borderWidth: 1,
    elevation: 3,
    flex: 1,
    minWidth: 0,
    padding: 16,
  },
  panelContent: {
    gap: 8,
    paddingBottom: 12,
  },
  panelTabs: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 4,
  },
  panelTab: {
    alignItems: "center",
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  panelTabActive: {
    backgroundColor: "#FFF5DF",
    borderColor: "#D8B76F",
  },
  panelTabText: {
    color: palette.muted,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1,
  },
  panelTabTextActive: {
    color: palette.goldLight,
  },
  previewHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  vehicleClass: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  vehicleTitle: {
    color: palette.cream,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 4,
  },
  speedCap: {
    color: palette.goldLight,
    fontSize: 10,
    fontWeight: "900",
  },
  carPreview: {
    alignItems: "center",
    backgroundColor: "#F1E9D9",
    borderColor: "#E2D7C4",
    borderRadius: 15,
    borderWidth: 1,
    height: 154,
    justifyContent: "center",
    marginTop: 10,
    overflow: "hidden",
  },
  rotationControls: {
    alignItems: "center",
    bottom: 7,
    flexDirection: "row",
    gap: 10,
    position: "absolute",
    right: 8,
  },
  rotateButton: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.94)",
    borderColor: "#D8C28F",
    borderRadius: 15,
    borderWidth: 1,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  rotateText: {
    color: palette.goldLight,
    fontSize: 17,
    fontWeight: "900",
    lineHeight: 20,
  },
  rotateHint: {
    color: palette.cream,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1,
  },
  description: {
    color: "#53616B",
    fontSize: 9,
    lineHeight: 15,
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  stat: {
    minWidth: "30%",
    flexGrow: 1,
  },
  statHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statLabel: {
    color: palette.muted,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1,
  },
  statValue: {
    color: palette.cream,
    fontSize: 7,
    fontWeight: "800",
  },
  statTrack: {
    backgroundColor: "#E6E1D6",
    borderRadius: 3,
    height: 4,
    marginTop: 4,
    overflow: "hidden",
  },
  statFill: {
    backgroundColor: palette.gold,
    borderRadius: 3,
    height: "100%",
  },
  paintSection: {
    marginTop: 12,
  },
  paintLabel: {
    color: palette.muted,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  paintRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 7,
  },
  cosmeticSection: {
    marginTop: 3,
  },
  cosmeticRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  cosmeticOption: {
    alignItems: "center",
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 26,
    paddingHorizontal: 6,
    width: "23.5%",
  },
  cosmeticOptionActive: {
    backgroundColor: "#FFF5DF",
    borderColor: "#D8B76F",
  },
  cosmeticSwatch: {
    borderColor: "#C9C2B5",
    borderRadius: 5,
    borderWidth: 1,
    height: 12,
    width: 12,
  },
  cosmeticText: {
    color: palette.cream,
    flex: 1,
    fontSize: 6,
    fontWeight: "800",
  },
  paintOption: {
    borderColor: "#C9C2B5",
    borderRadius: 7,
    borderWidth: 1,
    height: 23,
    width: 23,
  },
  paintOptionActive: {
    borderColor: "#FFF1D5",
    borderWidth: 2,
    transform: [{ scale: 1.08 }],
  },
  paintDisabled: {
    opacity: 0.42,
  },
  notice: {
    color: palette.muted,
    fontSize: 7,
    marginTop: 8,
  },
  driveButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: palette.red,
    borderColor: "#E25A50",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
    marginTop: 8,
    minHeight: 38,
    paddingHorizontal: 14,
  },
  driveButtonDisabled: {
    backgroundColor: "#D8D4CC",
    borderColor: "#C5BFB3",
  },
  driveButtonText: {
    color: "#FFF3DC",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  disabledButtonText: {
    color: "#59656E",
  },
  driveArrow: {
    color: palette.goldLight,
    fontSize: 16,
    fontWeight: "700",
  },
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  sellButton: {
    alignItems: "center",
    backgroundColor: "rgba(216,170,85,0.1)",
    borderColor: "rgba(216,170,85,0.38)",
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12,
  },
  sellButtonText: {
    color: palette.goldLight,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  disabledButton: {
    opacity: 0.4,
  },
  lockNotice: {
    alignItems: "center",
    backgroundColor: palette.panelRaised,
    borderColor: palette.line,
    borderRadius: 9,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  upgradeHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 6,
  },
  upgradeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  upgradeCard: {
    backgroundColor: palette.panel,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 104,
    padding: 8,
    width: "31%",
  },
  upgradeCardHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
  },
  upgradeName: {
    color: palette.cream,
    flex: 1,
    fontSize: 8,
    fontWeight: "900",
  },
  upgradeLevel: {
    color: palette.goldLight,
    fontSize: 8,
    fontWeight: "900",
  },
  upgradeDescription: {
    color: palette.muted,
    fontSize: 6,
    marginTop: 4,
  },
  levelTrack: {
    backgroundColor: "#E6E1D6",
    borderRadius: 4,
    height: 4,
    marginTop: 7,
    overflow: "hidden",
  },
  levelFill: {
    backgroundColor: palette.gold,
    borderRadius: 4,
    height: "100%",
  },
  upgradeButton: {
    alignItems: "center",
    backgroundColor: "#FFF5DF",
    borderColor: "#E1C782",
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 7,
    minHeight: 24,
    paddingHorizontal: 4,
  },
  upgradeButtonText: {
    color: palette.goldLight,
    fontSize: 6,
    fontWeight: "900",
    textAlign: "center",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
});
