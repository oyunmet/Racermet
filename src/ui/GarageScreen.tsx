import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useRouter } from "expo-router";
import { GARAGE_PAINTS, getVehicleById, getVehicleSpeedKmh, VEHICLES } from "../data/vehicles";
import type { VehicleProfile } from "../data/vehicles";
import { palette } from "../constants/palette";
import {
  loadCareerStars,
  loadDuelVehicleUnlocks,
  loadGarageSelection,
  saveGarageSelection,
} from "../store/garage";

export function GarageScreen() {
  const router = useRouter();
  const [selection, setSelection] = useState({
    vehicleId: VEHICLES[0]!.id,
    color: VEHICLES[0]!.color,
  });
  const [previewId, setPreviewId] = useState(VEHICLES[0]!.id);
  const [careerStars, setCareerStars] = useState(0);
  const [duelUnlocks, setDuelUnlocks] = useState<string[]>([]);
  const [notice, setNotice] = useState("Araçlar ve renk seçenekleri cihazında saklanır.");

  useEffect(() => {
    let active = true;
    Promise.all([loadGarageSelection(), loadCareerStars(), loadDuelVehicleUnlocks()])
      .then(([savedSelection, stars, rewards]) => {
        if (!active) return;
        setSelection(savedSelection);
        setPreviewId(savedSelection.vehicleId);
        setCareerStars(stars);
        setDuelUnlocks(rewards);
      })
      .catch(() => {
        if (active) setNotice("Garaj kaydı okunamadı; başlangıç aracı gösteriliyor.");
      });
    return () => {
      active = false;
    };
  }, []);

  const previewVehicle = useMemo(() => getVehicleById(previewId), [previewId]);
  const selectedVehicle = getVehicleById(selection.vehicleId);
  const isUnlocked = (vehicle: VehicleProfile) =>
    careerStars >= vehicle.unlockStars || duelUnlocks.includes(vehicle.id);
  const unlocked = isUnlocked(previewVehicle);
  const visibleColor =
    previewVehicle.id === selection.vehicleId ? selection.color : previewVehicle.color;

  const selectVehicle = async (vehicle: VehicleProfile) => {
    setPreviewId(vehicle.id);
    if (!isUnlocked(vehicle)) {
      setNotice(`${vehicle.name}, ${vehicle.unlockStars} yıldızla açılır.`);
      return;
    }

    const nextSelection = { vehicleId: vehicle.id, color: vehicle.color };
    try {
      await saveGarageSelection(nextSelection);
      setSelection(nextSelection);
      setNotice(`${vehicle.name} seçildi.`);
    } catch {
      setNotice("Araç seçimi kaydedilemedi. Depolama alanını kontrol et.");
    }
  };

  const selectPaint = async (color: string) => {
    if (!unlocked || previewVehicle.id !== selection.vehicleId) return;
    const nextSelection = { ...selection, color };
    try {
      await saveGarageSelection(nextSelection);
      setSelection(nextSelection);
      setNotice("Boya seçimi kaydedildi.");
    } catch {
      setNotice("Boya seçimi kaydedilemedi. Depolama alanını kontrol et.");
    }
  };

  const startDrive = () => {
    router.push({
      pathname: "/drive",
      params: { vehicleId: selection.vehicleId, vehicleColor: selection.color },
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
          <Text style={styles.eyebrow}>TULPAR KUPASI</Text>
          <Text style={styles.title}>GARAJ</Text>
        </View>
        <View style={styles.starBadge}>
          <Text style={styles.starLabel}>YILDIZ</Text>
          <Text style={styles.starValue}>{careerStars}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <ScrollView
          contentContainerStyle={styles.vehicleList}
          showsVerticalScrollIndicator={false}
        >
          {VEHICLES.map((vehicle) => {
            const vehicleUnlocked = isUnlocked(vehicle);
            const isPreviewed = previewVehicle.id === vehicle.id;
            return (
              <Pressable
                key={vehicle.id}
                accessibilityRole="button"
                accessibilityLabel={`${vehicle.name}${vehicleUnlocked ? "" : ", kilitli"}`}
                onPress={() => void selectVehicle(vehicle)}
                style={[
                  styles.vehicleRow,
                  isPreviewed && styles.vehicleRowActive,
                ]}
              >
                <View style={[styles.vehicleSwatch, { backgroundColor: vehicle.color }]} />
                <View style={styles.vehicleRowCopy}>
                  <Text numberOfLines={1} style={styles.vehicleName}>{vehicle.name}</Text>
                  <Text style={styles.vehicleMeta}>{vehicle.vehicleClass} SINIFI</Text>
                </View>
                <Text style={vehicleUnlocked ? styles.vehicleState : styles.lockedState}>
                  {duelUnlocks.includes(vehicle.id) &&
                  careerStars < vehicle.unlockStars
                    ? "DÜELLO"
                    : vehicleUnlocked
                      ? "AÇIK"
                      : `${vehicle.unlockStars}★`}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.previewPanel}>
          <View style={styles.previewHeading}>
            <View>
              <Text style={styles.vehicleClass}>
                {previewVehicle.vehicleClass.toUpperCase()} SINIFI · {previewVehicle.drivetrain.toUpperCase()}
              </Text>
              <Text style={styles.vehicleTitle}>{previewVehicle.name}</Text>
            </View>
            <Text style={styles.speedCap}>{getVehicleSpeedKmh(previewVehicle)} KM/SA</Text>
          </View>

          <View style={styles.carPreview}>
            <View style={styles.previewGlow} />
            <Svg width="100%" height="100%" viewBox="0 0 420 150" preserveAspectRatio="xMidYMid meet">
              <Path
                d="M57 101 73 76q5-9 17-12l64-10 39-32q8-7 20-7h65q13 0 22 9l36 33 39 10q13 3 17 15l8 19v14H57z"
                fill={visibleColor}
                stroke="#F5D8A1"
                strokeWidth="2"
              />
              <Path d="m166 64 33-34q4-4 12-4h24v38z" fill="#78A8B2" opacity=".85" />
              <Path d="M242 26h35q7 0 13 6l31 32h-79z" fill="#78A8B2" opacity=".85" />
              <Rect x="65" y="99" width="337" height="12" rx="5" fill={previewVehicle.secondaryColor} />
              <Rect x="70" y="82" width="20" height="7" rx="3" fill="#FFF0C9" />
              <Rect x="379" y="82" width="17" height="7" rx="3" fill="#E74A42" />
              <Circle cx="128" cy="108" r="24" fill="#121820" stroke="#B7C2CD" strokeWidth="4" />
              <Circle cx="128" cy="108" r="9" fill="#D8AA55" />
              <Circle cx="337" cy="108" r="24" fill="#121820" stroke="#B7C2CD" strokeWidth="4" />
              <Circle cx="337" cy="108" r="9" fill="#D8AA55" />
            </Svg>
          </View>

          <Text style={styles.description}>{previewVehicle.description}</Text>
          <View style={styles.statsGrid}>
            <StatBar label="HIZ" value={previewVehicle.maxSpeedMps / 64} text={`${getVehicleSpeedKmh(previewVehicle)}`} />
            <StatBar label="İVMELENME" value={previewVehicle.accelerationMultiplier / 1.3} text={`${Math.round(previewVehicle.accelerationMultiplier * 100)}%`} />
            <StatBar label="FREN" value={previewVehicle.brakingMultiplier / 1.2} text={`${Math.round(previewVehicle.brakingMultiplier * 100)}%`} />
            <StatBar label="TUTUŞ" value={previewVehicle.gripMultiplier / 1.28} text={`${Math.round(previewVehicle.gripMultiplier * 100)}%`} />
            <StatBar label="NİTRO" value={previewVehicle.nitroMultiplier / 1.25} text={`${Math.round(previewVehicle.nitroMultiplier * 100)}%`} />
          </View>

          <View style={styles.paintSection}>
            <Text style={styles.paintLabel}>BOYA · {selectedVehicle.id === previewVehicle.id ? "SEÇİLİ ARAÇ" : "ÖNİZLEME"}</Text>
            <View style={styles.paintRow}>
              {GARAGE_PAINTS.map((color) => (
                <Pressable
                  key={color}
                  accessibilityRole="button"
                  accessibilityLabel={`Boya rengi ${color}`}
                  disabled={!unlocked || previewVehicle.id !== selection.vehicleId}
                  onPress={() => void selectPaint(color)}
                  style={[
                    styles.paintOption,
                    { backgroundColor: color },
                    visibleColor === color && styles.paintOptionActive,
                    (!unlocked || previewVehicle.id !== selection.vehicleId) && styles.paintDisabled,
                  ]}
                />
              ))}
            </View>
          </View>

          <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={!isUnlocked(selectedVehicle)}
            onPress={startDrive}
            style={[
              styles.driveButton,
              !isUnlocked(selectedVehicle) && styles.driveButtonDisabled,
            ]}
          >
            <Text style={styles.driveButtonText}>
              {!isUnlocked(selectedVehicle) ? "ARAÇ KİLİTLİ" : "BU ARAÇLA SÜR"}
            </Text>
            <Text style={styles.driveArrow}>→</Text>
          </Pressable>
        </View>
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
    backgroundColor: "rgba(255,255,255,0.035)",
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 46,
    paddingHorizontal: 8,
  },
  vehicleRowActive: {
    backgroundColor: "rgba(216,170,85,0.1)",
    borderColor: "rgba(216,170,85,0.55)",
  },
  vehicleSwatch: {
    borderColor: "rgba(255,255,255,0.35)",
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
    backgroundColor: "rgba(13,22,37,0.88)",
    borderColor: "rgba(216,170,85,0.28)",
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    minWidth: 0,
    padding: 16,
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
    backgroundColor: "#111C2B",
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 12,
    borderWidth: 1,
    height: 144,
    justifyContent: "center",
    marginTop: 10,
    overflow: "hidden",
  },
  previewGlow: {
    backgroundColor: "rgba(216,170,85,0.1)",
    borderRadius: 100,
    height: 120,
    position: "absolute",
    width: "70%",
  },
  description: {
    color: "#C4CED9",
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
    backgroundColor: "rgba(255,255,255,0.1)",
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
  paintOption: {
    borderColor: "rgba(255,255,255,0.3)",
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
    backgroundColor: "#414751",
    borderColor: "#5B636F",
  },
  driveButtonText: {
    color: "#FFF3DC",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  driveArrow: {
    color: palette.goldLight,
    fontSize: 16,
    fontWeight: "700",
  },
});
