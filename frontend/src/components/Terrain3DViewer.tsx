import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Box,
  Camera,
  Download,
  Eye,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
} from "lucide-react";
import { assetUrl } from "../lib/api";
import type { ChangeMapResponse, LiveSatelliteFeed } from "../types";

interface Terrain3DViewerProps {
  data: ChangeMapResponse | null;
  liveFeed: LiveSatelliteFeed | null;
  loadingLive: boolean;
}

type TextureSource = "s2_after" | "s2_before" | "s1_vv" | "terradiff";
type CameraPreset = "oblique" | "top" | "section";

interface PitStageSpec {
  stage: number;
  year: string;
  label: string;
  depthFactor: number;
  radiusFactor: number;
  description: string;
}

const PIT_STAGES: PitStageSpec[] = [
  {
    stage: 0,
    year: "2020",
    label: "Baseline Pit",
    depthFactor: 0.36,
    radiusFactor: 0.48,
    description: "Pre-expansion footprint inside sanctioned lease boundary.",
  },
  {
    stage: 1,
    year: "2022",
    label: "Pit Stage 1",
    depthFactor: 0.54,
    radiusFactor: 0.64,
    description: "Initial bench deepening & haul-road widening.",
  },
  {
    stage: 2,
    year: "2024",
    label: "Pit Stage 2",
    depthFactor: 0.72,
    radiusFactor: 0.78,
    description: "Overburden dump expansion toward northeast buffer.",
  },
  {
    stage: 3,
    year: "2025",
    label: "Pit Stage 3",
    depthFactor: 0.88,
    radiusFactor: 0.91,
    description: "SAR backscatter flags peripheral canopy clearing.",
  },
  {
    stage: 4,
    year: "2026",
    label: "Pit Stage Final",
    depthFactor: 1.0,
    radiusFactor: 1.0,
    description: "Current multi-bench excavation & boundary check footprint.",
  },
];

function computeElevation(
  nx: number,
  nz: number,
  siteId: string,
  stageSpec: PitStageSpec,
  reliefScale: number
): number {
  const seedShift =
    siteId === "ballari_south" ? 0.8 : siteId === "jharia_west" ? -0.6 : 0.0;
  // Natural rolling ridge background
  const ridge =
    0.55 * Math.sin(nx * 2.4 + seedShift) * Math.cos(nz * 2.1 - seedShift) +
    0.25 * Math.cos((nx + nz) * 4.0) +
    0.12 * Math.sin(nx * 7.5) * Math.sin(nz * 6.5);

  // Stepped open-pit excavation bowl (off-center elliptical benches)
  const px = (nx - 0.08) / (0.44 * stageSpec.radiusFactor);
  const pz = (nz + 0.04) / (0.36 * stageSpec.radiusFactor);
  const pitDist = Math.sqrt(px * px + pz * pz);

  let pitOffset = 0;
  if (pitDist < 1.0) {
    const rawDepth = (1.0 - pitDist) * 2.75 * stageSpec.depthFactor;
    // Terraced mining benches (5 steps)
    const benches = Math.floor(rawDepth * 2.2) / 2.2;
    pitOffset = -(rawDepth * 0.45 + benches * 0.55);
  } else if (pitDist < 1.38) {
    // Raised overburden spoil dump rim around pit
    const rim = Math.sin(((pitDist - 1.0) / 0.38) * Math.PI);
    pitOffset = rim * 0.58 * stageSpec.depthFactor;
  }

  // Diagonal river / pit-lake depression
  const channelDist = Math.abs(nz - 0.42 * nx + 0.42);
  const channel = channelDist < 0.14 ? -(0.14 - channelDist) * 2.4 : 0;

  return (ridge * 0.75 + pitOffset + channel) * reliefScale;
}

