import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { HvacZoneId } from '../types/smartHome';

export interface HouseBuildResult {
  houseGroup: THREE.Group;
  roofGroup: THREE.Group;
  garageDoorGroup: THREE.Group;
  fireplaceFlame: THREE.Group;
  fireplaceLight: THREE.PointLight;
  roomLights: {
    living: THREE.PointLight;
    kitchen: THREE.PointLight;
    master: THREE.PointLight;
    eastWing: THREE.PointLight;
    frontPorch: THREE.PointLight;
    backPorch: THREE.PointLight;
  };
  fixtureMeshes: {
    living: THREE.MeshStandardMaterial;
    kitchen: THREE.MeshStandardMaterial;
    master: THREE.MeshStandardMaterial;
    eastWing: THREE.MeshStandardMaterial;
    exterior: THREE.MeshStandardMaterial;
  };
  thermalOverlays: Record<HvacZoneId, THREE.MeshBasicMaterial>;
  clickTargets: THREE.Object3D[];
}

export function buildHouse(textures: ProceduralTextureSet): HouseBuildResult {
  const houseGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];

  const WALL_H = 2.15; // Cutaway wall height (~8.6 ft at 0.25 scale)
  const EXT_THICK = 0.22;
  const INT_THICK = 0.13;

  // Shared PBR Materials
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickMap,
    bumpMap: textures.brickBump,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.02,
  });

  const wallCapMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.7,
    metalness: 0.1,
  });

  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: 0xe7dfd3,
    roughness: 0.85,
    metalness: 0.0,
  });

  const trimWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ed,
    roughness: 0.55,
    metalness: 0.05,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.4,
    metalness: 0.72,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbad9eb,
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const shingleMat = new THREE.MeshStandardMaterial({
    map: textures.shingleMap,
    bumpMap: textures.shingleBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });

  const tileMat = new THREE.MeshStandardMaterial({
    map: textures.tileFloorMap,
    roughness: 0.48,
    metalness: 0.04,
  });

  const carpetMat = new THREE.MeshStandardMaterial({
    map: textures.carpetFloorMap,
    roughness: 0.94,
    metalness: 0.0,
  });

  const concMat = new THREE.MeshStandardMaterial({
    map: textures.travertineDeckMap,
    roughness: 0.82,
    metalness: 0.02,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x4b3123,
    roughness: 0.62,
    metalness: 0.05,
  });

  const warmOakMat = new THREE.MeshStandardMaterial({
    color: 0x8d6342,
    roughness: 0.68,
    metalness: 0.04,
  });

  const fabricLightMat = new THREE.MeshStandardMaterial({
    color: 0xc9c2b8,
    roughness: 0.92,
  });

  const fabricNavyMat = new THREE.MeshStandardMaterial({
    color: 0x33475b,
    roughness: 0.9,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xcfd5dc,
    roughness: 0.22,
    metalness: 0.88,
  });

  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x32363c,
    roughness: 0.35,
    metalness: 0.12,
  });

  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.05,
  });

  // Emissive fixture materials
  const fixtureMeshes = {
    living: new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffd089, emissiveIntensity: 1.5, roughness: 0.3 }),
    kitchen: new THREE.MeshStandardMaterial({ color: 0xfff5e0, emissive: 0xffe0a3, emissiveIntensity: 1.5, roughness: 0.3 }),
    master: new THREE.MeshStandardMaterial({ color: 0xffe8c2, emissive: 0xffbe73, emissiveIntensity: 1.2, roughness: 0.35 }),
    eastWing: new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffcc80, emissiveIntensity: 1.1, roughness: 0.35 }),
    exterior: new THREE.MeshStandardMaterial({ color: 0xffdfa8, emissive: 0xffb347, emissiveIntensity: 1.4, roughness: 0.3 }),
  };

  // Helper: Add wall segment with dark cut-cap on top
  function addWall(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    thickness: number,
    isExterior: boolean,
    height = WALL_H,
  ) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const angle = Math.atan2(dz, dx);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;

    const wallGeo = new THREE.BoxGeometry(len, height, thickness);
    const wallMesh = new THREE.Mesh(wallGeo, isExterior ? brickMat : interiorWallMat);
    wallMesh.position.set(cx, height * 0.5 + 0.12, cz);
    wallMesh.rotation.y = -angle;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    houseGroup.add(wallMesh);

    const capGeo = new THREE.BoxGeometry(len + 0.02, 0.04, thickness + 0.02);
    const capMesh = new THREE.Mesh(capGeo, wallCapMat);
    capMesh.position.set(cx, height + 0.14, cz);
    capMesh.rotation.y = -angle;
    houseGroup.add(capMesh);
  }

  // Helper: Add window cutout detail onto an exterior wall
  function addWindow(
    x: number,
    z: number,
    width: number,
    height: number,
    rotY: number,
    arched = false,
  ) {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, 1.12, z);
    winGroup.rotation.y = rotY;

    // White outer frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.08, 0.28), trimWhiteMat);
    winGroup.add(frame);

    // Glass pane
    const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, height - 0.06, 0.30), glassMat);
    winGroup.add(glass);

    // Horizontal mullion bar
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(width - 0.04, 0.04, 0.31), trimWhiteMat);
    winGroup.add(mullion);

    // Sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.06, 0.34), trimWhiteMat);
    sill.position.y = -height * 0.5 - 0.03;
    winGroup.add(sill);

    if (arched) {
      const archGeo = new THREE.CylinderGeometry(width * 0.5, width * 0.5, 0.29, 18, 1, false, 0, Math.PI);
      archGeo.rotateX(Math.PI / 2);
      archGeo.rotateZ(Math.PI / 2);
      const archFrame = new THREE.Mesh(archGeo, trimWhiteMat);
      archFrame.position.y = height * 0.5;
      winGroup.add(archFrame);

      const archGlassGeo = new THREE.CylinderGeometry(width * 0.44, width * 0.44, 0.31, 16, 1, false, 0, Math.PI);
      archGlassGeo.rotateX(Math.PI / 2);
      archGlassGeo.rotateZ(Math.PI / 2);
      const archGlass = new THREE.Mesh(archGlassGeo, glassMat);
      archGlass.position.y = height * 0.5;
      winGroup.add(archGlass);
    }

    houseGroup.add(winGroup);
  }

  // Helper: Add room floor slab
  function addFloor(
    x: number,
    z: number,
    w: number,
    d: number,
    mat: THREE.Material,
    roomId?: string,
    yOffset = 0.12,
  ) {
    const geo = new THREE.BoxGeometry(w, 0.12, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, yOffset * 0.5 + 0.03, z);
    mesh.receiveShadow = true;
    houseGroup.add(mesh);

    if (roomId) {
      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.4, d),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(x, 0.3, z);
      proxy.userData.roomId = roomId;
      proxy.layers.enable(1);
      houseGroup.add(proxy);
      clickTargets.push(proxy);
    }
  }

  // 1. Concrete Foundation Plinth
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.14, 14.2), concMat);
  foundation.position.set(0, 0.07, -0.4);
  foundation.receiveShadow = true;
  houseGroup.add(foundation);

  // 2. Room Floors mapped to blueprint
  // Master Suite (West Wing: X -10.5 to -5.9)
  addFloor(-8.2, -5.2, 4.6, 4.0, carpetMat, 'master');      // Master Bedroom
  addFloor(-8.2, -0.4, 4.6, 5.6, tileMat, 'master');        // Master Bath & Closets
  addFloor(-4.45, 3.75, 2.9, 4.5, carpetMat, 'study');      // Study
  addFloor(-2.05, 3.5, 1.9, 4.0, tileMat, 'study');         // Entry
  addFloor(-2.05, 6.0, 2.3, 1.4, concMat);                  // Front Entry Porch
  addFloor(-0.9, -1.6, 4.2, 6.2, carpetMat, 'living');      // Living Room
  addFloor(1.1, 3.3, 4.4, 3.6, carpetMat, 'dining');        // Formal Dining
  addFloor(3.0, -0.45, 3.6, 3.7, tileMat, 'kitchen');       // Kitchen
  addFloor(3.0, -3.5, 3.6, 2.4, tileMat, 'kitchen');        // Breakfast Nook
  addFloor(-0.55, -5.95, 10.7, 2.5, concMat);               // Covered Back Porch (10' deep)
  addFloor(4.85, 3.8, 3.1, 4.4, carpetMat, 'east_beds');    // Bedroom 2
  addFloor(7.1, 3.2, 1.4, 3.2, tileMat, 'east_beds');       // Shared Bath 2
  addFloor(9.15, 2.75, 2.7, 4.5, carpetMat, 'east_beds');   // Bedroom 3
  addFloor(5.7, -2.1, 1.8, 5.2, tileMat, 'garage');         // Utility & Stairs
  addFloor(8.55, -3.35, 3.9, 7.7, concMat, 'garage');       // 2-Car Garage

  // 3. Exterior Brick Perimeter Walls (tracing exact blueprint footprint)
  // West wall (Master Bedroom & Master Bath)
  addWall(-10.5, -7.2, -10.5, 2.4, EXT_THICK, true);
  // Master Bath front recessed wall -> Study side wall -> Study front wall
  addWall(-10.5, 2.4, -5.9, 2.4, EXT_THICK, true);
  addWall(-5.9, 2.4, -5.9, 6.0, EXT_THICK, true);
  addWall(-5.9, 6.0, -3.0, 6.0, EXT_THICK, true);
  // Entry setback wall with front door opening (leave doorway gap X: -2.4 to -1.7)
  addWall(-3.0, 6.0, -3.0, 5.3, EXT_THICK, true);
  addWall(-3.0, 5.3, -2.45, 5.3, EXT_THICK, true);
  addWall(-1.65, 5.3, -1.1, 5.3, EXT_THICK, true);
  // Dining front wall -> Bedrm 2 projecting front wall
  addWall(-1.1, 5.1, 3.3, 5.1, EXT_THICK, true);
  addWall(3.3, 5.1, 3.3, 6.0, EXT_THICK, true);
  addWall(3.3, 6.0, 6.4, 6.0, EXT_THICK, true);
  addWall(6.4, 6.0, 6.4, 5.0, EXT_THICK, true);
  // Bedrm 3 front wall -> East Garage wall
  addWall(6.4, 5.0, 10.5, 5.0, EXT_THICK, true);
  // East wall (Bedrm 3 + Garage with 16' = 4.0 unit Overhead Door opening Z: -5.4 to -1.4!)
  addWall(10.5, 5.0, 10.5, -1.4, EXT_THICK, true);
  addWall(10.5, -5.4, 10.5, -7.2, EXT_THICK, true);
  // Garage rear wall + Utility/Breakfast/Living rear walls + Master rear wall
  addWall(10.5, -7.2, 6.6, -7.2, EXT_THICK, true);
  addWall(6.6, -7.2, 6.6, -4.7, EXT_THICK, true);
  // Breakfast & Living rear wall (with doorway gap X: 1.5 to 2.2 onto Back Porch)
  addWall(6.6, -4.7, 2.2, -4.7, EXT_THICK, true);
  addWall(1.5, -4.7, -5.9, -4.7, EXT_THICK, true);
  // Master Bedroom East wall projecting back + Master rear wall (with doorway gap X: -6.7 to -6.0)
  addWall(-5.9, -4.7, -5.9, -7.2, EXT_THICK, true);
  addWall(-5.9, -7.2, -10.5, -7.2, EXT_THICK, true);

  // 4. Interior Partition Walls (with realistic doorway gaps)
  // Master Bedroom / Master Bath divider (door gap at X: -7.2 to -6.4)
  addWall(-10.5, -3.2, -7.2, -3.2, INT_THICK, false);
  addWall(-6.4, -3.2, -5.9, -3.2, INT_THICK, false);
  // Master Suite / Living & Study divider (doorways at Z: -2.4 to -1.7 and Z: 0.4 to 1.1)
  addWall(-5.9, -4.7, -5.9, -2.5, INT_THICK, false);
  addWall(-5.9, -1.6, -5.9, 0.4, INT_THICK, false);
  addWall(-5.9, 1.2, -5.9, 2.4, INT_THICK, false);
  // Master Bath closet partitions
  addWall(-8.9, -3.2, -8.9, -1.5, INT_THICK, false);
  addWall(-7.3, -3.2, -7.3, -1.5, INT_THICK, false);
  addWall(-7.3, 0.5, -5.9, 0.5, INT_THICK, false); // Powder room wall
  // Study / Living & Entry divider
  addWall(-5.9, 1.5, -3.4, 1.5, INT_THICK, false);
  addWall(-3.0, 1.5, -3.0, 2.8, INT_THICK, false);
  // Entry / Dining divider (open archway)
  addWall(-1.1, 1.5, -1.1, 2.4, INT_THICK, false);
  // Living / Kitchen & Pantry divider (open bar & walkway)
  addWall(1.2, -2.2, 1.2, -0.4, INT_THICK, false);
  addWall(1.2, 1.0, 1.2, 2.2, INT_THICK, false);
  // Dining / Bedrm 2 divider (Wet bar niche)
  addWall(3.3, 1.6, 3.3, 5.1, INT_THICK, false);
  // Kitchen / Utility divider (door gap Z: -1.8 to -1.0)
  addWall(4.8, -4.7, 4.8, -1.8, INT_THICK, false);
  addWall(4.8, -1.0, 4.8, 1.6, INT_THICK, false);
  // Utility / Garage divider (step-down doorway at Z: -0.8 to -0.1)
  addWall(6.6, -4.7, 6.6, -0.8, INT_THICK, false);
  addWall(6.6, -0.1, 6.6, 0.5, INT_THICK, false);
  // East Bedrooms & Shared Bath 2 dividers
  addWall(3.3, 1.6, 6.4, 1.6, INT_THICK, false);
  addWall(6.4, 1.6, 6.4, 5.0, INT_THICK, false);
  addWall(7.8, 0.5, 7.8, 5.0, INT_THICK, false);
  addWall(6.6, 0.5, 10.5, 0.5, INT_THICK, false);

  // 5. Exterior Windows & Doors matching Photo 1 & Blueprint
  // Study front arched windows (under left gable)
  addWindow(-5.05, 6.0, 0.78, 1.15, 0, true);
  addWindow(-3.85, 6.0, 0.78, 1.15, 0, true);
  // Master Bath recessed front windows
  addWindow(-9.1, 2.4, 0.68, 1.05, 0, false);
  addWindow(-7.4, 2.4, 0.68, 1.05, 0, false);
  // Dining front rectangular windows
  addWindow(0.45, 5.1, 0.78, 1.1, 0, false);
  addWindow(1.65, 5.1, 0.78, 1.1, 0, false);
  // Bedrm 2 front arched windows (under right gable)
  addWindow(4.25, 6.0, 0.78, 1.15, 0, true);
  addWindow(5.45, 6.0, 0.78, 1.15, 0, true);
  // Bedrm 3 front windows
  addWindow(7.2, 5.0, 0.72, 1.05, 0, false);
  addWindow(8.7, 5.0, 0.74, 1.05, 0, false);
  addWindow(9.6, 5.0, 0.74, 1.05, 0, false);
  // Master Bedroom rear windows overlooking pool
  addWindow(-9.4, -7.2, 0.82, 1.15, 0, false);
  addWindow(-7.4, -7.2, 0.82, 1.15, 0, false);
  // Living Room rear arched windows overlooking Back Porch
  addWindow(-3.4, -4.7, 1.15, 1.25, 0, true);
  addWindow(-0.2, -4.7, 1.15, 1.25, 0, true);
  // Breakfast Nook bay windows overlooking Back Porch & Pool
  addWindow(2.9, -4.7, 0.75, 1.1, 0, false);
  addWindow(3.85, -4.7, 0.75, 1.1, 0, false);
  addWindow(4.8, -4.7, 0.75, 1.1, 0, false);
  // Garage rear window
  addWindow(8.5, -7.2, 0.82, 1.05, 0, false);

  // Front Door + Sidelights + Front Porch Brick Columns
  const frontDoorGroup = new THREE.Group();
  const frontDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.85, 0.10), darkWoodMat);
  frontDoorLeaf.position.set(-2.05, 1.05, 5.3);
  frontDoorGroup.add(frontDoorLeaf);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), stainlessMat);
  doorHandle.position.set(-1.76, 1.0, 5.36);
  frontDoorGroup.add(doorHandle);
  houseGroup.add(frontDoorGroup);

  // Front Porch Brick Columns & Sconces
  [-2.95, -1.15].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, WALL_H, 0.32), brickMat);
    col.position.set(cx, WALL_H * 0.5 + 0.12, 6.45);
    col.castShadow = true;
    houseGroup.add(col);
  });
  [-2.58, -1.52].forEach((sx) => {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.11), fixtureMeshes.exterior);
    lantern.position.set(sx, 1.48, 5.44);
    houseGroup.add(lantern);
  });

  // Back Porch Brick Columns (matching Blueprint "Brick Col")
  [-5.7, -1.8, 1.4, 4.6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, WALL_H, 0.32), brickMat);
    col.position.set(cx, WALL_H * 0.5 + 0.12, -7.05);
    col.castShadow = true;
    houseGroup.add(col);
  });

  // 6. Animated 16'x7' Overhead Garage Door (East wall, X = 10.5, Z = -3.4)
  const garageDoorGroup = new THREE.Group();
  garageDoorGroup.position.set(10.5, 0.14, -3.4);
  for (let p = 0; p < 4; p++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.44, 3.88), trimWhiteMat);
    panel.position.set(0, 0.23 + p * 0.46, 0);
    panel.castShadow = true;
    garageDoorGroup.add(panel);
  }
  houseGroup.add(garageDoorGroup);

  // 7. Interior Multi-Part Composite Furniture Groups (Grounded flush on floor y=0.14)
  const FLOOR_Y = 0.14;

  // Living Room: Area Rug, L-Sectional Sofa, Coffee Table, Built-ins, Gas Fireplace + Flame
  const livingFurn = new THREE.Group();
  livingFurn.position.set(-1.8, FLOOR_Y, -0.9);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 2.2), new THREE.MeshStandardMaterial({ color: 0x9b9287, roughness: 0.96 }));
  rug.position.set(0, 0.01, 0);
  livingFurn.add(rug);

  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.85), fabricNavyMat);
  sofaBase.position.set(0, 0.16, 0.75);
  sofaBase.castShadow = true;
  livingFurn.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.2), fabricNavyMat);
  sofaBack.position.set(0, 0.4, 1.08);
  livingFurn.add(sofaBack);
  const sofaChaise = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.32, 1.45), fabricNavyMat);
  sofaChaise.position.set(-0.7, 0.16, 0.45);
  livingFurn.add(sofaChaise);
  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.65), warmOakMat);
  coffeeTable.position.set(0.15, 0.13, -0.15);
  coffeeTable.castShadow = true;
  livingFurn.add(coffeeTable);
  houseGroup.add(livingFurn);

  // Living Room Rear Gas Fireplace (X = -1.8, Z = -4.55)
  const fpGroup = new THREE.Group();
  fpGroup.position.set(-1.8, FLOOR_Y, -4.45);
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.55), new THREE.MeshStandardMaterial({ color: 0x7b7369, roughness: 0.7 }));
  hearth.position.set(0, 0.08, 0);
  fpGroup.add(hearth);
  const mantleBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.35, 0.42), brickMat);
  mantleBox.position.set(0, 0.75, -0.05);
  fpGroup.add(mantleBox);
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.22), darkMetalMat);
  firebox.position.set(0, 0.44, 0.08);
  fpGroup.add(firebox);

  const fireplaceFlame = new THREE.Group();
  fireplaceFlame.position.set(0, 0.3, 0.14);
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffa030,
    emissive: 0xff6b1a,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });
  for (let f = -1; f <= 1; f++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 7), flameMat);
    cone.position.set(f * 0.14, 0.12, 0);
    fireplaceFlame.add(cone);
  }
  fpGroup.add(fireplaceFlame);
  houseGroup.add(fpGroup);

  // Kitchen: Angled Eating Bar Peninsula, Countertops, Sink, Cooktop, Fridge, Pantry
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(3.0, FLOOR_Y, -0.4);
  // Back & right counter run
  const backCounter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.76, 0.65), warmOakMat);
  backCounter.position.set(0.2, 0.38, -0.8);
  kitchenGroup.add(backCounter);
  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.06, 0.68), graniteMat);
  backCounterTop.position.set(0.2, 0.78, -0.8);
  kitchenGroup.add(backCounterTop);

  // Angled eating bar peninsula facing Living Room
  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 0.85), warmOakMat);
  islandBase.position.set(-0.75, 0.39, 0.35);
  islandBase.rotation.y = 0.28;
  kitchenGroup.add(islandBase);
  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.02), graniteMat);
  islandTop.position.set(-0.75, 0.8, 0.35);
  islandTop.rotation.y = 0.28;
  kitchenGroup.add(islandTop);

  // Stainless Refrigerator
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.75, 0.75), stainlessMat);
  fridge.position.set(1.3, 0.88, -0.8);
  fridge.castShadow = true;
  kitchenGroup.add(fridge);

  // Bar stools along eating bar
  [-1.3, -0.75, -0.2].forEach((bx, idx) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 12), darkWoodMat);
    stool.position.set(bx, 0.28, 0.95 - idx * 0.12);
    kitchenGroup.add(stool);
  });
  houseGroup.add(kitchenGroup);

  // Breakfast Nook Table & Chairs
  const bfastTable = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), warmOakMat);
  bfastTable.position.set(3.2, FLOOR_Y + 0.66, -3.5);
  houseGroup.add(bfastTable);
  const bfastPed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.65, 12), warmOakMat);
  bfastPed.position.set(3.2, FLOOR_Y + 0.33, -3.5);
  houseGroup.add(bfastPed);

  // Formal Dining Table + 6 Chairs
  const diningTable = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 0.95), darkWoodMat);
  diningTable.position.set(1.1, FLOOR_Y + 0.66, 3.3);
  diningTable.castShadow = true;
  houseGroup.add(diningTable);
  for (let i = -1; i <= 1; i++) {
    [-0.62, 0.62].forEach((dz) => {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), fabricLightMat);
      chair.position.set(1.1 + i * 0.58, FLOOR_Y + 0.21, 3.3 + dz);
      houseGroup.add(chair);
    });
  }

  // Master Bedroom: King Bed, Headboard, Nightstands + Lamps
  const masterBed = new THREE.Group();
  masterBed.position.set(-8.5, FLOOR_Y, -5.0);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.35, 2.0), darkWoodMat);
  bedFrame.position.set(0, 0.18, 0);
  masterBed.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.25, 1.9), fabricLightMat);
  mattress.position.set(0, 0.42, 0.03);
  masterBed.add(mattress);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 0.12), darkWoodMat);
  headboard.position.set(0, 0.55, -0.96);
  masterBed.add(headboard);
  [-1.15, 1.15].forEach((nx) => {
    const ns = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.42), darkWoodMat);
    ns.position.set(nx, 0.24, -0.78);
    masterBed.add(ns);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.22, 12), fixtureMeshes.master);
    shade.position.set(nx, 0.65, -0.78);
    masterBed.add(shade);
  });
  houseGroup.add(masterBed);

  // Master Bath: 6' Garden Tub, Dual Vanities, Tile Shower
  const gardenTub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.45, 20), porcelainMat);
  gardenTub.scale.set(1.0, 1.0, 1.5);
  gardenTub.position.set(-9.6, FLOOR_Y + 0.22, -0.6);
  houseGroup.add(gardenTub);
  const vanityL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.52), warmOakMat);
  vanityL.position.set(-8.1, FLOOR_Y + 0.36, 0.9);
  houseGroup.add(vanityL);

  // Study: Executive Desk + Chair + Bookcase
  const studyDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.68, 0.68), darkWoodMat);
  studyDesk.position.set(-4.5, FLOOR_Y + 0.34, 4.1);
  houseGroup.add(studyDesk);

  // Bedroom 2 & Bedroom 3 Beds
  const bed2 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 1.75), fabricLightMat);
  bed2.position.set(4.85, FLOOR_Y + 0.22, 4.3);
  houseGroup.add(bed2);
  const bed3 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 1.75), fabricLightMat);
  bed3.position.set(9.15, FLOOR_Y + 0.22, 3.1);
  houseGroup.add(bed3);

  // Garage: Parked Black Pickup Truck (composite 6-part model matching Photo 1!)
  const truck = new THREE.Group();
  truck.position.set(8.5, FLOOR_Y, -3.5);
  const truckPaint = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.25, metalness: 0.78 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.85, metalness: 0.05 });
  const truckBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 1.48), truckPaint);
  truckBody.position.set(0, 0.52, 0);
  truckBody.castShadow = true;
  truck.add(truckBody);
  const truckCab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.58, 1.42), truckPaint);
  truckCab.position.set(-0.25, 1.05, 0);
  truck.add(truckCab);
  const truckWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 1.36), glassMat);
  truckWindshield.position.set(-0.25, 1.05, 0);
  truck.add(truckWindshield);
  [[-1.05, -0.72], [-1.05, 0.72], [1.05, -0.72], [1.05, 0.72]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.28, wz);
    truck.add(wheel);
  });
  houseGroup.add(truck);

  // 8. Ceiling Fixture Orbs & Interior Room PointLights
  function makeCeilingPendant(x: number, z: number, mat: THREE.MeshStandardMaterial) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), mat);
    orb.position.set(x, WALL_H + 0.05, z);
    houseGroup.add(orb);
  }
  makeCeilingPendant(-1.2, -1.2, fixtureMeshes.living);
  makeCeilingPendant(2.8, -0.5, fixtureMeshes.kitchen);
  makeCeilingPendant(3.2, -3.5, fixtureMeshes.kitchen);
  makeCeilingPendant(-8.2, -5.0, fixtureMeshes.master);
  makeCeilingPendant(1.1, 3.3, fixtureMeshes.eastWing);
  makeCeilingPendant(4.85, 3.8, fixtureMeshes.eastWing);

  const roomLights = {
    living: new THREE.PointLight(0xffd79b, 2.2, 11, 1.6),
    kitchen: new THREE.PointLight(0xffe7bd, 2.2, 10, 1.6),
    master: new THREE.PointLight(0xffcc88, 1.8, 10, 1.6),
    eastWing: new THREE.PointLight(0xffdca8, 1.6, 12, 1.6),
    frontPorch: new THREE.PointLight(0xffc06a, 1.6, 8, 1.7),
    backPorch: new THREE.PointLight(0xffcf87, 1.8, 11, 1.6),
  };
  roomLights.living.position.set(-1.2, 2.35, -1.2);
  roomLights.kitchen.position.set(2.9, 2.35, -1.2);
  roomLights.master.position.set(-8.2, 2.35, -4.6);
  roomLights.eastWing.position.set(4.5, 2.35, 3.4);
  roomLights.frontPorch.position.set(-2.05, 2.0, 5.8);
  roomLights.backPorch.position.set(-0.5, 2.1, -6.0);
  Object.values(roomLights).forEach((l) => houseGroup.add(l));

  // Gas Fireplace PointLight
  const fireplaceLight = new THREE.PointLight(0xff7722, 1.6, 6.5, 1.8);
  fireplaceLight.position.set(-1.8, 0.75, -4.1);
  houseGroup.add(fireplaceLight);

  // 9. Thermal Zone Overlay Meshes (Toggled on in Thermal Mode)
  function createThermalOverlay(x: number, z: number, w: number, d: number): THREE.MeshBasicMaterial {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, FLOOR_Y + 0.03, z);
    houseGroup.add(mesh);
    return mat;
  }

  const thermalOverlays: Record<HvacZoneId, THREE.MeshBasicMaterial> = {
    living: createThermalOverlay(0.8, -1.5, 8.2, 6.5),
    master: createThermalOverlay(-8.2, -2.4, 4.5, 9.4),
    east: createThermalOverlay(4.2, 3.4, 12.6, 4.6),
  };

  // 10. Hipped & Gabled Roof Assembly (Matches Photo 1 Charcoal Shingles + 3 Front Gables)
  const ROOF_BASE_Y = WALL_H + 0.14;

  // Main hip roof over core footprint
  const mainHipGeo = new THREE.ConeGeometry(13.6, 3.2, 4);
  mainHipGeo.rotateY(Math.PI / 4);
  const mainHip = new THREE.Mesh(mainHipGeo, shingleMat);
  mainHip.scale.set(1.16, 1.0, 0.74);
  mainHip.position.set(0.0, ROOF_BASE_Y + 1.55, -0.5);
  mainHip.castShadow = true;
  mainHip.receiveShadow = true;
  roofGroup.add(mainHip);

  // Front Gables (Left Study Gable, Center Entry Porch Gable, Right Bedrm 2 Gable)
  function addFrontGable(cx: number, cz: number, width: number, height: number, depth: number, hasVent: boolean) {
    const gGroup = new THREE.Group();
    gGroup.position.set(cx, ROOF_BASE_Y, cz);

    const shape = new THREE.Shape();
    shape.moveTo(-width * 0.5, 0);
    shape.lineTo(width * 0.5, 0);
    shape.lineTo(0, height);
    shape.closePath();

    // Brick gable face
    const faceGeo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false });
    const face = new THREE.Mesh(faceGeo, brickMat);
    face.position.z = -depth;
    face.castShadow = true;
    gGroup.add(face);

    // Pitched shingle roof overhangs on left & right slopes
    const slopeLen = Math.hypot(width * 0.5 + 0.22, height);
    const slopeAngle = Math.atan2(height, width * 0.5);

    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.12, depth + 0.55), shingleMat);
      slope.position.set(side * (width * 0.25 + 0.05), height * 0.5 + 0.05, -depth * 0.5 + 0.15);
      slope.rotation.z = -side * slopeAngle;
      slope.castShadow = true;
      gGroup.add(slope);

      const fascia = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, 0.08), trimWhiteMat);
      fascia.position.set(side * (width * 0.25 + 0.05), height * 0.5 + 0.03, 0.44);
      fascia.rotation.z = -side * slopeAngle;
      gGroup.add(fascia);
    });

    if (hasVent) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 18), trimWhiteMat);
      vent.rotation.x = Math.PI / 2;
      vent.position.set(0, height * 0.54, 0.03);
      gGroup.add(vent);
    }

    roofGroup.add(gGroup);
  }

  // Left Study Gable (Photo 1 prominent left gable)
  addFrontGable(-4.45, 6.08, 3.2, 1.55, 2.8, true);
  // Center Front Entry Porch Gable
  addFrontGable(-2.05, 6.6, 2.35, 1.05, 1.8, false);
  // Right Bedrm 2 Gable (Photo 1 right-center gable)
  addFrontGable(4.85, 6.08, 3.2, 1.45, 2.8, true);

  // Rear Covered Porch Shed Roof
  const backPorchRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.14, 2.75), shingleMat);
  backPorchRoof.position.set(-0.55, ROOF_BASE_Y + 0.35, -5.95);
  backPorchRoof.rotation.x = -0.14;
  backPorchRoof.castShadow = true;
  roofGroup.add(backPorchRoof);

  houseGroup.add(roofGroup);

  return {
    houseGroup,
    roofGroup,
    garageDoorGroup,
    fireplaceFlame,
    fireplaceLight,
    roomLights,
    fixtureMeshes,
    thermalOverlays,
    clickTargets,
  };
}
