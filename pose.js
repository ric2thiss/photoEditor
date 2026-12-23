import loader from "./node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url";
import binary from "./node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url";
let detector;
const cache = new WeakMap();
export async function detect(base) {
  if (cache.has(base)) return cache.get(base);
  const { PoseLandmarker } = await import("@mediapipe/tasks-vision");
  detector ??= await PoseLandmarker.createFromOptions(
    { wasmLoaderPath: loader, wasmBinaryPath: binary },
    {
      baseOptions: { modelAssetPath: "/pose.task" },
      numPoses: 1,
      minPoseDetectionConfidence: 0.35,
    },
  );
  const points = detector.detect(base).landmarks[0];
  cache.set(base, points);
  return points;
}

// Map normalized source landmarks through the photo's crop and Fabric transform.
export async function autoFit(photo, item, collar) {
  const base = photo.original?.base || photo.base;
  const points = await detect(base);
  if (
    !points ||
    [0, 2, 5, 9, 10, 11, 12].some((i) => points[i].visibility < 0.45)
  )
    return false;
  const [a, b, c, d, e, f] = photo.calcTransformMatrix();
  function point(i) {
    const x = points[i].x * base.width - photo.cropX - photo.width / 2;
    const y = points[i].y * base.height - photo.cropY - photo.height / 2;
    return { x: a * x + c * y + e, y: b * x + d * y + f };
  }
  const [eye1, eye2, m1, m2, l, r] = [2, 5, 9, 10, 11, 12].map(point);
  const eyes = Math.hypot(eye1.x - eye2.x, eye1.y - eye2.y);
  const dx = l.x - r.x,
    dy = l.y - r.y,
    span = Math.hypot(dx, dy);
  if (!(
    span > eyes * 2 &&
    span < eyes * 8 &&
    eyes > 2 &&
    l.y + r.y > m1.y + m2.y
  ))
    return false;
  const angle =
    Math.abs(dy) < span * 0.025
      ? 0
      : Math.max(
          -0.18,
          Math.min(0.18, Math.atan2(dy * Math.sign(dx), Math.abs(dx))),
        );
  const scale =
    Math.max(eyes * 6, Math.min(eyes * 7.6, span * 1.55)) / item.width;
  const offset = (0.5 - collar) * item.height * scale;
  const x = 0.4 * (m1.x + m2.x) + 0.1 * (l.x + r.x);
  const y = 0.45 * (m1.y + m2.y) + 0.05 * (l.y + r.y);
  item.set({
    scaleX: scale,
    scaleY: scale,
    angle: (angle * 180) / Math.PI,
    left: x - Math.sin(angle) * offset,
    top: y + Math.cos(angle) * offset,
  });
  item.setCoords();
  return true;
}
