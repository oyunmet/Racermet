import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";

type AnalogSpeedometerProps = {
  speedKmh: number;
  maxKmh: number;
};

export function AnalogSpeedometer({ speedKmh, maxKmh }: AnalogSpeedometerProps) {
  const ratio = Math.min(1, Math.max(0, speedKmh / maxKmh));
  const angle = Math.PI * (1 - ratio);
  const needleX = 30 + Math.cos(angle) * 16;
  const needleY = 34 - Math.sin(angle) * 16;
  const arcLength = 22 * Math.PI;

  return (
    <View style={styles.gauge} accessibilityLabel={`Analog hız göstergesi ${speedKmh} kilometre saat`}>
      <Svg width={60} height={44} viewBox="0 0 60 44">
        <Path
          d="M8 34 A22 22 0 0 0 52 34"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d="M8 34 A22 22 0 0 0 52 34"
          fill="none"
          stroke="#D8AA55"
          strokeWidth={4}
          strokeDasharray={`${ratio * arcLength} ${arcLength}`}
          strokeLinecap="round"
        />
        <Line x1="8" y1="34" x2="12" y2="34" stroke="#AEB7C2" strokeWidth={1.5} />
        <Line x1="48" y1="34" x2="52" y2="34" stroke="#AEB7C2" strokeWidth={1.5} />
        <Line x1="30" y1="34" x2={needleX} y2={needleY} stroke="#FFF1D5" strokeWidth={1.5} />
        <Circle cx="30" cy="34" r="2.6" fill="#FFF1D5" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  gauge: {
    height: 44,
    justifyContent: "center",
    width: 60,
  },
});
