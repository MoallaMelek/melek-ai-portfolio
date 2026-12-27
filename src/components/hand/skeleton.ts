const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20]];

/** Draws 21 landmarks and returns their canvas positions. */
export function drawSkeleton(ctx: CanvasRenderingContext2D, p: Float32Array, palm: number[], cx: number, cy: number, unit: number, color: string) {
  const at = Array.from({ length: 21 }, (_, i) => [cx + (p[i * 3] - palm[0]) * unit, cy - (p[i * 3 + 1] - palm[1] - 0.25) * unit]);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, unit * 0.045);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const b of BONES) {
    ctx.beginPath();
    b.forEach((i, k) => (k ? ctx.lineTo(at[i][0], at[i][1]) : ctx.moveTo(at[i][0], at[i][1])));
    ctx.stroke();
  }
  for (const [x, y] of at) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(3, unit * 0.055), 0, 7);
    ctx.fill();
  }
  return at;
}