export function Terrain3DViewer({
  data,
  liveFeed,
  loadingLive,
}: Terrain3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const terrainMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const wireframeMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const terrainGeoRef = useRef<THREE.PlaneGeometry | null>(null);
  const blockGroupRef = useRef<THREE.Group | null>(null);
  const collarGroupRef = useRef<THREE.Group | null>(null);
  const leaseGroupRef = useRef<THREE.Group | null>(null);
  const cutawayWallRef = useRef<THREE.Mesh | null>(null);
  const calloutRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [textureSource, setTextureSource] = useState<TextureSource>("s2_after");
  const [stageIndex, setStageIndex] = useState(4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reliefScale, setReliefScale] = useState(1.35);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("oblique");
  const [autoOrbit, setAutoOrbit] = useState(true);

  const [showVoxels, setShowVoxels] = useState(true);
  const [showBoreholes, setShowBoreholes] = useState(true);
  const [showLeaseFence, setShowLeaseFence] = useState(true);
  const [showContours, setShowContours] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [textureStatus, setTextureStatus] = useState("Ready");

  const stageSpec = PIT_STAGES[stageIndex] ?? PIT_STAGES[4];
  const stageRef = useRef(stageSpec);
  const reliefRef = useRef(reliefScale);
  const presetRef = useRef(cameraPreset);
  const autoOrbitRef = useRef(autoOrbit);
  const showLabelsRef = useRef(showLabels);

  stageRef.current = stageSpec;
  reliefRef.current = reliefScale;
  presetRef.current = cameraPreset;
  autoOrbitRef.current = autoOrbit;
  showLabelsRef.current = showLabels;

  // Auto-advance Pit Stage animation when playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % PIT_STAGES.length);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const resolvedTextureUrl = useMemo(() => {
    if (!data) return null;
    if (textureSource === "s2_after" && liveFeed?.images.s2_after) {
      return assetUrl(liveFeed.images.s2_after);
    }
    if (textureSource === "s2_before" && liveFeed?.images.s2_before) {
      return assetUrl(liveFeed.images.s2_before);
    }
    if (textureSource === "s1_vv" && liveFeed?.images.s1_vv) {
      return assetUrl(liveFeed.images.s1_vv);
    }
    if (textureSource === "terradiff") {
      return assetUrl(data.metrics.overlays.combined);
    }
    return assetUrl(data.metrics.after_image);
  }, [data, liveFeed, textureSource]);

  const calloutAnchors = useMemo(() => {
    if (!data) return [];
    const { site, metrics } = data;
    return [
      {
        title: "Main Open-Pit Bench",
        sub: `${stageSpec.label} (${stageSpec.year})`,
        pos: new THREE.Vector3(0.7, 0.3, -0.3),
        accent: "#C93B52",
      },
      {
        title: "Outside-Lease Check",
        sub: `${metrics.outside_boundary_ha} ha flagged`,
        pos: new THREE.Vector3(2.9, 1.35, -2.3),
        accent: "#F5EFE6",
      },
      {
        title: site.nearest_community.name,
        sub: `${site.nearest_community.distance_km} km buffer`,
        pos: new THREE.Vector3(-3.3, 1.15, 2.5),
        accent: "#C93B52",
      },
      {
        title: "Proposed Restoration Zone",
        sub: `${metrics.reclaimed_detected_ha} ha active`,
        pos: new THREE.Vector3(-2.1, 1.05, -2.5),
        accent: "#F5EFE6",
      },
    ];
  }, [data, stageSpec.label, stageSpec.year]);

  const anchorsRef = useRef(calloutAnchors);
  anchorsRef.current = calloutAnchors;

  // Initialize Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !data) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#16070B");
    scene.fog = new THREE.FogExp2("#16070B", 0.032);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 460;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(8.6, 7.2, 9.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 4.5;
    controls.maxDistance = 24;
    controls.autoRotate = autoOrbitRef.current;
    controls.autoRotateSpeed = 0.7;
    controlsRef.current = controls;

    // Burgundy & Cream Studio Lighting
    const ambient = new THREE.AmbientLight("#F5EFE6", 0.72);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight("#FFF5EB", 1.55);
    sunLight.position.set(10, 14, 8);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight("#C93B52", 0.65);
    rimLight.position.set(-10, 6, -9);
    scene.add(rimLight);

    // Subtle spatial grid underneath terrain
    const grid = new THREE.GridHelper(14, 28, "#C93B52", "#3A1520");
    grid.position.y = -2.45;
    scene.add(grid);

    // Primary Satellite-Draped Terrain Mesh (10x10 units, 88x88 segments)
    const planeGeo = new THREE.PlaneGeometry(10, 10, 88, 88);
    planeGeo.rotateX(-Math.PI / 2);
    terrainGeoRef.current = planeGeo;

    const terrainMat = new THREE.MeshStandardMaterial({
      color: "#F5EFE6",
      roughness: 0.85,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    terrainMatRef.current = terrainMat;

    const terrainMesh = new THREE.Mesh(planeGeo, terrainMat);
    scene.add(terrainMesh);

    // Topographic Contour Wireframe Overlay
    const wireMat = new THREE.MeshBasicMaterial({
      color: "#F5EFE6",
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    wireframeMatRef.current = wireMat;
    const wireMesh = new THREE.Mesh(planeGeo, wireMat);
    wireMesh.position.y = 0.015;
    scene.add(wireMesh);

    // Cross-section geological face (shown in Section preset)
    const wallGeo = new THREE.PlaneGeometry(10, 3.2);
    const wallMat = new THREE.MeshStandardMaterial({
      color: "#3E1220",
      roughness: 0.9,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
    });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(0, -1.1, 0);
    wallMesh.visible = false;
    scene.add(wallMesh);
    cutawayWallRef.current = wallMesh;

    // 3D Environmental Block Model Group (Inventum3D-inspired voxels)
    const blockGroup = new THREE.Group();
    scene.add(blockGroup);
    blockGroupRef.current = blockGroup;

    // Borehole / Environmental Monitoring Pins Group (Drill Collars)
    const collarGroup = new THREE.Group();
    scene.add(collarGroup);
    collarGroupRef.current = collarGroup;

    // Sanctioned Legal Lease Boundary 3D Fence
    const leaseGroup = new THREE.Group();
    scene.add(leaseGroup);
    leaseGroupRef.current = leaseGroup;

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.autoRotate = autoOrbitRef.current && presetRef.current !== "top";
      controls.update();
      renderer.render(scene, camera);

      // Update floating 3D->2D callout tag positions smoothly
      const w = container.clientWidth;
      const h = container.clientHeight;
      anchorsRef.current.forEach((anchor, idx) => {
        const el = calloutRefs.current[idx];
        if (!el) return;
        if (!showLabelsRef.current) {
          el.style.opacity = "0";
          return;
        }
        tempVec.copy(anchor.pos);
        tempVec.project(camera);
        if (tempVec.z > 1) {
          el.style.opacity = "0";
          return;
        }
        const x = (tempVec.x * 0.5 + 0.5) * w;
        const y = (-tempVec.y * 0.5 + 0.5) * h;
        el.style.opacity = "1";
        el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      planeGeo.dispose();
      terrainMat.dispose();
      wireMat.dispose();
      wallGeo.dispose();
      wallMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [data?.site.id]);

  // Update Terrain Elevation + Block Voxels + Boreholes + Lease Fence when Site/Stage/Relief/Cutaway change
  useEffect(() => {
    const geo = terrainGeoRef.current;
    const blockGroup = blockGroupRef.current;
    const collarGroup = collarGroupRef.current;
    const leaseGroup = leaseGroupRef.current;
    const wallMesh = cutawayWallRef.current;
    if (!geo || !blockGroup || !collarGroup || !leaseGroup || !data) return;

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const isSection = cameraPreset === "section";

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = x / 5.0;
      const nz = z / 5.0;
      let y = computeElevation(nx, nz, data.site.id, stageSpec, reliefScale);
      if (isSection && z > 0.05) {
        y = -2.42;
      }
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    if (wallMesh) {
      wallMesh.visible = isSection;
    }

    // Rebuild 3D Environmental Block Model Voxels inside/around pit
    while (blockGroup.children.length > 0) {
      const child = blockGroup.children[0] as THREE.Mesh;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      blockGroup.remove(child);
    }

    const boxGeo = new THREE.BoxGeometry(0.24, 0.18, 0.24);
    const matActive = new THREE.MeshStandardMaterial({
      color: "#C93B52",
      emissive: "#5C1324",
      roughness: 0.4,
    });
    const matRisk = new THREE.MeshStandardMaterial({
      color: "#F59E0B",
      roughness: 0.45,
    });
    const matReclaimed = new THREE.MeshStandardMaterial({
      color: "#10B981",
      roughness: 0.45,
    });
    const matWater = new THREE.MeshStandardMaterial({
      color: "#38BDF8",
      roughness: 0.3,
    });

    for (let gx = -8; gx <= 8; gx++) {
      for (let gz = -7; gz <= 7; gz++) {
        const x = gx * 0.32 + 0.3;
        const z = gz * 0.32 - 0.15;
        if (isSection && z > 0) continue;
        const nx = x / 5.0;
        const nz = z / 5.0;
        const px = (nx - 0.08) / (0.44 * stageSpec.radiusFactor);
        const pz = (nz + 0.04) / (0.36 * stageSpec.radiusFactor);
        const d = Math.sqrt(px * px + pz * pz);
        if (d > 1.25) continue;

        const ySurf = computeElevation(nx, nz, data.site.id, stageSpec, reliefScale);
        let mat = matActive;
        if (d < 0.35 && stageSpec.stage >= 2) mat = matWater;
        else if (nx < -0.18 && nz < -0.1) mat = matReclaimed;
        else if (d > 0.92) mat = matRisk;

        const voxel = new THREE.Mesh(boxGeo, mat);
        voxel.position.set(x, ySurf - 0.18, z);
        blockGroup.add(voxel);
      }
    }

    // Rebuild Monitoring Boreholes / Drill Collars
    while (collarGroup.children.length > 0) {
      const child = collarGroup.children[0] as THREE.Mesh;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      collarGroup.remove(child);
    }

    const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.45, 8);
    const tipGeo = new THREE.SphereGeometry(0.09, 10, 10);
    const rodMat = new THREE.MeshBasicMaterial({ color: "#F5EFE6" });
    const tipMat = new THREE.MeshBasicMaterial({ color: "#C93B52" });

    const collarCoords = [
      [0.4, -0.2],
      [1.3, 0.6],
      [-0.8, 0.9],
      [2.1, -1.5],
      [-1.7, -1.3],
      [0.1, -1.8],
      [2.5, 1.2],
      [-2.6, 1.8],
    ];
    collarCoords.forEach(([cx, cz]) => {
      if (isSection && cz > 0) return;
      const ySurf = computeElevation(cx / 5.0, cz / 5.0, data.site.id, stageSpec, reliefScale);
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(cx, ySurf + 0.55, cz);
      collarGroup.add(rod);

      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.set(cx, ySurf + 1.28, cz);
      collarGroup.add(tip);
    });

    // Rebuild Sanctioned Legal Lease Boundary 3D Fence from real coordinates
    while (leaseGroup.children.length > 0) {
      const child = leaseGroup.children[0] as THREE.Line;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      leaseGroup.remove(child);
    }

    const [[latMin, lonMin], [latMax, lonMax]] = data.site.bounds;
    const pts: THREE.Vector3[] = [];
    const ring = [...data.site.lease_boundary, data.site.lease_boundary[0]];
    ring.forEach(([lat, lon]) => {
      const u = (lon - lonMin) / (lonMax - lonMin || 1);
      const v = 1.0 - (lat - latMin) / (latMax - latMin || 1);
      const wx = (u - 0.5) * 10;
      const wz = (v - 0.5) * 10;
      const wy = computeElevation(wx / 5.0, wz / 5.0, data.site.id, stageSpec, reliefScale) + 0.22;
      pts.push(new THREE.Vector3(wx, wy, wz));
    });
    const fenceGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const fenceMat = new THREE.LineBasicMaterial({
      color: "#C93B52",
      linewidth: 2,
    });
    leaseGroup.add(new THREE.Line(fenceGeo, fenceMat));
  }, [data, stageSpec, reliefScale, cameraPreset]);

  // Toggle layer visibility cleanly without rebuilding meshes
  useEffect(() => {
    if (blockGroupRef.current) blockGroupRef.current.visible = showVoxels;
    if (collarGroupRef.current) collarGroupRef.current.visible = showBoreholes;
    if (leaseGroupRef.current) leaseGroupRef.current.visible = showLeaseFence;
    if (wireframeMatRef.current) wireframeMatRef.current.visible = showContours;
  }, [showVoxels, showBoreholes, showLeaseFence, showContours]);

  // Apply Camera Preset transitions
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (cameraPreset === "top") {
      cam.position.set(0.01, 13.5, 0.01);
      ctrl.target.set(0, -0.3, 0);
    } else if (cameraPreset === "section") {
      cam.position.set(0.2, 3.6, 11.2);
      ctrl.target.set(0, -0.6, -0.6);
    } else {
      cam.position.set(8.6, 7.2, 9.4);
      ctrl.target.set(0, -0.4, 0);
    }
    ctrl.update();
  }, [cameraPreset]);

  // Load Satellite Texture via CORS-safe Blob URL -> Three.js Texture
  useEffect(() => {
    const mat = terrainMatRef.current;
    if (!mat || !resolvedTextureUrl) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    setTextureStatus("Loading satellite texture...");

    fetch(resolvedTextureUrl, { mode: "cors" })
      .then((res) => {
        if (!res.ok) throw new Error("Texture load failed");
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          if (cancelled || !terrainMatRef.current) return;
          const tex = new THREE.Texture(img);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          terrainMatRef.current.map = tex;
          terrainMatRef.current.needsUpdate = true;
          setTextureStatus("Live Texture Mapped");
        };
        img.src = objectUrl;
      })
      .catch(() => {
        if (!cancelled) setTextureStatus("Procedural Relief Mode");
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [resolvedTextureUrl]);

  const handleDownloadSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer || !data) return;
    const dataUrl = renderer.domElement.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${data.site.id}_3d_terrain_${stageSpec.year}.png`;
    a.click();
  };

  const handleExportModelJson = () => {
    if (!data) return;
    const payload = {
      site_id: data.site.id,
      site_name: data.site.name,
      bounds: data.site.bounds,
      lease_boundary: data.site.lease_boundary,
      stage: stageSpec,
      metrics: data.metrics,
      live_scenes: {
        sentinel2_2020: liveFeed?.sentinel2_before.scene?.id ?? null,
        sentinel2_latest: liveFeed?.sentinel2_after.scene?.id ?? null,
        sentinel1_sar: liveFeed?.sentinel1_sar.scene?.id ?? null,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.site.id}_3d_pit_model.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/85">
        <p className="font-mono text-sm text-[#CBBBAE]">
          Initializing 3D WebGL Terrain Engine...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-4 shadow-lg shadow-black/45">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F5EFE6]">
            <Box className="h-4 w-4 text-[#C93B52]" aria-hidden="true" />
            3D Mine Terrain, Pit Stage &amp; Subsurface Twin — {data.site.name}
          </h3>
          <p className="mt-0.5 text-xs text-[#CBBBAE]">
            Drag to orbit 360°, scroll to zoom, toggle subsurface environmental blocks &amp; monitoring boreholes, or scrub pit expansion stages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#F5EFE6]/20 bg-[#16070B] px-3 py-1 font-mono text-[11px] text-[#F5EFE6]">
            {loadingLive ? "Fetching Satellite..." : textureStatus}
          </span>
          <button
            type="button"
            onClick={handleDownloadSnapshot}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C93B52]/65 bg-[#9E1B32] px-3 py-1.5 text-xs font-semibold text-[#F5EFE6] transition hover:bg-[#C93B52]"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Export 3D PNG
          </button>
          <button
            type="button"
            onClick={handleExportModelJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5EFE6]/20 bg-[#16070B] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] transition hover:border-[#C93B52]"
          >
            <Download className="h-3.5 w-3.5 text-[#C93B52]" aria-hidden="true" />
            Model JSON
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Controls Sidebar (left) + 3D WebGL Canvas (right) */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Interactive Controls (Urban-EXPORT + Inventum3D inspired) */}
        <aside className="space-y-4 rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-4 shadow-lg shadow-black/45 lg:col-span-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C93B52]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Satellite Surface Texture
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ["s2_after", "Sentinel-2 2026"],
                  ["s2_before", "Sentinel-2 2020"],
                  ["s1_vv", "Sentinel-1 SAR"],
                  ["terradiff", "TerraDiff Mask"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTextureSource(key)}
                  className={`rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                    textureSource === key
                      ? "border border-[#F5EFE6]/35 bg-[#9E1B32] font-semibold text-[#F5EFE6]"
                      : "border border-[#F5EFE6]/15 bg-[#16070B] text-[#F5EFE6]/80 hover:border-[#C93B52]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C93B52]">
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              Camera &amp; Section Mode
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["oblique", "3D Orbit"],
                  ["top", "Top-Down"],
                  ["section", "Cutaway"],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCameraPreset(preset)}
                  className={`rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                    cameraPreset === preset
                      ? "border border-[#F5EFE6]/35 bg-[#9E1B32] font-semibold text-[#F5EFE6]"
                      : "border border-[#F5EFE6]/15 bg-[#16070B] text-[#F5EFE6]/80 hover:border-[#C93B52]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C93B52]">
                Vertical Relief
              </span>
              <span className="font-mono text-[#F5EFE6]">{reliefScale.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={2.4}
              step={0.05}
              value={reliefScale}
              onChange={(e) => setReliefScale(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#C93B52]"
              aria-label="Vertical terrain relief scale"
            />
          </div>

          <div className="space-y-2 border-t border-[#F5EFE6]/12 pt-3">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C93B52]">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              3D Spatial Layers
            </p>
            {(
              [
                ["Environmental Block Voxels", showVoxels, setShowVoxels],
                ["Monitoring Boreholes", showBoreholes, setShowBoreholes],
                ["Legal Lease 3D Boundary", showLeaseFence, setShowLeaseFence],
                ["Topographic Mesh Grid", showContours, setShowContours],
                ["3D Callout Pins", showLabels, setShowLabels],
                ["Auto-Orbit Camera", autoOrbit, setAutoOrbit],
              ] as const
            ).map(([label, checked, setter]) => (
              <label
                key={label}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/85 px-3 py-2 text-xs text-[#F5EFE6]"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setter(e.target.checked)}
                  className="h-4 w-4 accent-[#C93B52]"
                />
              </label>
            ))}
          </div>

          {/* Subsurface Block Model Legend */}
          <div className="rounded-xl border border-[#F5EFE6]/12 bg-[#16070B]/90 p-3">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase text-[#CBBBAE]">
              Block Model Classification
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-[#F5EFE6]/90">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C93B52]" /> Active Excavation
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" /> Buffer / Encroachment
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" /> Pit Lake / Water
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" /> Reclaimed Bench
              </span>
            </div>
          </div>
        </aside>

        {/* Right 3D WebGL Viewport + Floating Projected Labels */}
        <div className="space-y-4 lg:col-span-8">
          <div className="relative h-[470px] w-full overflow-hidden rounded-2xl border border-[#F5EFE6]/18 bg-[#16070B] shadow-2xl shadow-black/60">
            <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

            {/* Projected 3D Callout Tags */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {calloutAnchors.map((anchor, idx) => (
                <div
                  key={anchor.title}
                  ref={(el) => {
                    calloutRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0 }}
                  className="absolute left-0 top-0 rounded-lg border border-[#F5EFE6]/30 bg-[#16070B]/90 px-2.5 py-1 text-[10px] shadow-lg backdrop-blur-sm transition-opacity duration-150"
                >
                  <p className="font-semibold text-[#F5EFE6]">{anchor.title}</p>
                  <p className="font-mono text-[9px] text-[#C93B52]">{anchor.sub}</p>
                </div>
              ))}
            </div>

            {/* Top-Left HUD Badge */}
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5EFE6]/25 bg-[#16070B]/90 px-3 py-1 font-mono text-[11px] font-semibold text-[#F5EFE6]">
                <Sparkles className="h-3 w-3 text-[#C93B52]" aria-hidden="true" />
                {stageSpec.label} ({stageSpec.year})
              </span>
              <span className="rounded-full border border-[#C93B52]/45 bg-[#220B12]/90 px-2.5 py-1 font-mono text-[10px] text-[#CBBBAE]">
                {cameraPreset === "section"
                  ? "Geological Cross-Section Active"
                  : "WebGL 3D Interactive Orbit"}
              </span>
            </div>

            {/* Reset Camera Button */}
            <button
              type="button"
              onClick={() => setCameraPreset("oblique")}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg border border-[#F5EFE6]/20 bg-[#16070B]/90 px-2.5 py-1.5 text-[11px] font-medium text-[#F5EFE6] hover:border-[#C93B52]"
            >
              <RotateCcw className="h-3 w-3 text-[#C93B52]" aria-hidden="true" />
              Reset View
            </button>
          </div>

          {/* Pit Stage Progression Scrubber (Inventum3D Stage 1 -> Stage 3 -> Final inspired) */}
          <div className="rounded-2xl border border-[#F5EFE6]/15 bg-[#220B12]/90 p-4 shadow-lg shadow-black/45">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F5EFE6]">
                  Excavation Stage Progression ({stageSpec.year} — {stageSpec.label})
                </h4>
                <p className="text-xs text-[#CBBBAE]">{stageSpec.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C93B52]/65 bg-[#9E1B32] px-3 py-1.5 text-xs font-semibold text-[#F5EFE6] transition hover:bg-[#C93B52]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause Stages
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" /> Play Pit Stages
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {PIT_STAGES.map((st, idx) => (
                <button
                  key={st.stage}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStageIndex(idx);
                  }}
                  className={`rounded-lg px-2 py-2 text-center text-[11px] font-medium transition ${
                    stageIndex === idx
                      ? "border border-[#F5EFE6]/35 bg-[#9E1B32] font-semibold text-[#F5EFE6]"
                      : "border border-[#F5EFE6]/15 bg-[#16070B] text-[#CBBBAE] hover:border-[#C93B52]"
                  }`}
                >
                  <div className="font-mono text-[10px] opacity-85">{st.year}</div>
                  <div className="truncate">{st.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
