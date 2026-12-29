'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useSound } from '@/components/providers/SoundProvider';

function createWaferCircuitTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Base obsidian silicon die
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric wafer sheen
    const radial = ctx.createRadialGradient(size * 0.45, size * 0.4, 30, size * 0.5, size * 0.5, size * 0.6);
    radial.addColorStop(0, 'rgba(186, 230, 253, 0.08)');
    radial.addColorStop(0.55, 'rgba(255, 255, 255, 0.025)');
    radial.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, size, size);

    // Outer metallic bond pad ring
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, size - 112, size - 112);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(86, 86, size - 172, size - 172);

    // Bond pads around perimeter
    ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
    for (let i = 120; i <= size - 120; i += 44) {
      ctx.fillRect(i - 8, 66, 16, 12);
      ctx.fillRect(i - 8, size - 78, 16, 12);
      ctx.fillRect(66, i - 8, 12, 16);
      ctx.fillRect(size - 78, i - 8, 12, 16);
    }

    // Internal logic macro grid (subtle neutral graphite)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
    ctx.lineWidth = 1.5;
    const gridStart = 132;
    const gridSpan = size - 264;
    const step = gridSpan / 6;
    for (let r = 0; r <= 6; r++) {
      const p = gridStart + r * step;
      ctx.beginPath();
      ctx.moveTo(gridStart, p);
      ctx.lineTo(gridStart + gridSpan, p);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p, gridStart);
      ctx.lineTo(p, gridStart + gridSpan);
      ctx.stroke();
    }

    // Die sub-blocks with subtle metallic variation
    const blocks = [
      { x: 1, y: 1, w: 2, h: 2, tint: 'rgba(147, 197, 253, 0.05)' },
      { x: 3.1, y: 1, w: 1.9, h: 1.2, tint: 'rgba(255, 255, 255, 0.035)' },
      { x: 3.1, y: 2.35, w: 1.9, h: 1.65, tint: 'rgba(255, 255, 255, 0.025)' },
      { x: 1, y: 3.2, w: 1.95, h: 1.8, tint: 'rgba(255, 255, 255, 0.03)' },
      { x: 3.15, y: 4.15, w: 1.85, h: 0.85, tint: 'rgba(186, 230, 253, 0.045)' },
    ];
    for (const b of blocks) {
      const bx = gridStart + b.x * step + 6;
      const by = gridStart + b.y * step + 6;
      const bw = b.w * step - 12;
      const bh = b.h * step - 12;
      ctx.fillStyle = b.tint;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, bw, bh);

      // Parallel fine bus traces inside macro
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 1;
      for (let t = 18; t < bh - 12; t += 16) {
        ctx.beginPath();
        ctx.moveTo(bx + 12, by + t);
        ctx.lineTo(bx + bw - 12, by + t);
        ctx.stroke();
      }
    }

    // Restrained sky-blue signal buses (only 2–3 paths, zero neon glow)
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(132, 340);
    ctx.lineTo(290, 340);
    ctx.lineTo(330, 380);
    ctx.lineTo(520, 380);
    ctx.lineTo(560, 340);
    ctx.lineTo(892, 340);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(390, 132);
    ctx.lineTo(390, 520);
    ctx.lineTo(445, 575);
    ctx.lineTo(445, 892);
    ctx.stroke();

    // Central laser-etched VT emblem
    ctx.fillStyle = 'rgba(11, 13, 18, 0.92)';
    ctx.fillRect(size * 0.36, size * 0.41, size * 0.28, size * 0.18);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(size * 0.36, size * 0.41, size * 0.28, size * 0.18);

    ctx.fillStyle = '#FAFAFA';
    ctx.font = '600 94px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VT', size * 0.5, size * 0.49);

    ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.font = '500 22px monospace';
    ctx.fillText('SILICON · 01', size * 0.5, size * 0.555);

    // Subtle corner alignment crosshairs
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
    ctx.lineWidth = 1.5;
    const corners = [
      [112, 112],
      [size - 112, 112],
      [112, size - 112],
      [size - 112, size - 112],
    ];
    for (const [cx = 0, cy = 0] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy);
      ctx.lineTo(cx + 12, cy);
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx, cy + 12);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function StaticChipFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 360 360"
        className="h-[280px] w-[280px] sm:h-[340px] sm:w-[340px]"
        role="img"
        aria-label="Biểu tượng vi mạch Silicon VT"
      >
        <defs>
          <linearGradient id="dieGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#16181f" />
            <stop offset="100%" stopColor="#0c0d11" />
          </linearGradient>
        </defs>
        <circle
          cx="180"
          cy="180"
          r="148"
          fill="none"
          stroke="rgba(186,230,253,0.14)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle cx="180" cy="180" r="126" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect
          x="96"
          y="96"
          width="168"
          height="168"
          rx="20"
          fill="url(#dieGrad)"
          stroke="rgba(186,230,253,0.28)"
          strokeWidth="1.2"
        />
        <rect
          x="116"
          y="116"
          width="128"
          height="128"
          rx="12"
          fill="rgba(255,255,255,0.025)"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
        <path
          d="M116 156 H148 L158 166 H202 L212 156 H244"
          fill="none"
          stroke="rgba(125,211,252,0.45)"
          strokeWidth="1.5"
        />
        <path
          d="M116 204 H152 L162 194 H198 L208 204 H244"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />
        <text
          x="180"
          y="186"
          textAnchor="middle"
          fill="#FAFAFA"
          fontSize="42"
          fontWeight="600"
          fontFamily="system-ui, sans-serif"
          letterSpacing="-1"
        >
          VT
        </text>
      </svg>
    </div>
  );
}

