import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { getVehicleModelYaw } from "../vehicleMotion";
import type { GraphicsQualityTier } from "../performanceQuality";
import type { SplineTrack } from "./splineTrack";
import { getTracksideAnchor } from "./tracksideLayout";

const CC0_ASSET_PATHS = [
  "/models/cc0/taxi.glb",
  "/models/cc0/poste-luz.glb",
  "/models/cc0/banco-praca.glb",
] as const;

function cloneScene(source: THREE.Group): THREE.Group {
  const clone = source.clone(true);
  clone.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return clone;
}

export function FreeRoadsideAssets({
  track,
  quality,
  coastal,
  istanbul,
}: {
  track: SplineTrack;
  quality: GraphicsQualityTier;
  coastal: boolean;
  istanbul: boolean;
}) {
  const taxiAsset = useLoader(GLTFLoader, CC0_ASSET_PATHS[0]);
  const lampAsset = useLoader(GLTFLoader, CC0_ASSET_PATHS[1]);
  const benchAsset = useLoader(GLTFLoader, CC0_ASSET_PATHS[2]);
  const taxiModel = useMemo(() => cloneScene(taxiAsset.scene), [taxiAsset.scene]);
  const lampModels = useMemo(
    () => Array.from({ length: quality === "low" ? 2 : 4 }, () => cloneScene(lampAsset.scene)),
    [lampAsset.scene, quality],
  );
  const benchModels = useMemo(
    () => coastal
      ? [cloneScene(benchAsset.scene), cloneScene(benchAsset.scene)]
      : [],
    [benchAsset.scene, coastal],
  );
  const taxiAnchor = useMemo(() => {
    if (!istanbul) return null;
    const pitLane = track.pitLane;
    const distance = pitLane
      ? (pitLane.startDistance + pitLane.endDistance) / 2
      : track.length * 0.36;
    const side = pitLane?.side ?? 1;
    const offset = pitLane
      ? pitLane.centerOffset + pitLane.width / 2 + 7
      : track.roadWidth / 2 + 12;
    return getTracksideAnchor(track, distance, side, offset, 0.04);
  }, [istanbul, track]);
  const lampAnchors = useMemo(
    () => istanbul
      ? track.checkpoints
          .filter((_, index) => index % 2 === 0)
          .slice(0, lampModels.length)
          .map((checkpoint, index) =>
            getTracksideAnchor(
              track,
              checkpoint.distance + 18,
              index % 2 === 0 ? 1 : -1,
              track.roadWidth / 2 + 7,
              0.03,
            ),
          )
      : [],
    [istanbul, lampModels.length, track],
  );
  const benchAnchors = useMemo(
    () => coastal
      ? [0.28, 0.72].map((fraction, index) =>
          getTracksideAnchor(
            track,
            track.length * fraction,
            index === 0 ? -1 : 1,
            track.roadWidth / 2 + 19,
            0.03,
          ),
        )
      : [],
    [coastal, track],
  );

  return (
    <group>
      {taxiAnchor && (
        <group
          position={[taxiAnchor.x, taxiAnchor.y, taxiAnchor.z]}
          rotation={[0, getVehicleModelYaw(taxiAnchor.heading), 0]}
          scale={4.2}
        >
          <primitive object={taxiModel} />
        </group>
      )}
      {lampAnchors.map((anchor, index) => {
        const lamp = lampModels[index];
        if (!lamp) return null;
        return (
          <group
            key={`cc0-lamp-${index}`}
            position={[anchor.x, anchor.y, anchor.z]}
            rotation={[0, anchor.heading - anchor.side * Math.PI / 2, 0]}
            scale={2.4}
          >
            <primitive object={lamp} />
          </group>
        );
      })}
      {benchAnchors.map((anchor, index) => {
        const bench = benchModels[index];
        if (!bench) return null;
        return (
          <group
            key={`cc0-bench-${index}`}
            position={[anchor.x, anchor.y, anchor.z]}
            rotation={[0, anchor.heading - anchor.side * Math.PI / 2, 0]}
            scale={2.8}
          >
            <primitive object={bench} />
          </group>
        );
      })}
    </group>
  );
}
