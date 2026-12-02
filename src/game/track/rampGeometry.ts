import * as THREE from "three";
import type { TrackRamp } from "./splineTrack";

export function createRampGeometry(ramp: TrackRamp): THREE.BufferGeometry {
  const halfWidth = ramp.width / 2;
  const halfLength = ramp.length / 2;
  const rearLeft = new THREE.Vector3(-halfWidth, 0, halfLength);
  const rearRight = new THREE.Vector3(halfWidth, 0, halfLength);
  const frontLeftBottom = new THREE.Vector3(-halfWidth, 0, -halfLength);
  const frontRightBottom = new THREE.Vector3(halfWidth, 0, -halfLength);
  const frontLeft = new THREE.Vector3(-halfWidth, ramp.height, -halfLength);
  const frontRight = new THREE.Vector3(halfWidth, ramp.height, -halfLength);
  const triangles: THREE.Vector3[][] = [
    [rearLeft, rearRight, frontRight],
    [rearLeft, frontRight, frontLeft],
    [rearLeft, frontLeftBottom, frontRightBottom],
    [rearLeft, frontRightBottom, rearRight],
    [rearLeft, frontLeft, frontLeftBottom],
    [rearRight, frontRightBottom, frontRight],
    [frontLeftBottom, frontRight, frontRightBottom],
    [frontLeftBottom, frontLeft, frontRight],
  ];
  const positions = triangles.flatMap((triangle) =>
    triangle.flatMap((vertex) => [vertex.x, vertex.y, vertex.z]),
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
