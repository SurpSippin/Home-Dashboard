import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createProceduralTextures } from '../scene/textures';
import { buildHouse } from '../scene/buildHouse';
import { buildBackyardPool } from '../scene/buildBackyardPool';
import {
  CAMERA_PRESETS,
  POOL_LIGHT_PRESETS,
  type CameraPresetId,
  type CutawayMode,
  type DevicesState,
  type HvacZoneId,
  type HvacZoneState,
  type LightingState,
  type PoolState,
  type TimeOfDay,
} from '../types/smartHome';

export interface ScenePinConfig {
  id: string;
  worldPos: [number, number, number];
  label: string;
  detail: string;
  active: boolean;
  accentHex: string;
  kind: 'pool-pump' | 'pool-heater' | 'pool-lights' | 'fireplace' | 'garage' | 'pavilion-tv' | 'front-lock' | 'thermostat';
}

export interface SceneViewportProps {
  cutawayMode: CutawayMode;
  timeOfDay: TimeOfDay;
  showThermal: boolean;
  showPins: boolean;
  cameraRequest: { id: CameraPresetId; position: [number, number, number]; target: [number, number, number]; seq: number } | null;
  zones: Record<HvacZoneId, HvacZoneState>;
  lighting: LightingState;
  pool: PoolState;
  devices: DevicesState;
  pins: ScenePinConfig[];
  onSelectRoom: (roomId: string) => void;
  onPinClick: (pin: ScenePinConfig) => void;
}

// Module-scope scratch variables for zero GC in animation loop
const _scratchVec = new THREE.Vector3();
const _targetSky = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _targetPoolColor = new THREE.Color();
const _targetZoneColor = new THREE.Color();

const TIME_PALETTES: Record<
  TimeOfDay,
  { sky: number; fogDensity: number; sunColor: number; sunIntensity: number; sunPos: [number, number, number]; hemiSky: number; hemiGround: number; hemiIntensity: number; exposure: number }
> = {
  day: {
    sky: 0xcbd9e8,
    fogDensity: 0.0085,
    sunColor: 0xfff5e4,
    sunIntensity: 2.35,
    sunPos: [18, 26, 16],
    hemiSky: 0xdbeafe,
    hemiGround: 0x4b533e,
    hemiIntensity: 0.85,
    exposure: 1.05,
  },
  sunset: {
    sky: 0x4f3b4a,
    fogDensity: 0.011,
    sunColor: 0xff9b54,
    sunIntensity: 1.75,
    sunPos: [-22, 9, 14],
    hemiSky: 0xfdba74,
    hemiGround: 0x2a2433,
    hemiIntensity: 0.55,
    exposure: 1.08,
  },
  twilight: {
    sky: 0x162033,
    fogDensity: 0.012,
    sunColor: 0x7da2d6,
    sunIntensity: 0.72,
    sunPos: [-14, 16, -18],
    hemiSky: 0x3b598a,
    hemiGround: 0x151922,
    hemiIntensity: 0.48,
    exposure: 1.15,
  },
  night: {
    sky: 0x0b101b,
    fogDensity: 0.013,
    sunColor: 0x5c7aa8,
    sunIntensity: 0.36,
    sunPos: [12, 20, -14],
    hemiSky: 0x26354d,
    hemiGround: 0x0b0e14,
    hemiIntensity: 0.32,
    exposure: 1.2,
  },
};

