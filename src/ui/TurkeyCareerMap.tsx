import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Polygon, Polyline } from "react-native-svg";
import { palette } from "../constants/palette";
import { REGION_CATALOG } from "../data/regions";

type TurkeyCareerMapProps = {
  selectedRegionId: string;
  unlockedRegionIds: readonly string[];
  completedBossRegionIds: readonly string[];
  onSelectRegion: (regionId: string) => void;
};

const MAP_POINTS: Record<string, { x: number; y: number }> = {
  istanbul: { x: 15, y: 36 },
  cappadocia: { x: 53, y: 57 },
  aegean: { x: 23, y: 67 },
  pamukkale: { x: 31, y: 65 },
  "black-sea": { x: 54, y: 33 },
  "eastern-anatolia": { x: 79, y: 55 },
  southeast: { x: 69, y: 73 },
  ankara: { x: 47, y: 50 },
};

const COUNTRY_OUTLINE =
  "8,75 23,52 47,48 62,33 83,38 104,29 125,42 148,32 171,39 193,31 218,41 244,35 266,48 287,46 302,57 324,55 340,70 362,76 389,95 379,111 359,113 343,128 319,126 298,139 274,137 249,152 222,145 199,159 176,151 151,158 130,145 108,150 91,134 72,132 61,120 43,117 31,103 16,100";

const ROUTE_LINE = Object.values(MAP_POINTS)
  .map(({ x, y }) => `${(x * 4).toFixed(0)},${(y * 2.1).toFixed(0)}`)
  .join(" ");

export function TurkeyCareerMap({
  selectedRegionId,
  unlockedRegionIds,
  completedBossRegionIds,
  onSelectRegion,
}: TurkeyCareerMapProps) {
  return (
    <View style={styles.mapFrame}>
      <Svg
        accessibilityLabel="Türkiye kariyer haritası"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 400 210"
      >
        <Path d="M0 0H400V210H0Z" fill="#0A1320" />
        <Polygon
          points={COUNTRY_OUTLINE}
          fill="#152539"
          stroke="#49627B"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <Path
          d="M22 82 C75 54 109 105 155 94 S225 68 270 87 S330 104 379 97"
          fill="none"
          stroke="#31485F"
          strokeWidth={1}
          strokeDasharray="3 5"
        />
        <Polyline
          points={ROUTE_LINE}
          fill="none"
          stroke="#D8AA55"
          strokeWidth={2.2}
          strokeOpacity={0.72}
          strokeDasharray="5 5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {Object.entries(MAP_POINTS).map(([regionId, point]) => {
          const region = REGION_CATALOG.find((item) => item.id === regionId);
          return region ? (
            <Circle
              key={`glow-${regionId}`}
              cx={point.x * 4}
              cy={point.y * 2.1}
              r={regionId === selectedRegionId ? 11 : 7}
              fill={regionId === selectedRegionId ? "#D8AA55" : "#7591A5"}
              fillOpacity={regionId === selectedRegionId ? 0.2 : 0.1}
            />
          ) : null;
        })}
      </Svg>

      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {REGION_CATALOG.map((region, index) => {
          const point = MAP_POINTS[region.id];
          if (!point) return null;
          const unlocked = unlockedRegionIds.includes(region.id);
          const completed = completedBossRegionIds.includes(region.id);
          const selected = selectedRegionId === region.id;
          const accent = completed
            ? palette.green
            : unlocked
              ? region.accentColor
              : "#708095";
          return (
            <Pressable
              key={region.id}
              accessibilityRole="button"
              accessibilityLabel={`${region.name}, ${completed ? "tamamlandı" : unlocked ? "açık" : "kilitli"}`}
              accessibilityState={{ selected }}
              onPress={() => onSelectRegion(region.id)}
              style={[
                styles.pin,
                {
                  left: `${point.x}%`,
                  top: `${point.y}%`,
                  backgroundColor: selected ? accent : "#0D1625",
                  borderColor: accent,
                  transform: [{ translateX: -15 }, { translateY: -15 }],
                },
              ]}
            >
              <Text style={[styles.pinText, selected && styles.pinTextSelected]}>
                {completed ? "✓" : unlocked ? String(index + 1).padStart(2, "0") : "·"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.mapLabel}>
        <Text style={styles.mapLabelOverline}>ANADOLU TURU</Text>
        <Text style={styles.mapLabelTitle}>8 BÖLGE · 8 PATRON</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapFrame: {
    aspectRatio: 1.58,
    backgroundColor: "#0A1320",
    borderColor: palette.line,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    width: "100%",
  },
  pin: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1.5,
    height: 30,
    justifyContent: "center",
    position: "absolute",
    width: 30,
  },
  pinText: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: "900",
  },
  pinTextSelected: {
    color: "#07101A",
  },
  mapLabel: {
    backgroundColor: "rgba(8, 13, 24, 0.86)",
    borderColor: "rgba(242, 210, 139, 0.22)",
    borderRadius: 9,
    borderWidth: 1,
    bottom: 11,
    left: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
    position: "absolute",
  },
  mapLabelOverline: {
    color: palette.gold,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  mapLabelTitle: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginTop: 3,
  },
});
