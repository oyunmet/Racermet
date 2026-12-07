import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { getCheckpoints } from './spline';
import { Scenery } from './Scenery';
import { createAsphaltTexture, createCurbGeometry, createRoadGeometry, getTrackSamples } from './roadSurface';
import { createBarrierMesh, createCenterLineGeometry, createLampGroup, createStartLine } from './trackDetails';

function buildTrack(gl: THREE.WebGLRenderer): THREE.Group {
  const group = new THREE.Group();
  const samples = getTrackSamples(400);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1000, 1000),
    new THREE.MeshStandardMaterial({ color: 0x1f3b1f })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  group.add(ground);

  const road = new THREE.Mesh(
    createRoadGeometry(samples),
    new THREE.MeshStandardMaterial({
      color: '#c4c6c5',
      map: createAsphaltTexture(gl.capabilities.getMaxAnisotropy()),
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  group.add(road);

  const curbMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  group.add(new THREE.Mesh(createCurbGeometry(samples, 1), curbMaterial));
  group.add(new THREE.Mesh(createCurbGeometry(samples, -1), curbMaterial));
  group.add(new THREE.Mesh(
    createCenterLineGeometry(samples),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide })
  ));
  group.add(createStartLine(samples));
  group.add(createBarrierMesh(samples, 1));
  group.add(createBarrierMesh(samples, -1));
  group.add(createLampGroup());

  const checkpointGeometry = new THREE.RingGeometry(1.5, 2, 32);
  const checkpointMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00, emissive: 0xffff00, emissiveIntensity: 1 });
  for (const checkpoint of getCheckpoints()) {
    const marker = new THREE.Mesh(checkpointGeometry, checkpointMaterial);
    marker.position.copy(checkpoint.position);
    marker.rotation.x = Math.PI / 2;
    group.add(marker);
  }
  return group;
}

export function Track() {
  const { scene, gl } = useThree();
  const staticTrack = useMemo(() => buildTrack(gl), [gl]);

  useEffect(() => {
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.015);
    return () => { scene.fog = null; };
  }, [scene]);

  return <>
    <primitive object={staticTrack} />
    <Scenery />
    <Sky distance={450000} sunPosition={[0, 0.5, 0]} inclination={0} azimuth={0.25} />
  </>;
}