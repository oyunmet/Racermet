import * as THREE from "three";

const DIGITS: Record<number, readonly string[]> = {
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  6: ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
};

export function createRaceNumberGeometry(number: number, cellSize = 0.065): THREE.BufferGeometry {
  const pattern = DIGITS[number];
  if (!pattern) {
    throw new RangeError(`Unsupported race number: ${number}`);
  }
  const positions: number[] = [];
  const indices: number[] = [];
  let vertex = 0;
  const textWidth = 5 * cellSize;
  for (let row = 0; row < pattern.length; row += 1) {
    const line = pattern[row]!;
    for (let column = 0; column < line.length; column += 1) {
      if (line[column] !== "1") continue;
      const x = -textWidth / 2 + column * cellSize;
      const y = (6 - row) * cellSize;
      const size = cellSize * 0.82;
      positions.push(
        x, y, 0,
        x + size, y, 0,
        x + size, y + size, 0,
        x, y + size, 0,
      );
      indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
      vertex += 4;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
