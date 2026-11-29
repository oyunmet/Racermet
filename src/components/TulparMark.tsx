import Svg, { Circle, Path } from "react-native-svg";
import { palette } from "../constants/palette";

type TulparMarkProps = {
  size?: number;
};

export function TulparMark({ size = 72 }: TulparMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" accessibilityLabel="TULPAR kanatlı at amblemi">
      <Circle cx="256" cy="256" r="218" fill={palette.deepNavy} stroke={palette.line} strokeWidth="8" />
      <Path
        d="M92 291c58-14 102-45 137-88-5 31-21 59-46 83 38-10 74-33 108-69-4 28-16 52-38 73 35-8 69-24 102-51-17 29-38 51-65 67 42-3 77-17 112-44-16 38-48 64-95 79-53 17-124 17-215 5Z"
        fill={palette.gold}
      />
      <Path
        d="M203 205c8-30 3-56-17-81 39 14 62 40 69 76l-52 5Zm43 5c24-35 54-53 91-55-24 21-39 46-46 76l-45-21Z"
        fill={palette.goldLight}
      />
      <Path
        d="M153 312c-26 19-48 42-67 69 45-9 82-25 111-48m136-1c31 13 58 32 82 57-48-3-88-14-119-34"
        fill="none"
        stroke={palette.cream}
        strokeLinecap="round"
        strokeWidth="8"
      />
      <Path d="M212 271c19 3 39 2 61-2" fill="none" stroke={palette.red} strokeLinecap="round" strokeWidth="7" />
    </Svg>
  );
}
