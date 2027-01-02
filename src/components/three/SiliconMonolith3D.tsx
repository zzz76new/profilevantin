'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useSound } from '@/components/providers/SoundProvider';

function createChip(onReady: () => void) {
  const root = new THREE.Group();
  const core = new THREE.Group();
  const lid = new THREE.Group();
  root.add(core, lid);

  // All layers use local Z for height. The face always stays towards the viewer.
  function slab(parent: THREE.Group, width: number, depth: number, z: number,
    color: number, shininess: number) {
    const material = new THREE.MeshPhongMaterial({ color, shininess, specular: 0x849bb7 });
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(width, width, depth, 2, 0.045), material);
    mesh.position.z = z;
    parent.add(mesh);
  }
  slab(root, 2.56, 0.16, -0.19, 0x172842, 32);
  slab(root, 2.53, 0.034, -0.098, 0xe99848, 48);
  slab(root, 2.5, 0.08, -0.044, 0x094750, 28);
  slab(core, 2.14, 0.125, 0.067, 0x546a99, 56);
  slab(core, 2.09, 0.045, 0.146, 0x232451, 24);

  // A single draw call for every contact of each type, including the corner capacitors.
  function contacts(count: number, span: number, radius: number, z: number,
    size: [number, number, number], color: number) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(...size),
      new THREE.MeshPhongMaterial({ color, specular: 0xffeed0, shininess: 40 }), count * 4);
    const matrix = new THREE.Matrix4();
    for (let side = 0; side < 4; side++) {
      const angle = side * Math.PI / 2;
      for (let i = 0; i < count; i++) {
        const a = span * (i / (count - 1) - 0.5);
        matrix.makeRotationZ(angle).setPosition(
          a * Math.cos(angle) - radius * Math.sin(angle),
          a * Math.sin(angle) + radius * Math.cos(angle), z);
        mesh.setMatrixAt(side * count + i, matrix);
      }
    }
    root.add(mesh);
  }
  contacts(22, 2.26, 1.316, -0.186, [0.058, 0.224, 0.066], 0xffb755);
  contacts(16, 2.13, 1.157, 0.016, [0.087, 0.096, 0.05], 0xffd28a);
  contacts(16, 2.13, 1.157, 0.043, [0.051, 0.1, 0.01], 0x253856);

  const texture = new THREE.TextureLoader().load('/vt-die.svg', onReady);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  const circuitry = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 2.04),
    new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.3 }));
  circuitry.position.z = 0.172;
  core.add(circuitry);

  // Thin tinted cover, with a reflective edge instead of a full refraction pass.
  const cover = new THREE.Mesh(new RoundedBoxGeometry(2.08, 2.08, 0.048, 2, 0.024),
    new THREE.MeshPhongMaterial({ color: 0x87cfff, specular: 0xffffff, shininess: 42,
      transparent: true, opacity: 0.105, depthWrite: false }));
  lid.add(cover);
  const outline = new THREE.Path();
  outline.moveTo(-0.98, -1.03);
  outline.lineTo(0.98, -1.03);
  outline.quadraticCurveTo(1.03, -1.03, 1.03, -0.98);
  outline.lineTo(1.03, 0.98);
  outline.quadraticCurveTo(1.03, 1.03, 0.98, 1.03);
  outline.lineTo(-0.98, 1.03);
  outline.quadraticCurveTo(-1.03, 1.03, -1.03, 0.98);
  outline.lineTo(-1.03, -0.98);
  outline.quadraticCurveTo(-1.03, -1.03, -0.98, -1.03);
  const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(outline.getPoints(5)),
    new THREE.LineBasicMaterial({ color: 0xa7efff, transparent: true, opacity: 0.74 }));
  rim.position.z = 0.025;
  lid.add(rim);

  // Eight signal pulses follow the diagonal bus traces on the printed die.
  const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 8, 6),
    new THREE.MeshBasicMaterial(), 8);
  const transform = new THREE.Matrix4();
  const colors = [0xbdffff, 0xe5cbff, 0x95e2ff, 0x89ffdf];
  colors.forEach((color, i) => {
    pulses.setColorAt(i * 2, new THREE.Color(color));
    pulses.setColorAt(i * 2 + 1, new THREE.Color(color));
  });
  pulses.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pulses.frustumCulled = false;
  core.add(pulses);
  function update(time: number, separation: number) {
    core.position.z = separation * 0.29;
    lid.position.z = 0.23 + separation * 0.72;
    for (let i = 0; i < 8; i++) {
      const t = (time * 0.46 + i * 0.39) % 1;
      const z = (216 - t * 130);
      const x = (i % 2 ? -1 : 1) * (91 - THREE.MathUtils.clamp(154 - z, 0, 41));
      const scale = Math.sin(t * Math.PI) * (1 + 0.32 * separation);
      const side = i >> 1;
      const u = side % 2 ? z : x;
      const v = side % 2 ? -x : z;
      const factor = (side < 2 ? 1 : -1) * (2.04 / 512);
      transform.makeScale(scale, scale, scale).setPosition(u * factor, v * factor, 0.185);
      pulses.setMatrixAt(i, transform);
    }
    pulses.instanceMatrix.needsUpdate = true;
  }
  function dispose() {
    texture.dispose();
    root.traverse(obj => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineLoop) {
        obj.geometry.dispose();
        obj.material.dispose();
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
      }
    });
  }
  return { root, update, dispose };
}

