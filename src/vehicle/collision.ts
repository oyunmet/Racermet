import * as THREE from 'three';

export function confineToBarrier(
  position: THREE.Vector3,
  velocity: THREE.Vector3,
  nearestTrackPoint: THREE.Vector3,
  radius: number,
  normal: THREE.Vector3
): boolean {
  normal.copy(position).sub(nearestTrackPoint).setY(0);
  const distance = normal.length();
  if (!Number.isFinite(distance) || distance <= radius) return false;
  const height = position.y;
  if (distance < 0.0001) normal.set(1, 0, 0);
  else normal.multiplyScalar(1 / distance);
  position.copy(nearestTrackPoint).addScaledVector(normal, radius);
  position.y = height;
  const outwardSpeed = velocity.dot(normal);
  if (outwardSpeed > 0) velocity.addScaledVector(normal, -outwardSpeed);
  return true;
}

export function separateVehicleCollision(
  position: THREE.Vector3,
  velocity: THREE.Vector3,
  otherPosition: THREE.Vector3,
  radius: number,
  normal: THREE.Vector3
): number {
  normal.copy(position).sub(otherPosition).setY(0);
  const distance = normal.length();
  if (!Number.isFinite(distance) || distance >= radius) return 0;
  if (distance < 0.0001) normal.set(1, 0, 0);
  else normal.multiplyScalar(1 / distance);
  const penetration = radius - distance;
  position.addScaledVector(normal, penetration);
  const inwardSpeed = velocity.dot(normal);
  if (inwardSpeed < 0) velocity.addScaledVector(normal, -inwardSpeed);
  return penetration;
}