export function SiliconMonolith3D() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const { play } = useSound();
  const playRef = useRef(play);
  playRef.current = play;

  useEffect(() => {
    const container = hostRef.current;
    if (!container || typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 280);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    if (!isMobile) {
      renderer.transmissionResolutionScale = 0.5;
    }

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.55, isMobile ? 6.4 : 5.8);

    // Clean studio environment lighting (zero neon)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const ambient = new THREE.AmbientLight(0xdbeafe, 0.25);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.35);
    rimLight.position.set(-4, 2.5, -3);
    scene.add(rimLight);

    const bottomFill = new THREE.DirectionalLight(0x94a3b8, 0.55);
    bottomFill.position.set(0, -4, 3);
    scene.add(bottomFill);

    // Main assembly group
    const monolith = new THREE.Group();
    monolith.rotation.set(0.32, -0.35, 0.08);
    scene.add(monolith);

    // 1. Wafer circuit die texture
    const circuitTexture = createWaferCircuitTexture();

    // 2. Dark obsidian metallic silicon core
    const dieGeo = new THREE.BoxGeometry(2.15, 0.14, 2.15);
    const dieSideMat = new THREE.MeshStandardMaterial({
      color: 0x1e222b,
      metalness: 0.88,
      roughness: 0.28,
    });
    const dieTopMat = new THREE.MeshStandardMaterial({
      map: circuitTexture,
      metalness: 0.65,
      roughness: 0.26,
    });
    const dieMesh = new THREE.Mesh(dieGeo, [
      dieSideMat,
      dieSideMat,
      dieTopMat,
      dieSideMat,
      dieSideMat,
      dieSideMat,
    ]);
    dieMesh.position.y = -0.02;
    monolith.add(dieMesh);

    // 3. Machined brushed titanium sub-frame beneath silicon die
    const baseGeo = new THREE.BoxGeometry(2.42, 0.08, 2.42);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x14171f,
      metalness: 0.92,
      roughness: 0.22,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.14;
    monolith.add(baseMesh);

    // 4. Precision micro-pins around the package perimeter
    const pinGeo = new THREE.BoxGeometry(0.055, 0.035, 0.14);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.95,
      roughness: 0.18,
    });
    const pinsGroup = new THREE.Group();
    const pinCountPerSide = 9;
    const pinInst = new THREE.InstancedMesh(pinGeo, pinMat, pinCountPerSide * 4);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < pinCountPerSide; i++) {
      const offset = -0.96 + (i / (pinCountPerSide - 1)) * 1.92;
      // Front & Back
      dummy.position.set(offset, -0.16, 1.26);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pinInst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(offset, -0.16, -1.26);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pinInst.setMatrixAt(idx++, dummy.matrix);

      // Left & Right
      dummy.position.set(1.26, -0.16, offset);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      pinInst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(-1.26, -0.16, offset);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      pinInst.setMatrixAt(idx++, dummy.matrix);
    }
    pinInst.instanceMatrix.needsUpdate = true;
    pinsGroup.add(pinInst);
    monolith.add(pinsGroup);

    // 5. Floating Apple-grade Optical Liquid Glass Lens Plate
    // Mobile skips heavy extra transmission render pass to keep native 120Hz scrolling buttery smooth.
    const glassGeo = new THREE.BoxGeometry(2.58, 0.12, 2.58);
    const glassMat = isMobile
      ? new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          metalness: 0.05,
          roughness: 0.07,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          reflectivity: 0.9,
          transparent: true,
          opacity: 0.34,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xf0f9ff,
          metalness: 0.02,
          roughness: 0.06,
          transmission: 0.84,
          ior: 1.48,
          thickness: 0.68,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.96,
          attenuationColor: new THREE.Color(0xbae6fd),
          attenuationDistance: 2.8,
        });
    const glassPlate = new THREE.Mesh(glassGeo, glassMat);
    glassPlate.position.y = 0.24;
    monolith.add(glassPlate);

    // 6. Two razor-thin counter-rotating optical metrology rings
    const outerRingGeo = new THREE.TorusGeometry(2.05, 0.011, 16, 128);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.42,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI * 0.46;
    outerRing.rotation.y = 0.18;
    scene.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(1.82, 0.009, 16, 128);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      metalness: 0.7,
      roughness: 0.22,
      transparent: true,
      opacity: 0.36,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.52;
    innerRing.rotation.y = -0.26;
    scene.add(innerRing);

    // 7. Restrained floating micro-nodes (only 24 subtle silver-sky specs, zero galaxy spam)
    const nodeCount = 24;
    const nodePositions = new Float32Array(nodeCount * 3);
    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2;
      const radius = 2.15 + (i % 3) * 0.28;
      nodePositions[i * 3] = Math.cos(angle) * radius;
      nodePositions[i * 3 + 1] = ((i % 5) - 2) * 0.38;
      nodePositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const nodesGeo = new THREE.BufferGeometry();
    nodesGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    const nodesMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.032,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const nodes = new THREE.Points(nodesGeo, nodesMat);
    scene.add(nodes);

    // Pointer / Touch interaction state
    const targetRot = { x: 0.42, y: -0.32 };
    let pulseVelocity = 0;
    let glassLift = 0.24;
    let isHovered = false;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let rafId: number | null = null;
    const clock = new THREE.Clock();

    const setFromClientXY = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      targetRot.x = 0.42 - ny * 0.28;
      targetRot.y = -0.32 + nx * 0.45;
    };

    const onMouseMove = (e: MouseEvent) => {
      isHovered = true;
      setFromClientXY(e.clientX, e.clientY);
    };

    const onMouseLeave = () => {
      isHovered = false;
      targetRot.x = 0.42;
      targetRot.y = -0.32;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        isHovered = true;
        setFromClientXY(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        // Không gọi preventDefault() để người dùng vuốt dọc trên khối 3D vẫn cuộn trang mượt 100%
        setFromClientXY(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      isHovered = false;
    };

    const onClick = () => {
      pulseVelocity += 2.6;
      playRef.current('crystal');
    };

    const canvas = renderer.domElement;
    canvas.style.cursor = 'pointer';
    canvas.style.touchAction = 'pan-y';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Mô hình 3D vi mạch silicon và kính lỏng — chạm để xoay nhẹ');
    canvas.addEventListener('mousemove', onMouseMove, { passive: true });
    canvas.addEventListener('mouseleave', onMouseLeave, { passive: true });
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    canvas.addEventListener('click', onClick);

    const onResize = () => {
      const nextW = Math.max(container.clientWidth, 240);
      const nextH = Math.max(container.clientHeight, 240);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const renderLoop = () => {
      if (!isVisible || !isTabVisible) {
        rafId = null;
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Smooth damped rotation + subtle idle optical poise
      pulseVelocity *= Math.pow(0.08, delta);
      const autoYaw = elapsed * 0.14;
      monolith.rotation.x += (targetRot.x + Math.sin(elapsed * 0.55) * 0.05 - monolith.rotation.x) * Math.min(1, delta * 4.5);
      monolith.rotation.y += (targetRot.y + autoYaw * 0.25 - monolith.rotation.y) * Math.min(1, delta * 4.0) + pulseVelocity * delta * 0.9;
      monolith.position.y = Math.sin(elapsed * 0.9) * 0.07;

      const targetGlassY = isHovered ? 0.34 : 0.24;
      glassLift += (targetGlassY - glassLift) * Math.min(1, delta * 6.0);
      glassPlate.position.y = glassLift + Math.sin(elapsed * 1.1) * 0.015;

      outerRing.rotation.z = elapsed * 0.1;
      innerRing.rotation.z = -elapsed * 0.16;
      nodes.rotation.y = elapsed * 0.05;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderLoop);
    };

    const startLoop = () => {
      if (rafId === null && isVisible && isTabVisible) {
        clock.getDelta();
        rafId = window.requestAnimationFrame(renderLoop);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) startLoop();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    startLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('click', onClick);

      circuitTexture.dispose();
      dieGeo.dispose();
      dieSideMat.dispose();
      dieTopMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      pinGeo.dispose();
      pinMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      nodesGeo.dispose();
      nodesMat.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (fallback) {
    return <StaticChipFallback />;
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div
        ref={hostRef}
        className="h-[310px] w-full max-w-[460px] sm:h-[380px] lg:h-[440px]"
      />
    </div>
  );
}
