import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { GraphicsQualityTier } from "../performanceQuality";
import { createPixelTextGeometry } from "./textGeometry";
import type { SplineTrack } from "./splineTrack";
import {
  createBillboardAnchors,
  createDistanceBoardAnchors,
  createGrandstandAnchors,
  createSpectatorPlacements,
  createTireBarrierAnchors,
  createTrafficSignAnchors,
  getTracksideAnchor,
} from "./tracksideLayout";
import { IstanbulSkyline } from "./IstanbulSkyline";
import { FreeRoadsideAssets } from "./FreeRoadsideAssets";

type TracksideDetailsProps = {
  track: SplineTrack;
  quality: GraphicsQualityTier;
  coastal: boolean;
  istanbul: boolean;
  showFreeAssets?: boolean;
  night: boolean;
  accentColor: string;
};

const CROWD_COLORS = ["#D65D49", "#D8B358", "#477C91", "#E0D6C0", "#6E8057", "#934F68"];

function getRoadFacingYaw(heading: number, side: -1 | 1) {
  return heading - side * Math.PI / 2;
}

export function TracksideDetails({
  track,
  quality,
  coastal,
  istanbul,
  showFreeAssets = false,
  night,
  accentColor,
}: TracksideDetailsProps) {
  const people = useMemo(
    () => createSpectatorPlacements(track, quality),
    [quality, track],
  );
  const distanceBoards = useMemo(() => createDistanceBoardAnchors(track), [track]);
  const billboards = useMemo(() => createBillboardAnchors(track), [track]);
  const tireBarriers = useMemo(() => createTireBarrierAnchors(track), [track]);
  const trafficSigns = useMemo(() => createTrafficSignAnchors(track), [track]);
  const grandstands = useMemo(() => createGrandstandAnchors(track), [track]);
  const distanceLabels = useMemo(
    () => [300, 200, 100].map((meters) => createPixelTextGeometry(String(meters), 0.11)),
    [],
  );
  const speedLimitLabels = useMemo(
    () => [40, 60, 80].map((limit) => createPixelTextGeometry(String(limit), 0.07)),
    [],
  );
  const billboardLabel = useMemo(() => createPixelTextGeometry("TULPAR", 0.13), []);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const tires = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tireGeometry = useMemo(() => new THREE.TorusGeometry(0.45, 0.16, 7, 14), []);
  const crowdPalette = useMemo(
    () => CROWD_COLORS.map((color) => new THREE.Color(color)),
    [],
  );
  const skinTone = useMemo(() => new THREE.Color("#C89B78"), []);

  useEffect(() => {
    if (!bodies.current || !heads.current) return;
    people.forEach((person, index) => {
      const yaw = getRoadFacingYaw(person.heading, person.side);
      dummy.position.set(
        person.x,
        person.y + person.height * 0.34,
        person.z,
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(0.34, person.height * 0.68, 0.3);
      dummy.updateMatrix();
      bodies.current?.setMatrixAt(index, dummy.matrix);
      bodies.current?.setColorAt(
        index,
        crowdPalette[person.colorIndex] ?? crowdPalette[0]!,
      );

      dummy.position.set(
        person.x,
        person.y + person.height * 0.84,
        person.z,
      );
      dummy.scale.setScalar(0.2);
      dummy.updateMatrix();
      heads.current?.setMatrixAt(index, dummy.matrix);
      heads.current?.setColorAt(index, skinTone);
    });
    bodies.current.instanceMatrix.needsUpdate = true;
    heads.current.instanceMatrix.needsUpdate = true;
    if (bodies.current.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    if (heads.current.instanceColor) heads.current.instanceColor.needsUpdate = true;
  }, [crowdPalette, dummy, people, skinTone]);

  useEffect(() => {
    if (!tires.current) return;
    let instance = 0;
    tireBarriers.forEach((barrier) => {
      const yaw = getRoadFacingYaw(barrier.heading, barrier.side);
      for (let row = 0; row < 2; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          const localX = (column - 1) * 0.82;
          const offsetX = localX * Math.cos(yaw);
          const offsetZ = -localX * Math.sin(yaw);
          dummy.position.set(
            barrier.x + offsetX,
            barrier.y + 0.61 + row * 1.02,
            barrier.z + offsetZ,
          );
          dummy.rotation.set(0, yaw, 0);
          dummy.updateMatrix();
          tires.current?.setMatrixAt(instance, dummy.matrix);
          instance += 1;
        }
      }
    });
    tires.current.instanceMatrix.needsUpdate = true;
  }, [dummy, tireBarriers]);

  useEffect(
    () => () => {
      distanceLabels.forEach((geometry) => geometry.dispose());
      speedLimitLabels.forEach((geometry) => geometry.dispose());
      billboardLabel.dispose();
      tireGeometry.dispose();
    },
    [billboardLabel, distanceLabels, speedLimitLabels, tireGeometry],
  );

  const pitGarages = useMemo(() => {
    const lane = track.pitLane;
    if (!lane) return [];
    const middleDistance = (lane.startDistance + lane.endDistance) / 2;
    return [-1, 0, 1].map((index) => {
      const distance = middleDistance + index * 13;
      return getTracksideAnchor(
        track,
        distance,
        lane.side,
        lane.centerOffset + lane.width / 2 + 6.5,
        0,
      );
    });
  }, [track]);

  const shorePoints = useMemo(() => {
    if (!coastal) return [];
    return [0.18, 0.44, 0.72, 0.9].map((fraction, index) =>
      getTracksideAnchor(
        track,
        track.length * fraction,
        index % 2 === 0 ? -1 : 1,
        track.roadWidth / 2 + 28,
        0,
      ),
    );
  }, [coastal, track]);

  return (
    <group>
      {istanbul && (
        <IstanbulSkyline track={track} accentColor={accentColor} night={night} />
      )}
      {showFreeAssets && (istanbul || coastal) && (
        <FreeRoadsideAssets
          track={track}
          quality={quality}
          coastal={coastal}
          istanbul={istanbul}
        />
      )}
      <instancedMesh
        ref={bodies}
        args={[undefined, undefined, people.length]}
        castShadow={false}
      >
        <cylinderGeometry args={[0.5, 0.58, 1, 6]} />
        <meshStandardMaterial roughness={0.83} />
      </instancedMesh>
      <instancedMesh
        ref={heads}
        args={[undefined, undefined, people.length]}
        castShadow={false}
      >
        <sphereGeometry args={[1, 7, 5]} />
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
      <instancedMesh
        ref={tires}
        args={[tireGeometry, undefined, tireBarriers.length * 6]}
        castShadow={false}
        receiveShadow
      >
        <meshStandardMaterial color="#25282A" roughness={0.96} />
      </instancedMesh>

      {distanceBoards.map((anchor, index) => (
        <group
          key={`distance-${index}`}
          position={[anchor.x, anchor.y, anchor.z]}
          rotation={[0, getRoadFacingYaw(anchor.heading, anchor.side), 0]}
        >
          {[-0.79, 0.79].map((x) => (
            <mesh key={x} position={[x, 0.57, 0]}>
              <boxGeometry args={[0.13, 1.12, 0.13]} />
              <meshStandardMaterial color="#A8B1B4" metalness={0.7} roughness={0.36} />
            </mesh>
          ))}
          <mesh position={[0, 1.05, 0]}>
            <boxGeometry args={[2.05, 1.15, 0.16]} />
            <meshStandardMaterial color="#1F2D38" metalness={0.42} roughness={0.34} />
          </mesh>
          <mesh position={[0, 1.05, 0.09]}>
            <boxGeometry args={[1.82, 0.93, 0.025]} />
            <meshBasicMaterial color={index % 3 === 0 ? "#D3A74F" : "#E9E4D9"} />
          </mesh>
          <mesh
            geometry={distanceLabels[index % 3]}
            position={[0, 0.88, 0.11]}
          >
            <meshBasicMaterial color="#17242D" side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {billboards.map((anchor, index) => (
        <group
          key={`billboard-${index}`}
          position={[anchor.x, anchor.y, anchor.z]}
          rotation={[0, getRoadFacingYaw(anchor.heading, anchor.side), 0]}
        >
          {[-2.6, 2.6].map((x) => (
            <mesh key={x} position={[x, -1.38, 0]}>
              <boxGeometry args={[0.2, 3.1, 0.2]} />
              <meshStandardMaterial color="#69777B" metalness={0.62} roughness={0.4} />
            </mesh>
          ))}
          <mesh>
            <boxGeometry args={[6.3, 2.55, 0.3]} />
            <meshStandardMaterial color="#172936" metalness={0.42} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.17]}>
            <boxGeometry args={[5.86, 2.12, 0.035]} />
            <meshBasicMaterial color={index % 2 === 0 ? "#29404A" : "#453D32"} />
          </mesh>
          <mesh position={[0, 0, 0.205]} geometry={billboardLabel}>
            <meshBasicMaterial color="#F1D18B" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.84, 0.22]}>
            <boxGeometry args={[4.9, 0.07, 0.025]} />
            <meshBasicMaterial color={accentColor} />
          </mesh>
        </group>
      ))}

      {trafficSigns.map((anchor, index) => (
        <group
          key={`traffic-sign-${index}`}
          position={[anchor.x, anchor.y, anchor.z]}
          rotation={[0, getRoadFacingYaw(anchor.heading, anchor.side), 0]}
        >
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.055, 0.07, 2.1, 6]} />
            <meshStandardMaterial color="#657278" metalness={0.62} roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.67, 0.67, 0.14, 18]} />
            <meshStandardMaterial color="#C33D3D" roughness={0.58} />
          </mesh>
          <mesh position={[0, 2.38, -0.085]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.15, 18]} />
            <meshStandardMaterial color="#F2EFE6" roughness={0.64} />
          </mesh>
          <mesh
            geometry={speedLimitLabels[index % speedLimitLabels.length]}
            position={[0, 2.18, -0.17]}
          >
            <meshBasicMaterial color="#27333B" side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {grandstands.map((anchor, index) => (
        <group
          key={`grandstand-${index}`}
          position={[anchor.x, anchor.y, anchor.z]}
          rotation={[0, getRoadFacingYaw(anchor.heading, anchor.side), 0]}
        >
          <mesh position={[0, 0.25, 0.3]} receiveShadow>
            <boxGeometry args={[23, 0.5, 8]} />
            <meshStandardMaterial color="#69706D" roughness={0.91} />
          </mesh>
          {Array.from({ length: 4 }, (_, row) => (
            <mesh
              key={`grandstand-row-${row}`}
              position={[0, 0.72 + row * 0.58, -2.2 + row * 1.55]}
            >
              <boxGeometry args={[20 - row * 0.9, 0.42, 1.35]} />
              <meshStandardMaterial
                color={row % 2 === 0 ? "#7D8178" : "#606B6D"}
                roughness={0.88}
              />
            </mesh>
          ))}
          {[-10.8, 10.8].map((x) => (
            <mesh key={`grandstand-support-${x}`} position={[x, 1.55, 3.35]}>
              <boxGeometry args={[0.36, 3.1, 0.36]} />
              <meshStandardMaterial color="#50595B" metalness={0.3} roughness={0.72} />
            </mesh>
          ))}
          <mesh position={[0, 3.12, 3.35]}>
            <boxGeometry args={[22, 0.26, 0.36]} />
            <meshStandardMaterial color="#50595B" metalness={0.3} roughness={0.72} />
          </mesh>
        </group>
      ))}

      {pitGarages.map((garage, index) => (
        <group
          key={`pit-garage-${index}`}
          position={[garage.x, garage.y, garage.z]}
          rotation={[0, garage.heading, 0]}
        >
          <mesh position={[0, 2.4, 0]} castShadow>
            <boxGeometry args={[8.2, 4.8, 7.6]} />
            <meshStandardMaterial color={index % 2 === 0 ? "#59636A" : "#64615C"} roughness={0.8} />
          </mesh>
          <mesh position={[0, 4.95, 0]}>
            <boxGeometry args={[8.6, 0.3, 8]} />
            <meshStandardMaterial color={accentColor} metalness={0.28} roughness={0.42} />
          </mesh>
          <mesh position={[0, 1.8, -3.85]}>
            <boxGeometry args={[4.8, 3.2, 0.12]} />
            <meshStandardMaterial color="#28353C" metalness={0.16} roughness={0.54} />
          </mesh>
          <mesh position={[0, 3.55, -3.94]}>
            <boxGeometry args={[4.2, 0.2, 0.08]} />
            <meshBasicMaterial color="#E7C66D" />
          </mesh>
        </group>
      ))}

      {shorePoints.map((shore, index) => (
        <group
          key={`shore-${index}`}
          position={[shore.x, shore.y, shore.z]}
          rotation={[0, shore.heading, 0]}
        >
          <mesh position={[shore.side * 4.8, 0.64, 0]}>
            <boxGeometry args={[1.2, 1.28, 24]} />
            <meshStandardMaterial color="#827A69" roughness={0.93} />
          </mesh>
          <mesh position={[shore.side * 13, 0.22, 0]}>
            <boxGeometry args={[16, 0.44, 23]} />
            <meshStandardMaterial color="#9A8F7A" roughness={0.9} />
          </mesh>
          {[-9, 0, 9].map((z) => (
            <mesh key={z} position={[shore.side * 21, 1.2, z]}>
              <cylinderGeometry args={[0.11, 0.14, 2.4, 6]} />
              <meshStandardMaterial color="#505D60" metalness={0.5} roughness={0.46} />
            </mesh>
          ))}
          <mesh position={[shore.side * 21.6, 2.15, 0]}>
            <boxGeometry args={[0.1, 0.1, 20]} />
            <meshStandardMaterial color="#59676A" metalness={0.56} roughness={0.36} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
