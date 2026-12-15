import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface BackyardPoolBuildResult {
  backyardGroup: THREE.Group;
  waterMesh: THREE.Mesh;
  waterUniforms: {
    uTime: { value: number };
    uRippleAmp: { value: number };
    uGlowColor: { value: THREE.Color };
    uGlowStrength: { value: number };
  };
  poolLights: THREE.PointLight[];
  poolLightLenses: THREE.MeshStandardMaterial[];
  waterfallStreams: THREE.Mesh[];
  waterfallMat: THREE.MeshPhysicalMaterial;
  cleanerGroup: THREE.Group;
  pavilionTvScreenMat: THREE.MeshStandardMaterial;
  pavilionLight: THREE.PointLight;
  pavilionFixtureMat: THREE.MeshStandardMaterial;
  pumpLedMat: THREE.MeshStandardMaterial;
  heaterLedMat: THREE.MeshStandardMaterial;
  steamParticles: THREE.Points;
  steamGeo: THREE.BufferGeometry;
  clickTargets: THREE.Object3D[];
}

export function buildBackyardPool(textures: ProceduralTextureSet): BackyardPoolBuildResult {
  const backyardGroup = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];

  // Shared Materials
  const deckMat = new THREE.MeshStandardMaterial({
    map: textures.travertineDeckMap,
    bumpMap: textures.travertineDeckBump,
    bumpScale: 0.025,
    roughness: 0.78,
    metalness: 0.02,
  });

  const copingMat = new THREE.MeshStandardMaterial({
    color: 0xb9aa96,
    roughness: 0.65,
    metalness: 0.03,
  });

  const stackedStoneMat = new THREE.MeshStandardMaterial({
    map: textures.stackedStoneMap,
    bumpMap: textures.stackedStoneBump,
    bumpScale: 0.045,
    roughness: 0.85,
    metalness: 0.02,
  });

  const plasterTealMat = new THREE.MeshStandardMaterial({
    color: 0x165e70,
    roughness: 0.45,
    metalness: 0.05,
  });

  const shingleMat = new THREE.MeshStandardMaterial({
    map: textures.shingleMap,
    bumpMap: textures.shingleBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });

  const woodWallMat = new THREE.MeshStandardMaterial({
    map: textures.woodWallMap,
    roughness: 0.75,
    metalness: 0.04,
  });

  const darkTimberMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d26,
    roughness: 0.72,
    metalness: 0.04,
  });

  const trimWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ed,
    roughness: 0.52,
    metalness: 0.05,
  });

  const lapSidingMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    roughness: 0.78,
  });

  const whitePlasticMat = new THREE.MeshStandardMaterial({
    color: 0xf3f5f7,
    roughness: 0.36,
    metalness: 0.04,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.24,
    metalness: 0.9,
  });

  const ironBlackMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.45,
    metalness: 0.72,
  });

  // 1. Expansive Southern Grass Terrain (extends into horizon fog)
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grassMap,
    roughness: 0.95,
    metalness: 0.0,
  });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, 0, -4);
  lawn.receiveShadow = true;
  backyardGroup.add(lawn);

  // 2. Curved Front Concrete Walkway & Side Garage Driveway (matching Photo 1)
  const walkwayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.05, 0.025, 6.6),
    new THREE.Vector3(-1.4, 0.025, 8.2),
    new THREE.Vector3(2.2, 0.025, 8.5),
    new THREE.Vector3(7.2, 0.025, 7.2),
    new THREE.Vector3(11.8, 0.025, 5.2),
    new THREE.Vector3(12.6, 0.025, 0.5),
  ]);
  const walkwayGeo = new THREE.TubeGeometry(walkwayCurve, 36, 0.55, 6, false);
  walkwayGeo.scale(1, 0.04, 1);
  const walkway = new THREE.Mesh(walkwayGeo, deckMat);
  walkway.receiveShadow = true;
  backyardGroup.add(walkway);

  // Side Garage Driveway Apron (East side X: 10.6 to 14.5, Z: -6.5 to 5.5)
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 11.8), deckMat);
  driveway.position.set(12.5, 0.025, -0.8);
  driveway.receiveShadow = true;
  backyardGroup.add(driveway);

  // 3. Backyard Pool Deck Slab (surrounding the pool cutout without covering pool basin)
  // Pool hole is X: -5.4 to +3.4 (width 8.8), Z: -9.3 to -13.3 (depth 4.0)
  function addDeckSlab(x: number, z: number, w: number, d: number) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), deckMat);
    slab.position.set(x, 0.07, z);
    slab.receiveShadow = true;
    backyardGroup.add(slab);
  }
  addDeckSlab(-1.0, -8.25, 15.6, 2.1);   // South deck apron connecting Back Porch to Pool
  addDeckSlab(-8.1, -11.3, 5.4, 4.0);   // West deck under & in front of Pavilion
  addDeckSlab(4.6, -11.3, 2.4, 4.0);    // East deck border
  addDeckSlab(-1.0, -14.1, 15.6, 1.6);  // North deck behind waterfall wall

  // 4. Swimming Pool Basin, Sunshelf, Steps, Coping & Animated Water
  const POOL_CX = -1.0;
  const POOL_CZ = -11.3;
  const POOL_W = 8.8;
  const POOL_D = 4.0;

  // Basin floor & walls
  const basinFloor = new THREE.Mesh(new THREE.BoxGeometry(POOL_W, 0.1, POOL_D), plasterTealMat);
  basinFloor.position.set(POOL_CX, -0.95, POOL_CZ);
  basinFloor.receiveShadow = true;
  backyardGroup.add(basinFloor);

  const wallN = new THREE.Mesh(new THREE.BoxGeometry(POOL_W, 1.05, 0.14), plasterTealMat);
  wallN.position.set(POOL_CX, -0.45, POOL_CZ - POOL_D * 0.5);
  backyardGroup.add(wallN);
  const wallS = wallN.clone();
  wallS.position.set(POOL_CX, -0.45, POOL_CZ + POOL_D * 0.5);
  backyardGroup.add(wallS);
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, POOL_D), plasterTealMat);
  wallW.position.set(POOL_CX - POOL_W * 0.5, -0.45, POOL_CZ);
  backyardGroup.add(wallW);
  const wallE = wallW.clone();
  wallE.position.set(POOL_CX + POOL_W * 0.5, -0.45, POOL_CZ);
  backyardGroup.add(wallE);

  // Shallow Sunshelf / Tanning Ledge & Submerged Steps at West end (near Pavilion)
  const sunshelf = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 2.4), plasterTealMat);
  sunshelf.position.set(POOL_CX - POOL_W * 0.5 + 0.75, -0.58, POOL_CZ + 0.75);
  backyardGroup.add(sunshelf);
  // Inset Spa / Bubbler square at Northwest corner (matching Photo 2!)
  const spaBench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.76, 1.45), plasterTealMat);
  spaBench.position.set(POOL_CX - POOL_W * 0.5 + 0.75, -0.56, POOL_CZ - 1.2);
  backyardGroup.add(spaBench);

  // Travertine Pool Coping (4 border bars)
  const copN = new THREE.Mesh(new THREE.BoxGeometry(POOL_W + 0.64, 0.08, 0.34), copingMat);
  copN.position.set(POOL_CX, 0.16, POOL_CZ - POOL_D * 0.5 - 0.15);
  backyardGroup.add(copN);
  const copS = copN.clone();
  copS.position.set(POOL_CX, 0.16, POOL_CZ + POOL_D * 0.5 + 0.15);
  backyardGroup.add(copS);
  const copW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, POOL_D), copingMat);
  copW.position.set(POOL_CX - POOL_W * 0.5 - 0.15, 0.16, POOL_CZ);
  backyardGroup.add(copW);
  const copE = copW.clone();
  copE.position.set(POOL_CX + POOL_W * 0.5 + 0.15, 0.16, POOL_CZ);
  backyardGroup.add(copE);

  // Animated Pool Water Surface using MeshPhysicalMaterial + onBeforeCompile
  const waterUniforms = {
    uTime: { value: 0 },
    uRippleAmp: { value: 0.035 },
    uGlowColor: { value: new THREE.Color(0x06d6d0) },
    uGlowStrength: { value: 0.45 },
  };

  const waterGeo = new THREE.PlaneGeometry(POOL_W - 0.05, POOL_D - 0.05, 64, 32);
  waterGeo.rotateX(-Math.PI / 2);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x168094,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.78,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.uniforms.uRippleAmp = waterUniforms.uRippleAmp;
    shader.uniforms.uGlowColor = waterUniforms.uGlowColor;
    shader.uniforms.uGlowStrength = waterUniforms.uGlowStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform float uRippleAmp;
         varying vec2 vPoolUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vPoolUv = uv;
         float w1 = sin(transformed.x * 2.8 + uTime * 2.4) * cos(transformed.z * 3.1 - uTime * 1.9);
         float w2 = sin((transformed.x + transformed.z) * 5.2 - uTime * 3.4) * 0.45;
         transformed.y += (w1 + w2) * uRippleAmp;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform vec3 uGlowColor;
         uniform float uGlowStrength;
         varying vec2 vPoolUv;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float caustic = 0.5 + 0.5 * sin(vPoolUv.x * 22.0 + uTime * 1.8) * cos(vPoolUv.y * 14.0 - uTime * 1.5);
         totalEmissiveRadiance += uGlowColor * (uGlowStrength * (0.35 + 0.45 * caustic));`,
      );
  };

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(POOL_CX, 0.06, POOL_CZ);
  waterMesh.userData.roomId = 'pool';
  waterMesh.layers.enable(1);
  backyardGroup.add(waterMesh);
  clickTargets.push(waterMesh);

  // Underwater RGBW Pool Light Niches & PointLights
  const poolLights: THREE.PointLight[] = [];
  const poolLightLenses: THREE.MeshStandardMaterial[] = [];
  [-3.2, -1.0, 1.4].forEach((lx) => {
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x06d6d0,
      emissive: 0x06d6d0,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, -0.35, POOL_CZ - POOL_D * 0.5 + 0.1);
    backyardGroup.add(lens);
    poolLightLenses.push(lensMat);

    const pLight = new THREE.PointLight(0x06d6d0, 2.8, 7.5, 1.5);
    pLight.position.set(lx, -0.25, POOL_CZ - 0.6);
    backyardGroup.add(pLight);
    poolLights.push(pLight);
  });

  // 5. Raised Stacked-Stone Waterfall Wall & 3 Sheer-Descent Scuppers (matches Photo 2!)
  const waterfallGroup = new THREE.Group();
  waterfallGroup.position.set(-0.9, 0.14, POOL_CZ - POOL_D * 0.5 - 0.34);

  // 3 Square Stone Columns + 2 Connecting Wall Sections
  [-2.6, 0.0, 2.6].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.58), stackedStoneMat);
    col.position.set(px, 0.52, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    waterfallGroup.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.66), copingMat);
    cap.position.set(px, 1.08, 0);
    waterfallGroup.add(cap);
  });
  [-1.3, 1.3].forEach((wx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 0.42), stackedStoneMat);
    wall.position.set(wx, 0.42, 0.02);
    wall.castShadow = true;
    waterfallGroup.add(wall);

    const wCap = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.08, 0.5), copingMat);
    wCap.position.set(wx, 0.88, 0.02);
    waterfallGroup.add(wCap);
  });

  // 3 Stainless Scupper Lips & Animated Water Sheets
  const waterfallMat = new THREE.MeshPhysicalMaterial({
    color: 0xbef5ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    roughness: 0.05,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const waterfallStreams: THREE.Mesh[] = [];
  [-1.3, 0.0, 1.3].forEach((sx, idx) => {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.18), stainlessMat);
    const lipY = idx === 1 ? 0.88 : 0.72;
    lip.position.set(sx, lipY, 0.28);
    waterfallGroup.add(lip);

    // Curved sheet of spilling water
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, lipY, 0.34),
      new THREE.Vector3(sx, lipY * 0.55, 0.48),
      new THREE.Vector3(sx, -0.05, 0.54),
    ]);
    const streamGeo = new THREE.TubeGeometry(streamCurve, 12, 0.03, 6, false);
    streamGeo.scale(6.2, 1, 0.35);
    // Keep centered at sx after scaling
    streamGeo.translate(-sx * 5.2, 0, 0);
    const stream = new THREE.Mesh(streamGeo, waterfallMat);
    waterfallGroup.add(stream);
    waterfallStreams.push(stream);
  });
  backyardGroup.add(waterfallGroup);

  // 6. Pool Heater Steam Particles (visible when actively heating)
  const STEAM_COUNT = 28;
  const steamGeo = new THREE.BufferGeometry();
  const steamPositions = new Float32Array(STEAM_COUNT * 3);
  for (let i = 0; i < STEAM_COUNT; i++) {
    steamPositions[i * 3] = POOL_CX - 3.6 + (Math.random() - 0.5) * 1.4;
    steamPositions[i * 3 + 1] = 0.1 + Math.random() * 1.1;
    steamPositions[i * 3 + 2] = POOL_CZ - 1.1 + (Math.random() - 0.5) * 1.3;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamMat = new THREE.PointsMaterial({
    color: 0xe2f1f8,
    size: 0.22,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const steamParticles = new THREE.Points(steamGeo, steamMat);
  backyardGroup.add(steamParticles);

  // 7. Robotic Pool Cleaner (Dolphin) in Pool
  const cleanerGroup = new THREE.Group();
  cleanerGroup.position.set(1.5, -0.8, -11.4);
  const robotBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.18, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.2 }),
  );
  cleanerGroup.add(robotBody);
  const robotTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.1, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }),
  );
  robotTop.position.y = 0.12;
  cleanerGroup.add(robotTop);
  backyardGroup.add(cleanerGroup);

  // 8. Two White Poolside Adirondack Loungers & Side Table (matches Photo 2!)
  function addLounger(x: number, z: number) {
    const lGroup = new THREE.Group();
    lGroup.position.set(x, 0.14, z);
    lGroup.rotation.y = Math.PI * 0.5;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.55), whitePlasticMat);
    seat.position.set(0, 0.28, 0);
    seat.rotation.x = -0.18;
    seat.castShadow = true;
    lGroup.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.07), whitePlasticMat);
    back.position.set(0, 0.52, -0.25);
    back.rotation.x = -0.35;
    back.castShadow = true;
    lGroup.add(back);
    [-0.25, 0.25].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.65), whitePlasticMat);
      arm.position.set(ax, 0.42, 0.02);
      lGroup.add(arm);
    });
    backyardGroup.add(lGroup);
  }
  addLounger(-5.95, -10.35);
  addLounger(-5.95, -11.95);
  const sideTable = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.38, 16), whitePlasticMat);
  sideTable.position.set(-5.95, 0.33, -11.15);
  backyardGroup.add(sideTable);

  // 9. Pool Pavilion / Outdoor Kitchen Cabana (matches Photo 2!)
  const pavilionGroup = new THREE.Group();
  pavilionGroup.position.set(-8.6, 0.14, -11.3);

  // 4 Dark Timber Corner Posts
  [[-1.8, -1.85], [-1.8, 1.85], [1.8, -1.85], [1.8, 1.85]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 0.22), darkTimberMat);
    post.position.set(px, 1.18, pz);
    post.castShadow = true;
    pavilionGroup.add(post);
  });

  // Dark-Stained Horizontal Wood Back Wall (West side)
  const pavBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 3.7), woodWallMat);
  pavBackWall.position.set(-1.82, 1.18, 0);
  pavBackWall.castShadow = true;
  pavilionGroup.add(pavBackWall);

  // Enclosed Cream Lap-Siding Storage Bay (South side of Pavilion)
  const pavStorage = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.35, 1.25), lapSidingMat);
  pavStorage.position.set(-1.15, 1.18, 2.4);
  pavStorage.castShadow = true;
  pavilionGroup.add(pavStorage);

  // Wall-Mounted Outdoor TV on Pavilion Back Wall
  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 1.45), ironBlackMat);
  tvBezel.position.set(-1.7, 1.45, 0);
  pavilionGroup.add(tvBezel);
  const pavilionTvScreenMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.76, 1.36), pavilionTvScreenMat);
  tvScreen.position.set(-1.66, 1.45, 0);
  pavilionGroup.add(tvScreen);

  // Outdoor Dining Table + Red Kamado Grill + Stainless Gas Grill under Pavilion
  const pavTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 1.5), darkTimberMat);
  pavTable.position.set(0.15, 0.65, 0);
  pavTable.castShadow = true;
  pavilionGroup.add(pavTable);

  const kamadoGrill = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.25, metalness: 0.15 }),
  );
  kamadoGrill.position.set(-0.95, 0.68, -1.3);
  pavilionGroup.add(kamadoGrill);
  const gasGrill = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.85), stainlessMat);
  gasGrill.position.set(-0.2, 0.39, -1.45);
  pavilionGroup.add(gasGrill);

  // King-Post Gable Timber Truss & Charcoal Shingle Gable Roof
  const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 4.0), darkTimberMat);
  tieBeam.position.set(1.8, 2.38, 0);
  pavilionGroup.add(tieBeam);
  const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.18), darkTimberMat);
  kingPost.position.set(1.8, 2.95, 0);
  pavilionGroup.add(kingPost);

  // Gable roof slopes
  const roofSlopeW = 2.45;
  const roofAngle = 0.52;
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, roofSlopeW), shingleMat);
    slope.position.set(0, 2.95, side * 1.02);
    slope.rotation.x = side * roofAngle;
    slope.castShadow = true;
    pavilionGroup.add(slope);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, roofSlopeW), trimWhiteMat);
    fascia.position.set(2.14, 2.94, side * 1.02);
    fascia.rotation.x = side * roofAngle;
    pavilionGroup.add(fascia);
  });

  const pavilionFixtureMat = new THREE.MeshStandardMaterial({
    color: 0xffebc2,
    emissive: 0xffbe66,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const pavBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), pavilionFixtureMat);
  pavBulb.position.set(0.0, 2.4, 0);
  pavilionGroup.add(pavBulb);

  const pavilionLight = new THREE.PointLight(0xffcb82, 2.2, 10, 1.6);
  pavilionLight.position.set(0.0, 2.25, 0);
  pavilionGroup.add(pavilionLight);

  // Clickable proxy for Pavilion
  const pavProxy = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 2.4, 4.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  pavProxy.position.set(0, 1.2, 0);
  pavProxy.userData.roomId = 'pavilion';
  pavProxy.layers.enable(1);
  pavilionGroup.add(pavProxy);
  clickTargets.push(pavProxy);

  backyardGroup.add(pavilionGroup);

  // 10. Pool Equipment Pad (Pump, Filter Tank, Heater with live status LEDs)
  const equipPad = new THREE.Group();
  equipPad.position.set(-11.4, 0.14, -9.2);
  const padSlab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 2.2), copingMat);
  equipPad.add(padSlab);

  // Cartridge Filter Tank
  const filterTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.45, metalness: 0.2 }),
  );
  filterTank.position.set(0, 0.48, -0.55);
  equipPad.add(filterTank);

  // Variable-Speed Pool Pump
  const pumpUnit = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.36, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.45 }),
  );
  pumpUnit.position.set(0.1, 0.22, 0.15);
  equipPad.add(pumpUnit);
  const pumpLedMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 2.4,
  });
  const pumpLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.14), pumpLedMat);
  pumpLed.position.set(0.34, 0.3, 0.15);
  equipPad.add(pumpLed);

  // Gas Pool Heater
  const heaterBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.68, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.5, metalness: 0.35 }),
  );
  heaterBox.position.set(-0.1, 0.38, 0.78);
  equipPad.add(heaterBox);
  const heaterLedMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 2.4,
  });
  const heaterLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.16), heaterLedMat);
  heaterLed.position.set(0.24, 0.52, 0.78);
  equipPad.add(heaterLed);

  backyardGroup.add(equipPad);

  // 11. Black Wrought-Iron Backyard Fence (InstancedMesh pickets!)
  const picketGeo = new THREE.BoxGeometry(0.04, 1.05, 0.04);
  const picketCount = 86;
  const fencePickets = new THREE.InstancedMesh(picketGeo, ironBlackMat, picketCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < picketCount; i++) {
    const px = -11.4 + (i / (picketCount - 1)) * 18.0;
    dummy.position.set(px, 0.54, -15.3);
    dummy.updateMatrix();
    fencePickets.setMatrixAt(i, dummy.matrix);
  }
  fencePickets.instanceMatrix.needsUpdate = true;
  fencePickets.computeBoundingSphere();
  backyardGroup.add(fencePickets);

  [0.25, 0.95].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.045, 0.045), ironBlackMat);
    rail.position.set(-2.4, ry, -15.3);
    backyardGroup.add(rail);
  });

  // 12. Landscaping: Front Oak + 4 Boxwoods (Photo 1), Hedges, & Perimeter Pine/Oak Grove (InstancedMesh)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3a2e, roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x38572c, roughness: 0.88 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2c4724, roughness: 0.9 });

  // Front-right lawn oak tree + 4 round boxwoods around base (matches Photo 1!)
  const frontOak = new THREE.Group();
  frontOak.position.set(4.5, 0, 9.6);
  const oakTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 10), trunkMat);
  oakTrunk.position.y = 1.6;
  oakTrunk.rotation.z = 0.08;
  oakTrunk.castShadow = true;
  frontOak.add(oakTrunk);
  const oakCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85, 1), foliageMat);
  oakCanopy.position.set(-0.2, 3.6, 0);
  oakCanopy.scale.set(1.25, 0.85, 1.15);
  oakCanopy.castShadow = true;
  frontOak.add(oakCanopy);
  [[0.55, 0.4], [-0.45, 0.55], [0.15, -0.55], [-0.55, -0.25]].forEach(([bx, bz]) => {
    const boxwood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), shrubMat);
    boxwood.position.set(bx, 0.25, bz);
    frontOak.add(boxwood);
  });
  backyardGroup.add(frontOak);

  // Front foundation hedge row (Dining / Bedrm 2 front)
  const frontHedge = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.58, 0.58), shrubMat);
  frontHedge.position.set(1.0, 0.29, 5.65);
  frontHedge.castShadow = true;
  backyardGroup.add(frontHedge);

  // Perimeter Woodland Grove behind Fence & Sides (InstancedMesh for >20 trees)
  const treeCoords: Array<[number, number, number]> = [
    [-16, -18, 1.1], [-12, -20, 0.95], [-7, -21, 1.2], [-2, -20, 1.0],
    [3, -21, 1.15], [8, -19, 0.9], [13, -18, 1.05], [16, -14, 1.1],
    [-16, -12, 0.92], [-17, -6, 1.05], [-16, 1, 0.95], [-15, 7, 1.12],
    [16, -6, 1.0], [17, 2, 0.92], [16, 9, 1.05], [-9, -18, 0.88],
    [0, -24, 1.25], [6, -24, 1.15], [-14, -24, 1.1], [12, -23, 1.08],
    [-20, -16, 1.2], [20, -16, 1.15], [19, -9, 0.96], [-19, -1, 1.05],
  ];
  const instTrunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 4.2, 8);
  const instCrownGeo = new THREE.ConeGeometry(1.75, 4.4, 9);
  const treeTrunks = new THREE.InstancedMesh(instTrunkGeo, trunkMat, treeCoords.length);
  const treeCrowns = new THREE.InstancedMesh(instCrownGeo, foliageMat, treeCoords.length);
  const tintColor = new THREE.Color();

  treeCoords.forEach(([tx, tz, sc], i) => {
    dummy.position.set(tx, 2.1 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    treeTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 5.2 * sc, tz);
    dummy.scale.set(sc, sc * 1.15, sc);
    dummy.updateMatrix();
    treeCrowns.setMatrixAt(i, dummy.matrix);

    tintColor.setHSL(0.28 + (i % 5) * 0.012, 0.35, 0.23 + (i % 4) * 0.03);
    treeCrowns.setColorAt(i, tintColor);
  });
  treeTrunks.instanceMatrix.needsUpdate = true;
  treeCrowns.instanceMatrix.needsUpdate = true;
  if (treeCrowns.instanceColor) treeCrowns.instanceColor.needsUpdate = true;
  treeTrunks.computeBoundingSphere();
  treeCrowns.computeBoundingSphere();
  backyardGroup.add(treeTrunks);
  backyardGroup.add(treeCrowns);

  return {
    backyardGroup,
    waterMesh,
    waterUniforms,
    poolLights,
    poolLightLenses,
    waterfallStreams,
    waterfallMat,
    cleanerGroup,
    pavilionTvScreenMat,
    pavilionLight,
    pavilionFixtureMat,
    pumpLedMat,
    heaterLedMat,
    steamParticles,
    steamGeo,
    clickTargets,
  };
}