export function SiliconMonolith3D() {
  const host = useRef<HTMLSpanElement>(null);
  const [fallback, setFallback] = useState(false);
  const invalidate = useRef<(() => void) | null>(null);
  const [expanded, setExpanded] = useState(false);
  const open = useRef(false);
  const { play } = useSound();

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const lowEnd =
      (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4) ||
      (typeof navigator !== 'undefined' && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowEnd,
        alpha: true,
        powerPreference: lowEnd ? 'low-power' : 'default',
      });
    } catch {
      setFallback(true);
      return;
    }
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    container.appendChild(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
    camera.position.z = 6;
    const key = new THREE.DirectionalLight(0xfff0de, 2.25);
    key.position.set(-3, 4, 5);
    const rim = new THREE.DirectionalLight(0x809eff, 2.4);
    rim.position.set(4, -3, 1);
    let disposed = false;
    const chip = createChip(() => { if (!disposed) refresh(); });
    scene.add(chip.root, key, rim, new THREE.HemisphereLight(0xb8eaff, 0x806bcc, 1.25));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let lift = 0;
    let x = 0;
    let y = 0;
    let yaw = 0;
    let pitch = 0;
    let slowFrames = 0;
    let scrolling = false;
    let scrollTimer = 0;
    let ratio = Math.min(devicePixelRatio, lowEnd ? 1 : matchMedia('(pointer: coarse)').matches ? 1.2 : 1.35);
    const minFrameIntervalMs = lowEnd ? 32 : 16;

    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden || scrolling) return;
      const elapsed = last ? now - last : 16.6;
      if (last && elapsed < minFrameIntervalMs) {
        frame = requestAnimationFrame(draw);
        return;
      }
      last = now;
      const dt = Math.min(elapsed / 1000, 0.05);
      const still = reduce.matches;
      // Step down only after sustained frame pressure, never on a single slow frame.
      if (!still && ratio > 1) {
        slowFrames = Math.max(0, slowFrames + (elapsed > 26 ? 1 : -1));
        if (slowFrames > 20) {
          ratio = Math.max(1, ratio - 0.25);
          renderer.setPixelRatio(ratio);
          slowFrames = 0;
        }
      }
      if (!still) time += dt;
      const follow = 1 - Math.exp(-10 * dt);
      yaw = still ? 0 : yaw + (x - yaw) * follow;
      pitch = still ? 0 : pitch + (y - pitch) * follow;
      const target = Number(open.current);
      lift = still ? target : lift + (target - lift) * (1 - Math.exp(-7 * dt));
      // A grazing highlight follows the pointer until the layers settle.
      key.position.set(-3 + yaw * 2.8, 4 - pitch * 2, 5);
      rim.intensity = 2.4 + lift * 0.9;
      chip.root.rotation.set(-0.72 + pitch * 0.23 - lift * 0.18,
        0.1 + yaw * 0.38, -0.52 + yaw * 0.085 + lift * 0.18, 'YXZ');
      chip.root.position.y = -0.25 * lift;
      chip.update(time, lift);
      renderer.render(scene, camera);
      const delta = Math.max(Math.abs(yaw - x), Math.abs(pitch - y), Math.abs(lift - target));
      if (!still && delta > 0.001) schedule();
      else last = 0;
    }

    function schedule() {
      if (!frame && visible && !document.hidden && !scrolling) {
        frame = requestAnimationFrame(draw);
      }
    }

    function refresh() {
      cancelAnimationFrame(frame);
      last = 0;
      frame = 0;
      schedule();
    }
    const onScroll = () => {
      scrolling = true;
      cancelAnimationFrame(frame);
      frame = 0;
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        refresh();
      }, 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const resize = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const scale = 2.21 / Math.min(width, height);
      camera.right = width * scale;
      camera.left = -camera.right;
      camera.top = height * scale;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setDrawingBufferSize(Math.round(width), Math.round(height), ratio);
      refresh();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      refresh();
    });
    resize.observe(container);
    observer.observe(container);
    const move = (event: PointerEvent) => {
      if (scrolling || reduce.matches || event.pointerType === 'touch') return;
      x = THREE.MathUtils.clamp(event.offsetX / canvas.clientWidth * 2 - 1, -1, 1);
      y = THREE.MathUtils.clamp(event.offsetY / canvas.clientHeight * 2 - 1, -1, 1);
      schedule();
    };
    const reset = () => {
      x = y = 0;
      if (!reduce.matches) schedule();
    };
    const lost = () => setFallback(true);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', reset);
    canvas.addEventListener('pointercancel', reset);
    canvas.addEventListener('webglcontextlost', lost);
    invalidate.current = refresh;
    reduce.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(scrollTimer);
      window.removeEventListener('scroll', onScroll);
      resize.disconnect();
      observer.disconnect();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', reset);
      canvas.removeEventListener('pointercancel', reset);
      canvas.removeEventListener('webglcontextlost', lost);
      invalidate.current = null;
      reduce.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
      chip.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [fallback]);

  return (
    <button
      type="button"
      className="vt-chip relative isolate block h-[min(75vw,300px)] max-[359px]:h-[215px] w-full max-w-[460px] rounded-3xl sm:h-[380px] lg:h-[440px]"
      aria-pressed={expanded}
      aria-label="Tách lớp vi mạch VT"
      onClick={() => {
        open.current = !open.current;
        setExpanded(open.current);
        invalidate.current?.();
        play(open.current ? 'activate' : 'close');
      }}
    >
      {fallback ? <span className="vt-die-static" aria-hidden="true" /> :
        <span ref={host} className="absolute inset-0" aria-hidden="true" />}
      <span className="vt-chip-hint">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="m2 6 8-4 8 4-8 4zM2 10l8 4 8-4M2 14l8 4 8-4" />
        </svg>
        {expanded ? 'Ghép lớp' : 'Tách lớp'}
      </span>
    </button>
  );
}
