import { StyleSheet, View } from "react-native";
import { palette } from "../constants/palette";

const skyline = [
  { left: "7%", width: 42, height: 58 },
  { left: "15%", width: 76, height: 87 },
  { left: "26%", width: 48, height: 68 },
  { left: "37%", width: 92, height: 104 },
  { left: "53%", width: 52, height: 74 },
  { left: "66%", width: 80, height: 90 },
  { left: "81%", width: 44, height: 64 },
];

export function GameScene() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.skyGlow} />
      <View style={styles.sun} />
      <View style={styles.bridgeDeck} />
      <View style={styles.horizon} />
      <View style={styles.floor} />
      {skyline.map((building, index) => (
        <View
          key={`${building.left}-${index}`}
          style={[
            styles.building,
            {
              bottom: "34%",
              height: building.height,
              left: building.left as `${number}%`,
              width: building.width,
            },
          ]}
        />
      ))}
      <View style={styles.grid} />
    </View>
  );
}

const styles = StyleSheet.create({
  skyGlow: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#B9D9EA",
  },
  sun: {
    alignSelf: "center",
    backgroundColor: "rgba(255, 218, 158, 0.42)",
    borderColor: "rgba(255, 233, 190, 0.76)",
    borderRadius: 120,
    borderWidth: 1,
    height: 240,
    position: "absolute",
    top: "12%",
    width: 240,
  },
  bridgeDeck: {
    backgroundColor: "#8FA7AA",
    height: 3,
    left: "7%",
    opacity: 0.7,
    position: "absolute",
    right: "7%",
    top: "58%",
  },
  building: {
    backgroundColor: "#657D83",
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    opacity: 0.9,
    position: "absolute",
  },
  horizon: {
    backgroundColor: "#A8B8B5",
    height: 1,
    left: 0,
    opacity: 0.7,
    position: "absolute",
    right: 0,
    top: "66%",
  },
  floor: {
    backgroundColor: "#D6C7A8",
    bottom: 0,
    height: "34%",
    left: 0,
    position: "absolute",
    right: 0,
  },
  grid: {
    ...StyleSheet.absoluteFill,
    borderColor: "rgba(117, 137, 132, 0.12)",
    borderTopWidth: 1,
    opacity: 0.8,
  },
});