export const SceneViewport: React.FC<SceneViewportProps> = ({
  cutawayMode,
  timeOfDay,
  showThermal,
  showPins,
  cameraRequest,
  zones,
  lighting,
  pool,
  devices,
  pins,
  onSelectRoom,
  onPinClick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pinDomRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [contextLost, setContextLost] = useState(false);

  // Latest state ref so WebGL loop reads up-to-date React state without re-creating canvas
  const stateRef = useRef({
    cutawayMode,
    timeOfDay,
    showThermal,
    showPins,
    zones,
    lighting,
    pool,
    devices,
    pins,
  });
  stateRef.current = {
    cutawayMode,
    timeOfDay,
    showThermal,
    showPins,
    zones,
    lighting,
    pool,
    devices,
    pins,
  };

  const callbacksRef = useRef({ onSelectRoom });
  callbacksRef.current = { onSelectRoom };

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
  });

  useEffect(() => {
    if (cameraRequest) {
      cameraGoalRef.current.pos.set(...cameraRequest.position);
      cameraGoalRef.current.target.set(...cameraRequest.target);
      cameraGoalRef.current.active = true;
    }
  }, [cameraRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection via renderer string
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

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = TIME_PALETTES[stateRef.current.timeOfDay].exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const initialPal = TIME_PALETTES[stateRef.current.timeOfDay];
    scene.background = new THREE.Color(initialPal.sky);
    scene.fog = new THREE.FogExp2(initialPal.sky, initialPal.fogDensity);

    // Studio Environment Map (RoomEnvironment) on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 160);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minDistance = 5.5;
    controls.maxDistance = 44;

    controls.addEventListener('start', () => {
      cameraGoalRef.current.active = false;
    });

    // 3-Point Studio & Architectural Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialPal.hemiSky,
      initialPal.hemiGround,
      initialPal.hemiIntensity,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialPal.sunColor, initialPal.sunIntensity);
    sunLight.position.set(...initialPal.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 72;
    const d = 22;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x9ec5ff, 0.45);
    rimLight.position.set(-16, 12, -20);
    scene.add(rimLight);

    // Procedural Textures + House Cutaway + Backyard Pool & Pavilion
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const house = buildHouse(textures);
    const backyard = buildBackyardPool(textures);
    scene.add(house.houseGroup);
    scene.add(backyard.backyardGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting Setup (restricted to Layer 1 room/pool proxy targets)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    const clickTargets = [...house.clickTargets, ...backyard.clickTargets];
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownX = ev.clientX;
      pointerDownY = ev.clientY;
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY);
      if (dist > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length > 0 && hits[0].object.userData.roomId) {
        callbacksRef.current.onSelectRoom(String(hits[0].object.userData.roomId));
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Resize Handler
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation State
    let roofLiftCurrent = stateRef.current.cutawayMode === 'exterior' ? 0 : 5.2;
    let garageOpenCurrent = 0;
    let rippleAmpCurrent = 0.032;
    let prevTime = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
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
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      elapsed += dt;

      const s = stateRef.current;

      // 1. Camera preset damping
      if (cameraGoalRef.current.active) {
        const k = 1 - Math.exp(-5.2 * dt);
        camera.position.lerp(cameraGoalRef.current.pos, k);
        controls.target.lerp(cameraGoalRef.current.target, k);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.05 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.05
        ) {
          cameraGoalRef.current.active = false;
        }
      }
      controls.update();

      // 2. Time-of-day atmospheric & sun damping
      const pal = TIME_PALETTES[s.timeOfDay];
      const envLerp = 1 - Math.exp(-3.2 * dt);
      _targetSky.setHex(pal.sky);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_targetSky, envLerp);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_targetSky, envLerp);
        scene.fog.density = THREE.MathUtils.damp(scene.fog.density, pal.fogDensity, 3.2, dt);
      }
      _targetSunColor.setHex(pal.sunColor);
      sunLight.color.lerp(_targetSunColor, envLerp);
      sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, pal.sunIntensity, 3.2, dt);
      _scratchVec.set(...pal.sunPos);
      sunLight.position.lerp(_scratchVec, envLerp);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, pal.hemiIntensity, 3.2, dt);
      renderer.toneMappingExposure = THREE.MathUtils.damp(renderer.toneMappingExposure, pal.exposure, 3.2, dt);

      // 3. Roof cutaway mode damping
      const targetRoofY = s.cutawayMode === 'exterior' ? 0 : s.cutawayMode === 'lifted' ? 4.8 : 7.8;
      roofLiftCurrent = THREE.MathUtils.damp(roofLiftCurrent, targetRoofY, 6.0, dt);
      house.roofGroup.position.y = roofLiftCurrent;
      house.roofGroup.visible = !(s.cutawayMode === 'cutaway' && roofLiftCurrent > 5.8);

      // 4. Smart Room & Exterior Lighting
      const nightBoost = s.timeOfDay === 'night' ? 1.45 : s.timeOfDay === 'twilight' ? 1.25 : 0.85;
      house.roomLights.living.intensity = (s.lighting.living / 100) * 3.4 * nightBoost;
      house.fixtureMeshes.living.emissiveIntensity = (s.lighting.living / 100) * 2.2;

      house.roomLights.kitchen.intensity = (s.lighting.kitchen / 100) * 3.4 * nightBoost;
      house.fixtureMeshes.kitchen.emissiveIntensity = (s.lighting.kitchen / 100) * 2.2;

      house.roomLights.master.intensity = (s.lighting.master / 100) * 3.0 * nightBoost;
      house.fixtureMeshes.master.emissiveIntensity = (s.lighting.master / 100) * 2.0;

      house.roomLights.eastWing.intensity = (s.lighting.eastWing / 100) * 3.0 * nightBoost;
      house.fixtureMeshes.eastWing.emissiveIntensity = (s.lighting.eastWing / 100) * 2.0;

      house.roomLights.frontPorch.intensity = (s.lighting.exterior / 100) * 2.8 * nightBoost;
      house.roomLights.backPorch.intensity = (s.lighting.exterior / 100) * 3.2 * nightBoost;
      house.fixtureMeshes.exterior.emissiveIntensity = (s.lighting.exterior / 100) * 2.4;

      backyard.pavilionLight.intensity = (s.lighting.pavilion / 100) * 3.4 * nightBoost;
      backyard.pavilionFixtureMat.emissiveIntensity = (s.lighting.pavilion / 100) * 2.4;

      // 5. Devices: Garage Door, Gas Fireplace, Pavilion TV
      const targetGarageY = s.devices.garageDoorOpen ? 1.85 : 0;
      garageOpenCurrent = THREE.MathUtils.damp(garageOpenCurrent, targetGarageY, 4.5, dt);
      house.garageDoorGroup.position.y = 0.14 + garageOpenCurrent;
      house.garageDoorGroup.rotation.z = (garageOpenCurrent / 1.85) * 1.35;
      house.garageDoorGroup.position.x = 10.5 - (garageOpenCurrent / 1.85) * 0.95;

      house.fireplaceFlame.visible = s.devices.fireplaceOn;
      if (s.devices.fireplaceOn) {
        const flicker = 0.85 + Math.sin(elapsed * 14.0) * 0.12 + Math.cos(elapsed * 23.0) * 0.08;
        house.fireplaceFlame.scale.set(1, flicker, 1);
        house.fireplaceLight.intensity = 1.9 * flicker;
      } else {
        house.fireplaceLight.intensity = 0;
      }

      if (s.pool.pavilionTvOn) {
        const hue = (0.54 + Math.sin(elapsed * 0.45) * 0.08 + 1) % 1;
        backyard.pavilionTvScreenMat.emissive.setHSL(hue, 0.72, 0.46);
        backyard.pavilionTvScreenMat.emissiveIntensity = 1.45;
      } else {
        backyard.pavilionTvScreenMat.emissiveIntensity = 0.0;
      }

      // 6. Interactive Pool Systems (Pump, Waterfall Scuppers, Heater Steam, RGBW Lights, Dolphin Cleaner)
      const pumpActive = s.pool.pumpOn;
      const waterfallActive = pumpActive && s.pool.waterfallOn;
      const targetRipple = waterfallActive ? 0.036 : pumpActive ? 0.022 : 0.004;
      rippleAmpCurrent = THREE.MathUtils.damp(rippleAmpCurrent, targetRipple, 3.0, dt);

      backyard.waterUniforms.uTime.value = elapsed * (pumpActive ? 1.15 : 0.25);
      backyard.waterUniforms.uRippleAmp.value = rippleAmpCurrent;

      // Waterfall streams visibility & shimmer
      backyard.waterfallStreams.forEach((stream) => {
        stream.visible = waterfallActive;
      });
      if (waterfallActive) {
        backyard.waterfallMat.opacity = 0.62 + Math.sin(elapsed * 12) * 0.12;
      }

      // Pool RGBW Lights
      const lightPreset = POOL_LIGHT_PRESETS.find((p) => p.id === s.pool.lightColor) ?? POOL_LIGHT_PRESETS[0];
      _targetPoolColor.set(lightPreset.hex);
      const lightStrength = s.pool.lightsOn ? (s.pool.lightBrightness / 100) * (s.timeOfDay === 'day' ? 0.65 : 1.35) : 0;

      backyard.waterUniforms.uGlowColor.value.lerp(_targetPoolColor, envLerp);
      backyard.waterUniforms.uGlowStrength.value = THREE.MathUtils.damp(
        backyard.waterUniforms.uGlowStrength.value,
        s.pool.lightsOn ? (s.pool.lightBrightness / 100) * 0.72 : 0.05,
        5.0,
        dt,
      );

      backyard.poolLights.forEach((pl) => {
        pl.color.lerp(_targetPoolColor, envLerp);
        pl.intensity = THREE.MathUtils.damp(pl.intensity, lightStrength * 3.4, 5.0, dt);
      });
      backyard.poolLightLenses.forEach((mat) => {
        mat.color.lerp(_targetPoolColor, envLerp);
        mat.emissive.lerp(_targetPoolColor, envLerp);
        mat.emissiveIntensity = s.pool.lightsOn ? (s.pool.lightBrightness / 100) * 2.6 : 0.05;
      });

      // Pool Equipment Pad Status LEDs
      backyard.pumpLedMat.emissive.setHex(pumpActive ? 0x10b981 : 0x334155);
      backyard.pumpLedMat.emissiveIntensity = pumpActive ? 2.5 : 0.2;

      const isActivelyHeating = s.pool.heaterOn && s.pool.currentTemp < s.pool.targetTemp - 0.15;
      backyard.heaterLedMat.emissive.setHex(
        !s.pool.heaterOn ? 0x334155 : isActivelyHeating ? 0xf97316 : 0x06b6d4,
      );
      backyard.heaterLedMat.emissiveIntensity = s.pool.heaterOn ? 2.5 : 0.2;

      // Pool Heater Steam Particles
      const steamMat = backyard.steamParticles.material as THREE.PointsMaterial;
      const showSteam = s.pool.heaterOn && (isActivelyHeating || s.pool.currentTemp >= 85);
      steamMat.opacity = THREE.MathUtils.damp(steamMat.opacity, showSteam ? 0.42 : 0.0, 2.5, dt);
      if (steamMat.opacity > 0.02) {
        const posAttr = backyard.steamGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          let sy = posAttr.getY(i) + dt * 0.45;
          if (sy > 1.35) sy = 0.12;
          posAttr.setY(i, sy);
        }
        posAttr.needsUpdate = true;
      }

      // Dolphin Robotic Pool Cleaner gentle floor patrol
      if (s.pool.cleanerActive) {
        backyard.cleanerGroup.position.x = -0.8 + Math.sin(elapsed * 0.28) * 2.6;
        backyard.cleanerGroup.position.z = -11.3 + Math.sin(elapsed * 0.56) * 1.1;
        backyard.cleanerGroup.rotation.y = Math.cos(elapsed * 0.28) * 0.9;
      }

      // 7. Thermal Heatmap Overlay per HVAC Zone
      (['living', 'master', 'east'] as HvacZoneId[]).forEach((zId) => {
        const mat = house.thermalOverlays[zId];
        const z = s.zones[zId];
        const targetOpacity = s.showThermal ? 0.34 : 0.0;
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 5.5, dt);
        if (z.activeState === 'cooling') _targetZoneColor.setHex(0x38bdf8);
        else if (z.activeState === 'heating') _targetZoneColor.setHex(0xf97316);
        else _targetZoneColor.setHex(0x10b981);
        mat.color.lerp(_targetZoneColor, 1 - Math.exp(-5 * dt));
      });

      // 8. Project 3D Interactive Device Status Pins directly onto DOM elements (Zero React Re-Renders!)
      const viewW = container?.clientWidth || window.innerWidth;
      const viewH = container?.clientHeight || window.innerHeight;
      for (const pin of s.pins) {
        const el = pinDomRefs.current[pin.id];
        if (!el) continue;
        if (!s.showPins) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _scratchVec.set(pin.worldPos[0], pin.worldPos[1], pin.worldPos[2]).project(camera);
        if (_scratchVec.z > 1 || _scratchVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          const sx = (_scratchVec.x * 0.5 + 0.5) * viewW;
          const sy = (-_scratchVec.y * 0.5 + 0.5) * viewH;
          if (sx < 40 || sx > viewW - 40 || sy < 68 || sy > viewH - 165) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envTex.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Lightweight Projected 3D Device Status Pins (Solid dark surface, no backdrop-filter, no pulsing dots) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {pins.map((pin) => (
          <button
            key={pin.id}
            ref={(el) => {
              pinDomRefs.current[pin.id] = el;
            }}
            type="button"
            onClick={() => onPinClick(pin)}
            style={{
              opacity: 0,
              borderColor: pin.active ? pin.accentHex : 'rgba(148, 163, 184, 0.25)',
            }}
            className="absolute top-0 left-0 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0d1118]/92 border text-left shadow-lg transition-opacity duration-150 hover:bg-[#161c28] focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <span
              className="w-2 h-2 rounded-sm shrink-0"
              style={{ backgroundColor: pin.active ? pin.accentHex : '#64748b' }}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium text-slate-100 whitespace-nowrap leading-none">
              {pin.label}
            </span>
            <span className="font-mono-tabular text-[11px] text-slate-300 whitespace-nowrap leading-none">
              {pin.detail}
            </span>
          </button>
        ))}
      </div>

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b0e14]/95 text-slate-200">
          <div className="text-center space-y-2 px-6">
            <p className="font-display text-lg font-semibold">3D Viewport Paused</p>
            <p className="text-sm text-slate-400">WebGL context is recovering. Refresh if it does not resume automatically.</p>
          </div>
        </div>
      )}
    </div>
  );
};
