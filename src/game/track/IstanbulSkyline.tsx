import { useMemo } from "react";
import type { SplineTrack } from "./splineTrack";
import { getTracksideAnchor } from "./tracksideLayout";

type IstanbulSkylineProps = {
  track: SplineTrack;
  accentColor: string;
  night: boolean;
};

const SKYLINE_BUILDINGS = [
  { x: -54, width: 12, height: 12, depth: 8 },
  { x: -40, width: 10, height: 20, depth: 9 },
  { x: -27, width: 13, height: 15, depth: 10 },
  { x: 27, width: 12, height: 17, depth: 9 },
  { x: 41, width: 10, height: 23, depth: 8 },
  { x: 55, width: 13, height: 14, depth: 10 },
];

function Minaret({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 8.5, 0]} castShadow>
        <cylinderGeometry args={[0.27, 0.55, 17, 8]} />
        <meshStandardMaterial color="#A59B83" roughness={0.84} />
      </mesh>
      <mesh position={[0, 6.1, 0]}>
        <cylinderGeometry args={[0.68, 0.68, 0.22, 10]} />
        <meshStandardMaterial color="#C1A66E" metalness={0.2} roughness={0.66} />
      </mesh>
      <mesh position={[0, 17.4, 0]}>
        <coneGeometry args={[0.48, 1.7, 8]} />
        <meshStandardMaterial color="#66747C" metalness={0.2} roughness={0.52} />
      </mesh>
    </group>
  );
}

export function IstanbulSkyline({
  track,
  accentColor,
  night,
}: IstanbulSkylineProps) {
  const anchor = useMemo(
    () => getTracksideAnchor(
      track,
      track.length * 0.035,
      -1,
      track.roadWidth / 2 + 34,
      -1.2,
    ),
    [track],
  );

  return (
    <group
      position={[anchor.x, anchor.y, anchor.z]}
      rotation={[0, anchor.heading, 0]}
    >
      {SKYLINE_BUILDINGS.map((building, index) => (
        <group key={`skyline-building-${index}`}>
          <mesh position={[building.x, building.height / 2, -19]} castShadow>
            <boxGeometry args={[building.width, building.height, building.depth]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? "#46515A" : "#59616A"}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[building.x, building.height + 0.18, -19]}>
            <boxGeometry args={[building.width * 0.88, 0.36, building.depth * 0.86]} />
            <meshStandardMaterial color="#AA936A" roughness={0.78} />
          </mesh>
          <mesh position={[building.x, building.height * 0.58, -19 + building.depth / 2 + 0.03]}>
            <boxGeometry args={[building.width * 0.42, 0.16, 0.035]} />
            <meshStandardMaterial
              color={night ? "#F4D38B" : "#BAC7C6"}
              emissive="#E7B95E"
              emissiveIntensity={night ? 1.1 : 0.05}
              roughness={0.35}
            />
          </mesh>
        </group>
      ))}

      <group position={[0, 0, 5]}>
        <mesh position={[0, 4.2, 0]} castShadow>
          <boxGeometry args={[18, 8.4, 13]} />
          <meshStandardMaterial color="#C6B99D" roughness={0.88} />
        </mesh>
        <mesh position={[0, 8.35, 0]}>
          <cylinderGeometry args={[4.5, 4.5, 0.8, 14]} />
          <meshStandardMaterial color="#B9AA8B" roughness={0.82} />
        </mesh>
        <mesh position={[0, 8.7, 0]}>
          <sphereGeometry args={[4.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#78858A" metalness={0.16} roughness={0.54} />
        </mesh>
        <mesh position={[0, 13.2, 0]}>
          <coneGeometry args={[0.5, 1.5, 8]} />
          <meshStandardMaterial color={accentColor} metalness={0.3} roughness={0.48} />
        </mesh>
        <Minaret x={-11} z={-3} />
        <Minaret x={11} z={-3} />
      </group>

      <group position={[37, 0, 2]}>
        <mesh position={[0, 10, 0]} castShadow>
          <cylinderGeometry args={[4.2, 5.2, 20, 12]} />
          <meshStandardMaterial color="#958A76" roughness={0.82} />
        </mesh>
        <mesh position={[0, 20.3, 0]}>
          <coneGeometry args={[5, 2.6, 12]} />
          <meshStandardMaterial color="#4D5A62" metalness={0.22} roughness={0.52} />
        </mesh>
        <mesh position={[0, 9, 0]}>
          <cylinderGeometry args={[5.5, 5.5, 0.45, 12]} />
          <meshStandardMaterial color="#B39C6D" metalness={0.24} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}
