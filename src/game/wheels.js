import * as THREE from "three";

const tmpQ = new THREE.Quaternion();

export function updateWheels(wheels, spin, steerAngle = 0) {
  if (!wheels || !wheels.length) return;
  const spinWrapped = spin % (Math.PI * 2);
  for (let i = 0; i < wheels.length; i++) {
    const wheel = wheels[i];
    const mesh = wheel.mesh;
    if (!mesh) continue;
    mesh.quaternion.copy(wheel.base);
    if (wheel.front && steerAngle) {
      tmpQ.setFromAxisAngle(wheel.up, steerAngle);
      mesh.quaternion.multiply(tmpQ);
    }
    tmpQ.setFromAxisAngle(wheel.axle, spinWrapped);
    mesh.quaternion.multiply(tmpQ);
  }
}