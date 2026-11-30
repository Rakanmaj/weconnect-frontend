import {
  ACESFilmicToneMapping,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  PerspectiveCamera,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";

function point(x, y) {
  return new Vector2(x - 532.5, 274 - y);
}

function outline(path, radius) {
  const svgPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svgPath.setAttribute("d", path);
  const length = svgPath.getTotalLength();
  const segments = Math.ceil(length / 5);
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const { x, y } = svgPath.getPointAtLength((i / segments) * length);
    return point(x, y);
  });

  const tangentAngles = points.map((_, i) => {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(segments, i + 1)];
    return Math.atan2(after.y - before.y, after.x - before.x);
  });
  const offset = (center, angle) => new Vector2(
    center.x + Math.cos(angle) * radius,
    center.y + Math.sin(angle) * radius,
  );
  const cap = (center, angle) => Array.from({ length: 13 }, (_, i) =>
    offset(center, angle - (Math.PI * i) / 14)
  );

  const left = points.map((center, i) => offset(center, tangentAngles[i] + Math.PI / 2));
  const right = points.map((center, i) => offset(center, tangentAngles[i] - Math.PI / 2)).reverse();
  return new Shape([
    ...left,
    ...cap(points[segments], tangentAngles[segments] + Math.PI / 2).slice(1),
    ...right,
    ...cap(points[0], tangentAngles[0] - Math.PI / 2).slice(1),
  ]);
}

function ring(x, y, outerRadius, innerRadius) {
  const center = point(x, y);
  const shape = new Shape();
  shape.absarc(center.x, center.y, outerRadius, 0, Math.PI * 2, false);
  const hole = new Path();
  hole.absarc(center.x, center.y, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

function createLogo() {
  const logo = new Group();

  function solid(shape, color, depth, z, bevel = 3.3) {
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 4,
      curveSegments: 32,
      steps: 1,
    });
    const material = new MeshPhysicalMaterial({
      color,
      metalness: 0.31,
      roughness: 0.32,
      clearcoat: 0.32,
      clearcoatRoughness: 0.25,
    });
    const part = new Mesh(geometry, material);
    part.position.z = z;
    logo.add(part);
  }

  solid(outline("m413 356 65 72c20 24 49 24 70 0l61-74", 14.2), 0x176bfa, 21, -20);
  solid(outline("M402 355 500 190c8-13 24-13 32 0l91 163", 20.8), 0x1266f2, 24, -12);
  solid(outline("m611 393 111-182", 24.8), 0x0b948f, 25, -7);
  solid(outline("m303 254 72 122c12 21 27 21 44-3", 20), 0x16396e, 27, 2);
  solid(ring(278, 211, 36.9, 23.1), 0x24518b, 26, 1);
  solid(ring(739, 167, 34.5, 21.7), 0x0aa8a0, 23, -6);
  solid(new Shape([
    [793, 109], [769, 137], [780, 150], [803, 125], [810, 151],
    [814, 151], [826, 90], [823, 88], [764, 104], [764, 108], [779, 119],
  ].map(([x, y]) => point(x, y))), 0x16ada6, 18, -5, 2.4);
  solid(ring(609, 351, 39.6, 33.8), 0xd8efff, 8, 23, 1.3);
  solid(ring(609, 351, 29, 18.8), 0x1d71fa, 9, 25, 1.9);

  return logo;
}

export function mountOrbitalMark(canvas, stage, onUnavailable) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;

  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 1, 2600);
  camera.position.z = 1130;
  const logo = createLogo();
  scene.add(logo);
  scene.add(new HemisphereLight(0xdbeaff, 0x223c5f, 2.1));

  const lights = [
    { color: 0xf0f6ff, intensity: 3.15, position: [-410, 460, 680] },
    { color: 0x8bece3, intensity: 2.1, position: [420, -160, 250] },
    { color: 0x7eabff, intensity: 2.4, position: [-250, 100, -520] },
  ];
  for (const { color, intensity, position } of lights) {
    const light = new DirectionalLight(color, intensity);
    light.position.set(...position);
    scene.add(light);
  }

  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let contextLost = false;
  let inView = false;
  let pixelRatio = 0;
  const orbitLines = stage.querySelector(".hero-orbit-lines");

  function draw() {
    const phase = elapsed * (2 * Math.PI / 11);
    logo.position.set(0, 70 + Math.sin(phase) * 6, 0);
    logo.rotation.set(
      -0.09 + Math.cos(phase) * 0.032 + tiltX,
      0.23 + Math.sin(phase) * 0.065 + tiltY,
      0.036 + Math.sin(phase) * 0.012,
    );
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height || contextLost) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (ratio !== pixelRatio) {
      pixelRatio = ratio;
      renderer.setPixelRatio(ratio);
    }
    renderer.setSize(width, height, false);
    camera.setViewOffset(stage.clientWidth, stage.clientHeight, canvas.offsetLeft, canvas.offsetTop, width, height);
    draw();
  }

  function trackPointer(event) {
    if (event.pointerType === "touch") return;
    const bounds = stage.getBoundingClientRect();
    pointerX = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    pointerY = 2 * (event.clientY - bounds.top) / bounds.height - 1;
  }

  function resetPointer() {
    pointerX = 0;
    pointerY = 0;
  }

  function animate(time) {
    frame = requestAnimationFrame(animate);
    if (lastTime && time - lastTime < 1000 / 30 - 2) return;

    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    elapsed += delta;
    const ease = 1 - Math.exp(-5 * delta);
    tiltX += (-pointerY * 0.09 - tiltX) * ease;
    tiltY += (pointerX * 0.13 - tiltY) * ease;
    draw();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  }

  function syncPlayback() {
    const visible = inView && !document.hidden;
    if (visible) orbitLines?.unpauseAnimations?.();
    else orbitLines?.pauseAnimations?.();

    if (!visible || contextLost) stop();
    else if (!frame) frame = requestAnimationFrame(animate);
  }

  function handleContextLost(event) {
    event.preventDefault();
    contextLost = true;
    stop();
    onUnavailable();
  }

  const layout = new ResizeObserver(resize);
  layout.observe(stage);
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.05;
    syncPlayback();
  }, { threshold: 0.05 });
  visibility.observe(stage);
  stage.addEventListener("pointermove", trackPointer, { passive: true });
  stage.addEventListener("pointerleave", resetPointer);
  canvas.addEventListener("webglcontextlost", handleContextLost);
  document.addEventListener("visibilitychange", syncPlayback);
  resize();

  return () => {
    stop();
    layout.disconnect();
    visibility.disconnect();
    stage.removeEventListener("pointermove", trackPointer);
    stage.removeEventListener("pointerleave", resetPointer);
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    document.removeEventListener("visibilitychange", syncPlayback);
    for (const piece of logo.children) {
      piece.geometry.dispose();
      piece.material.dispose();
    }
    renderer.dispose();
  };
}
