import * as THREE from "three";

const tmpQ = new THREE.Quaternion();

export function updateWheels(wheels, spin, steerAngle = 0, suspension = null) {
  if (!wheels || !wheels.length) return;
  const spinWrapped = spin % (Math.PI * 2);
  for (let i = 0; i < wheels.length; i++) {
    const wheel = wheels[i];
    const mesh = wheel.mesh;
    if (!mesh) continue;
    // Cache the authored pivot position once; suspension travel is a visual
    // offset and must never accumulate from frame to frame.
    if (!wheel.basePosition) wheel.basePosition = mesh.position.clone();
    if (suspension) {
      const frontRear = wheel.front ? suspension.front : suspension.rear;
      const side = Math.sign(wheel.basePosition.x || 0);
      const lateral = side ? -Math.sign(suspension.lateral || 0) * side * Math.abs(suspension.lateral || 0) : 0;
      mesh.position.copy(wheel.basePosition);
      mesh.position.y += frontRear + lateral;
    }
    mesh.quaternion.copy(wheel.base);
    if (wheel.front && steerAngle) {
      tmpQ.setFromAxisAngle(wheel.up, steerAngle);
      mesh.quaternion.multiply(tmpQ);
    }
    tmpQ.setFromAxisAngle(wheel.axle, spinWrapped);
    mesh.quaternion.multiply(tmpQ);
  }
}