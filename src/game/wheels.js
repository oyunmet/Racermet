import * as THREE from "three";

const tmpQ = new THREE.Quaternion();

export function updateWheels(wheels, spin, steerAngle = 0, suspension = null, dt = 1 / 60) {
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
      const side = wheel.side ?? Math.sign(wheel.basePosition.x || 0);
      const lateral = side ? -Math.sign(suspension.lateral || 0) * side * Math.abs(suspension.lateral || 0) : 0;
      const targetOffset = frontRear + lateral;
      wheel.suspensionOffset = (wheel.suspensionOffset || 0) +
        (targetOffset - (wheel.suspensionOffset || 0)) * (1 - Math.exp(-dt * 14));
      mesh.position.copy(wheel.basePosition);
      mesh.position.y += wheel.suspensionOffset;
    }
    mesh.quaternion.copy(wheel.base);
    if (wheel.front && steerAngle) {
      // Physics yaw uses the opposite sign convention to the visual +Z wheel axis.
      // Keep the tyre heading aligned with the actual chassis turn, not mirrored.
      tmpQ.setFromAxisAngle(wheel.steerAxis || wheel.up, -steerAngle);
      // Steering is a chassis-space rotation; premultiply the local wheel
      // orientation so the pivot turns around the actual vehicle vertical axis.
      mesh.quaternion.premultiply(tmpQ);
    }
    tmpQ.setFromAxisAngle(wheel.axle, spinWrapped);
    mesh.quaternion.multiply(tmpQ);
  }
}