import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCartonTextures } from './cartonTextures';

export interface SpoutProjection {
  x: number;
  y: number;
  visible: boolean;
  pourIntensity: number;
}

interface CartonSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onSpoutUpdateRef: React.MutableRefObject<((data: SpoutProjection) => void) | null>;
}

// Reusable module-level vectors to avoid per-frame GC allocations
const _spoutWorldPos = new THREE.Vector3();
const _projectedVec = new THREE.Vector3();

function buildGableRoofGeometry(
  width: number,
  depth: number,
  roofHeight: number,
  slope: 'front' | 'back',
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const geo = new THREE.BufferGeometry();

  // Front slope goes from z=+hd, y=0 up to ridge z=0, y=roofHeight
  // Back slope goes from z=-hd, y=0 up to ridge z=0, y=roofHeight
  const zBase = slope === 'front' ? hd : -hd;
  const positions =
    slope === 'front'
      ? new Float32Array([
          -hw, 0, zBase,
          hw, 0, zBase,
          hw, roofHeight, 0,
          -hw, roofHeight, 0,
        ])
      : new Float32Array([
          hw, 0, zBase,
          -hw, 0, zBase,
          -hw, roofHeight, 0,
          hw, roofHeight, 0,
        ]);

  const uvs = new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 1,
  ]);

  const indices = [0, 1, 2, 0, 2, 3];
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGableSideGussetGeometry(
  width: number,
  depth: number,
  roofHeight: number,
  side: 'left' | 'right',
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const x = side === 'right' ? hw : -hw;
  // Slightly recessed center crease inward for authentic gable-top gusset fold
  const insetX = side === 'right' ? hw - 0.14 : -hw + 0.14;
  const geo = new THREE.BufferGeometry();

  const positions =
    side === 'right'
      ? new Float32Array([
          x, 0, hd,
          x, 0, -hd,
          insetX, roofHeight * 0.96, 0,
        ])
      : new Float32Array([
          x, 0, -hd,
          x, 0, hd,
          insetX, roofHeight * 0.96, 0,
        ]);

  const uvs = new Float32Array([0, 0, 1, 0, 0.5, 1]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex([0, 1, 2]);
  geo.computeVertexNormals();
  return geo;
}

function buildGableInnerPocketGeometry(
  width: number,
  depth: number,
  roofHeight: number,
  side: 'left' | 'right',
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const x = side === 'right' ? hw : -hw;
  const insetX = side === 'right' ? hw - 0.14 : -hw + 0.14;
  const geo = new THREE.BufferGeometry();

  // Connects outer ridge triangles to recessed gusset peak so no gaps appear from any angle
  const positions =
    side === 'right'
      ? new Float32Array([
          x, 0, hd,
          insetX, roofHeight * 0.96, 0,
          x, roofHeight, 0,

          insetX, roofHeight * 0.96, 0,
          x, 0, -hd,
          x, roofHeight, 0,
        ])
      : new Float32Array([
          x, 0, -hd,
          insetX, roofHeight * 0.96, 0,
          x, roofHeight, 0,

          insetX, roofHeight * 0.96, 0,
          x, 0, hd,
          x, roofHeight, 0,
        ]);

  const uvs = new Float32Array([0, 0, 0.5, 1, 1, 1, 0.5, 1, 0, 0, 1, 1]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex([0, 1, 2, 3, 4, 5]);
  geo.computeVertexNormals();
  return geo;
}

export default function CartonScene({
  scrollProgressRef,
  pointerRef,
  onSpoutUpdateRef,
}: CartonSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;

    // Software WebGL guard per Three.js directives
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.35, 9.4);
    camera.lookAt(0, 0.35, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    // Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x031810, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.15);
    keyLight.position.set(4.5, 6.2, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xa7f3d0, 0.85);
    fillLight.position.set(-5.2, 2.0, 3.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffa94d, 1.45);
    rimLight.position.set(-2.5, 3.8, -5.0);
    scene.add(rimLight);

    // Build Composite 8-Part Procedural Gable-Top Carton
    const cartonRoot = new THREE.Group();
    scene.add(cartonRoot);

    const cartonSpinGroup = new THREE.Group();
    cartonRoot.add(cartonSpinGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let textures = createCartonTextures(maxAniso);

    const bodyW = 1.42;
    const bodyH = 2.26;
    const bodyD = 1.42;
    const roofH = 0.62;

    const makeCardboardMaterial = (map: THREE.Texture | null, color = 0xffffff) =>
      new THREE.MeshPhysicalMaterial({
        color,
        map,
        roughness: 0.44,
        metalness: 0.03,
        clearcoat: 0.25,
        clearcoatRoughness: 0.38,
        side: THREE.FrontSide,
      });

    const bottomMat = new THREE.MeshStandardMaterial({
      color: 0x042318,
      roughness: 0.65,
      metalness: 0.02,
    });

    const bodyMaterials = [
      makeCardboardMaterial(textures.right),  // +X
      makeCardboardMaterial(textures.left),   // -X
      bottomMat,                              // +Y (covered by gable roof)
      bottomMat,                              // -Y
      makeCardboardMaterial(textures.front),  // +Z
      makeCardboardMaterial(textures.back),   // -Z
    ];

    // Part 1: Main Body
    const bodyGeo = new THREE.BoxGeometry(bodyW, bodyH, bodyD);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMaterials);
    bodyMesh.castShadow = !isSoftwareGl;
    bodyMesh.receiveShadow = !isSoftwareGl;
    cartonSpinGroup.add(bodyMesh);

    // Part 2: Subtle folded corner seam trims so edges catch studio highlights
    const cornerGeo = new THREE.CylinderGeometry(0.028, 0.028, bodyH, 8);
    const cornerMat = new THREE.MeshStandardMaterial({
      color: 0x073b28,
      roughness: 0.42,
      metalness: 0.08,
    });
    const cornerOffsets: [number, number][] = [
      [bodyW * 0.5, bodyD * 0.5],
      [-bodyW * 0.5, bodyD * 0.5],
      [bodyW * 0.5, -bodyD * 0.5],
      [-bodyW * 0.5, -bodyD * 0.5],
    ];
    cornerOffsets.forEach(([cx, cz]) => {
      const cMesh = new THREE.Mesh(cornerGeo, cornerMat);
      cMesh.position.set(cx, 0, cz);
      cartonSpinGroup.add(cMesh);
    });

    // Part 3: Front & Back Gable Roof Slopes
    const gableGroup = new THREE.Group();
    gableGroup.position.set(0, bodyH * 0.5, 0);
    cartonSpinGroup.add(gableGroup);

    const gableFrontGeo = buildGableRoofGeometry(bodyW, bodyD, roofH, 'front');
    const gableFrontMat = makeCardboardMaterial(textures.gableFront);
    gableFrontMat.side = THREE.DoubleSide;
    const gableFrontMesh = new THREE.Mesh(gableFrontGeo, gableFrontMat);
    gableGroup.add(gableFrontMesh);

    const gableBackGeo = buildGableRoofGeometry(bodyW, bodyD, roofH, 'back');
    const gableBackMat = makeCardboardMaterial(textures.gableBack);
    gableBackMat.side = THREE.DoubleSide;
    const gableBackMesh = new THREE.Mesh(gableBackGeo, gableBackMat);
    gableGroup.add(gableBackMesh);

    // Part 4: Gable Side Gusset Ears & Inner Fold Pockets
    const gussetMat = makeCardboardMaterial(textures.gableSide);
    gussetMat.side = THREE.DoubleSide;

    const gussetRightGeo = buildGableSideGussetGeometry(bodyW, bodyD, roofH, 'right');
    const gussetLeftGeo = buildGableSideGussetGeometry(bodyW, bodyD, roofH, 'left');
    const pocketRightGeo = buildGableInnerPocketGeometry(bodyW, bodyD, roofH, 'right');
    const pocketLeftGeo = buildGableInnerPocketGeometry(bodyW, bodyD, roofH, 'left');

    gableGroup.add(new THREE.Mesh(gussetRightGeo, gussetMat));
    gableGroup.add(new THREE.Mesh(gussetLeftGeo, gussetMat));
    gableGroup.add(new THREE.Mesh(pocketRightGeo, gussetMat));
    gableGroup.add(new THREE.Mesh(pocketLeftGeo, gussetMat));

    // Part 5: Top Crimped Fin Seal
    const finGeo = new THREE.BoxGeometry(bodyW + 0.01, 0.22, 0.055);
    const finMat = makeCardboardMaterial(textures.fin);
    const finMesh = new THREE.Mesh(finGeo, finMat);
    finMesh.position.set(0, roofH + 0.1, 0);
    gableGroup.add(finMesh);

    // Part 6: Bottom Folded Base Trim
    const baseTrimGeo = new THREE.BoxGeometry(bodyW + 0.025, 0.06, bodyD + 0.025);
    const baseTrimMesh = new THREE.Mesh(baseTrimGeo, cornerMat);
    baseTrimMesh.position.set(0, -bodyH * 0.5 + 0.02, 0);
    cartonSpinGroup.add(baseTrimMesh);

    // Part 7 & 8: Spout Collar + Hinged Orange Cap mounted on Front-Right Gable Slope
    const slopeAngle = Math.atan2(roofH, bodyD * 0.5);
    const spoutMount = new THREE.Group();
    spoutMount.position.set(0.32, roofH * 0.46, bodyD * 0.27);
    spoutMount.rotation.x = Math.PI * 0.5 - slopeAngle;
    gableGroup.add(spoutMount);

    const collarMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8f6f0,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.5,
    });

    const collarBaseGeo = new THREE.CylinderGeometry(0.21, 0.23, 0.04, 28);
    const collarBaseMesh = new THREE.Mesh(collarBaseGeo, collarMat);
    collarBaseMesh.position.set(0, 0.02, 0);
    spoutMount.add(collarBaseMesh);

    const neckGeo = new THREE.CylinderGeometry(0.155, 0.165, 0.13, 28, 1, true);
    const neckMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.24,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const neckMesh = new THREE.Mesh(neckGeo, neckMat);
    neckMesh.position.set(0, 0.085, 0);
    spoutMount.add(neckMesh);

    // Glossy orange juice meniscus inside the open spout neck
    const juiceCoreGeo = new THREE.CircleGeometry(0.145, 24);
    const juiceCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0xff6b00,
      emissive: 0xff5500,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const juiceCoreMesh = new THREE.Mesh(juiceCoreGeo, juiceCoreMat);
    juiceCoreMesh.rotation.x = -Math.PI * 0.5;
    juiceCoreMesh.position.set(0, 0.13, 0);
    spoutMount.add(juiceCoreMesh);

    // Hinged citrus-orange screw cap
    const capPivot = new THREE.Group();
    capPivot.position.set(0, 0.14, -0.17);
    spoutMount.add(capPivot);

    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0xff6b00,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });
    const capBodyGeo = new THREE.CylinderGeometry(0.175, 0.18, 0.11, 28);
    const capBodyMesh = new THREE.Mesh(capBodyGeo, capMat);
    capBodyMesh.position.set(0, 0.03, 0.17);
    capPivot.add(capBodyMesh);

    // Cap grip ribs
    const ribGeo = new THREE.BoxGeometry(0.022, 0.095, 0.022);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, capMat);
      rib.position.set(
        Math.cos(a) * 0.178,
        0.03,
        0.17 + Math.sin(a) * 0.178,
      );
      rib.rotation.y = -a;
      capPivot.add(rib);
    }

    // Exact 3D anchor at the pouring lip of the spout
    const spoutTipAnchor = new THREE.Object3D();
    spoutTipAnchor.position.set(0, 0.15, 0.12);
    spoutMount.add(spoutTipAnchor);

    // Ensure Vazirmatn font is loaded before baking final carton textures
    if (document.fonts && document.fonts.load) {
      document.fonts.load('900 120px "Vazirmatn"').then(() => {
        if (disposed) return;
        const fresh = createCartonTextures(maxAniso);
        const old = textures;
        textures = fresh;

        bodyMaterials[0].map = fresh.right;
        bodyMaterials[1].map = fresh.left;
        bodyMaterials[4].map = fresh.front;
        bodyMaterials[5].map = fresh.back;
        bodyMaterials.forEach((m) => (m.needsUpdate = true));

        gableFrontMat.map = fresh.gableFront;
        gableFrontMat.needsUpdate = true;
        gableBackMat.map = fresh.gableBack;
        gableBackMat.needsUpdate = true;
        gussetMat.map = fresh.gableSide;
        gussetMat.needsUpdate = true;
        finMat.map = fresh.fin;
        finMat.needsUpdate = true;

        old.dispose();
      });
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', handleResize);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    let smoothProgress = scrollProgressRef.current;
    let smoothPtrX = 0;
    let smoothPtrY = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const isCompact = w < 768;

      // Exponentially damp scroll progress & pointer for silky inertia
      smoothProgress = THREE.MathUtils.damp(
        smoothProgress,
        scrollProgressRef.current,
        7.5,
        dt,
      );
      smoothPtrX = THREE.MathUtils.damp(smoothPtrX, pointerRef.current.x, 5, dt);
      smoothPtrY = THREE.MathUtils.damp(smoothPtrY, pointerRef.current.y, 5, dt);

      const p = smoothProgress;

      const tiltPhase = THREE.MathUtils.smoothstep(p, 0.10, 0.44);
      const submergePhase = THREE.MathUtils.smoothstep(p, 0.54, 0.86);

      const baseScale = isCompact ? 0.64 : 0.78;
      const targetScale = baseScale * (1 + tiltPhase * 0.14 - submergePhase * 0.16);
      cartonRoot.scale.setScalar(targetScale);

      const idleBob = Math.sin(elapsed * 1.45) * 0.045 * (1 - tiltPhase * 0.7);
      const heroY = isCompact ? -0.92 : -0.95;
      const pourY = isCompact ? 0.25 : 0.35;
      const submergeY = -0.35;

      const posY =
        THREE.MathUtils.lerp(heroY, pourY, tiltPhase) +
        submergeY * submergePhase +
        idleBob;
      const posX =
        THREE.MathUtils.lerp(0, isCompact ? 0.24 : 0.42, tiltPhase) +
        smoothPtrX * 0.06;
      const posZ = THREE.MathUtils.lerp(0, 0.28, tiltPhase) - submergePhase * 0.5;

      cartonRoot.position.set(posX, posY, posZ);

      // Smoothly pitch, yaw, and roll so the front-right spout aims down-left to pour
      const idleYaw = Math.sin(elapsed * 0.7) * 0.08 * (1 - tiltPhase);
      const yaw = THREE.MathUtils.lerp(-0.34, -0.62, tiltPhase) + idleYaw + smoothPtrX * 0.12;
      const pitch = THREE.MathUtils.lerp(0.06, 0.42, tiltPhase) + smoothPtrY * 0.08;
      const roll = THREE.MathUtils.lerp(0.02, 0.88, tiltPhase);

      cartonSpinGroup.rotation.set(pitch, yaw, roll);

      // Flip open the hinged orange cap as pouring starts
      const capOpen = THREE.MathUtils.smoothstep(p, 0.14, 0.26);
      capPivot.rotation.x = -capOpen * 2.15;

      cartonRoot.updateMatrixWorld(true);

      // Project exact 3D spout mouth coordinates to 2D viewport pixels
      if (onSpoutUpdateRef.current) {
        spoutTipAnchor.getWorldPosition(_spoutWorldPos);
        _projectedVec.copy(_spoutWorldPos).project(camera);

        const screenX = (_projectedVec.x * 0.5 + 0.5) * w;
        const screenY = (-_projectedVec.y * 0.5 + 0.5) * h;

        // Pouring ramps in as carton tilts, then tapers off once submerged
        const pourStart = THREE.MathUtils.smoothstep(p, 0.20, 0.30);
        const pourEnd = 1 - THREE.MathUtils.smoothstep(p, 0.68, 0.80);
        const pourIntensity = Math.max(0, pourStart * pourEnd);

        onSpoutUpdateRef.current({
          x: screenX,
          y: screenY,
          visible: p < 0.88,
          pourIntensity,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);

      textures.dispose();
      envTex.dispose();

      cartonRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [scrollProgressRef, pointerRef, onSpoutUpdateRef]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 z-20 pointer-events-none"
      aria-hidden="true"
    />
  );
}
