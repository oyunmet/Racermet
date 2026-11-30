import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { VehicleProfile } from "../data/vehicles";
import { GARAGE_RIMS, GARAGE_VINYLS } from "../data/vehicles";

export function GarageVehiclePreview({
  vehicle,
  rotation,
}: {
  vehicle: VehicleProfile;
  rotation: number;
}) {
  const widthScale = Math.max(0.18, Math.abs(Math.cos(rotation)));
  const mirrored = Math.cos(rotation) < 0;
  const vinyl = GARAGE_VINYLS.find((item) => item.id === vehicle.vinylId) ?? GARAGE_VINYLS[0]!;
  const rim = GARAGE_RIMS.find((item) => item.id === vehicle.rimId) ?? GARAGE_RIMS[0]!;
  return (
    <View pointerEvents="none" style={styles.preview}>
      <View style={styles.floorGlow} />
      <Svg width="100%" height="100%" viewBox="0 0 420 150" preserveAspectRatio="xMidYMid meet">
        <g transform={`translate(210 0) scale(${widthScale} 1) translate(-210 0)${mirrored ? " translate(420 0) scale(-1 1)" : ""}`}>
          <Path
            d="M57 101 73 76q5-9 17-12l64-10 39-32q8-7 20-7h65q13 0 22 9l36 33 39 10q13 3 17 15l8 19v14H57z"
            fill={vehicle.color}
            stroke="#F5D8A1"
            strokeWidth="2"
          />
          <Path d="m166 64 33-34q4-4 12-4h24v38z" fill="#78A8B2" opacity=".85" />
          <Path d="M242 26h35q7 0 13 6l31 32h-79z" fill="#78A8B2" opacity=".85" />
          {vinyl.stripeColor && (
            <>
              <Rect x="206" y="28" width="10" height="70" rx="3" fill={vinyl.stripeColor} />
              <Rect x="222" y="28" width="7" height="70" rx="3" fill={vinyl.stripeColor} opacity=".8" />
            </>
          )}
          <Rect x="65" y="99" width="337" height="12" rx="5" fill={vehicle.secondaryColor} />
          <Rect x="70" y="82" width="20" height="7" rx="3" fill="#FFF0C9" />
          <Rect x="379" y="82" width="17" height="7" rx="3" fill="#E74A42" />
          <Circle cx="128" cy="108" r="24" fill="#121820" stroke={rim.color} strokeWidth="4" />
          <Circle cx="128" cy="108" r="9" fill={rim.color} />
          <Circle cx="337" cy="108" r="24" fill="#121820" stroke={rim.color} strokeWidth="4" />
          <Circle cx="337" cy="108" r="9" fill={rim.color} />
        </g>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  floorGlow: {
    backgroundColor: "rgba(216,170,85,0.11)",
    borderRadius: 200,
    height: 100,
    position: "absolute",
    width: "70%",
  },
});
