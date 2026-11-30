import * as THREE from "three";

const LETTERS: Record<string, readonly string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
};

export function createPixelTextGeometry(text: string, cellSize = 0.11): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const normalizedText = text.toUpperCase();
  const textWidth = Math.max(1, normalizedText.length * 6 - 1) * cellSize;
  let vertex = 0;

  for (let letterIndex = 0; letterIndex < normalizedText.length; letterIndex += 1) {
    const pattern = LETTERS[normalizedText[letterIndex] ?? ""];
    if (!pattern) continue;
    for (let row = 0; row < pattern.length; row += 1) {
      const line = pattern[row] ?? "";
      for (let column = 0; column < line.length; column += 1) {
        if (line[column] !== "1") continue;
        const x = -textWidth / 2 + (letterIndex * 6 + column) * cellSize;
        const y = (3 - row) * cellSize;
        const width = cellSize * 0.78;
        const height = cellSize * 0.78;
        positions.push(
          x, y, 0,
          x + width, y, 0,
          x + width, y + height, 0,
          x, y + height, 0,
        );
        indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
        vertex += 4;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
