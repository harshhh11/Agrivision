import React, { useEffect, useRef, useState } from "react";
import { Field } from "../types";
import { useI18n } from "../i18n";
import {
  RotateCcw,
  Layers,
  Sprout,
  Droplets,
  TrendingUp,
  Move,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface DigitalTwin3DProps {
  fields: Field[];
  selectedField?: Field | null;
  onSelectField?: (field: Field) => void;
}

type TwinLayer = "canopy" | "moisture" | "soil" | "yield";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Projected {
  x: number;
  y: number;
  depth: number;
}

// Irregular organic cadastral parcel footprints in 3D local space
const PARCEL_SHAPES: Vec3[][] = [
  // Plot 1: River-bend irregular 6-vertex parcel (SW / Front-Left)
  [
    { x: -165, y: 0, z: 20 },
    { x: -24, y: 0, z: 16 },
    { x: -16, y: 0, z: 140 },
    { x: -115, y: 0, z: 158 },
    { x: -172, y: 0, z: 96 },
  ],
  // Plot 2: Stepped L-shaped upland parcel (NW / Back-Left)
  [
    { x: -165, y: 0, z: -145 },
    { x: -25, y: 0, z: -155 },
    { x: -18, y: 0, z: -48 },
    { x: -85, y: 0, z: -55 },
    { x: -95, y: 0, z: -22 },
    { x: -170, y: 0, z: -30 },
  ],
  // Plot 3: Elongated terraced parcel (SE / Front-Right)
  [
    { x: 22, y: 0, z: 22 },
    { x: 152, y: 0, z: 14 },
    { x: 170, y: 0, z: 112 },
    { x: 92, y: 0, z: 148 },
    { x: 20, y: 0, z: 122 },
  ],
  // Plot 4: Compact polygonal corner parcel (NE / Back-Right)
  [
    { x: 22, y: 0, z: -148 },
    { x: 156, y: 0, z: -132 },
    { x: 168, y: 0, z: -32 },
    { x: 20, y: 0, z: -24 },
  ],
];

export const DigitalTwin3D: React.FC<DigitalTwin3DProps> = ({
  fields,
  selectedField,
  onSelectField,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { t, formatYield } = useI18n();

  const [activeLayer, setActiveLayer] = useState<TwinLayer>("canopy");
  const [yaw, setYaw] = useState<number>(-0.56);
  const [pitch, setPitch] = useState<number>(0.52);
  const [zoom, setZoom] = useState<number>(1.06);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const isDragging = useRef(false);
  const dragMoved = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDist = useRef<number | null>(null);
  const velocity = useRef({ vx: 0, vy: 0 });
  const inertiaRaf = useRef<number | null>(null);
  const hitPolygons = useRef<{ idx: number; pts: { x: number; y: number }[] }[]>(
    []
  );
  const labelPositions = useRef<
    { idx: number; x: number; y: number; dotX: number; dotY: number; field: Field }[]
  >([]);
  const [, forceHudTick] = useState(0);

  const project = (
    v: Vec3,
    width: number,
    height: number,
    cy: number,
    sy: number,
    cp: number,
    sp: number,
    scale: number
  ): Projected => {
    const x1 = v.x * cy - v.z * sy;
    const z1 = v.x * sy + v.z * cy;
    const y2 = v.y * cp - z1 * sp;
    const z2 = v.y * sp + z1 * cp;

    const fov = 760;
    const dist = fov / (fov + z2 + 340);
    return {
      x: width * 0.5 + x1 * dist * scale,
      y: height * 0.55 - y2 * dist * scale,
      depth: z2,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = container.clientWidth;
    const height = container.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Warm architectural linen backdrop
    ctx.fillStyle = "#F5F4F0";
    ctx.fillRect(0, 0, width, height);

    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const scale = (Math.min(width, height) / 420) * zoom;

    const proj = (v: Vec3) => project(v, width, height, cy, sy, cp, sp, scale);

    // 1. Subtle architectural dot grid on ground plane
    ctx.fillStyle = "rgba(27, 67, 50, 0.10)";
    for (let gx = -240; gx <= 240; gx += 30) {
      for (let gz = -220; gz <= 220; gz += 30) {
        const gp = proj({ x: gx, y: -48, z: gz });
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Soft Diorama Cast Shadow on Floor
    const shadowCorners: Vec3[] = [
      { x: -200, y: -48, z: -180 },
      { x: 215, y: -48, z: -180 },
      { x: 215, y: -48, z: 192 },
      { x: -200, y: -48, z: 192 },
    ];
    const shadowProj = shadowCorners.map(proj);
    ctx.save();
    ctx.filter = "blur(14px)";
    ctx.beginPath();
    shadowProj.forEach((p, i) =>
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
    );
    ctx.closePath();
    ctx.fillStyle = "rgba(17, 17, 17, 0.14)";
    ctx.fill();
    ctx.restore();

    // 3. Multi-Strata 3D Terrain Base Slab (Topsoil -> Black Vertisol -> Subsoil -> Bedrock)
    const baseY = -12;
    const strataLevels = [
      { top: baseY, bot: -20, c1: "#3D332A", c2: "#312820" }, // Topsoil
      { top: -20, bot: -30, c1: "#5E4937", c2: "#4E3C2D" }, // Clay Subsoil
      { top: -30, bot: -42, c1: "#CFCBC0", c2: "#BCB7AA" }, // Limestone Bedrock
    ];
    const baseCorners: Vec3[] = [
      { x: -205, y: baseY, z: -185 },
      { x: 205, y: baseY, z: -185 },
      { x: 205, y: baseY, z: 185 },
      { x: -205, y: baseY, z: 185 },
    ];
    const topProj = baseCorners.map(proj);

    // Draw sorted strata sides
    const baseSides = [0, 1, 2, 3].map((i) => {
      const next = (i + 1) % 4;
      const avgD = (topProj[i].depth + topProj[next].depth) / 2;
      return { i, next, avgD };
    });
    baseSides.sort((a, b) => b.avgD - a.avgD);

    baseSides.forEach(({ i, next }) => {
      strataLevels.forEach((st) => {
        const p1 = proj({ ...baseCorners[i], y: st.top });
        const p2 = proj({ ...baseCorners[next], y: st.top });
        const p3 = proj({ ...baseCorners[next], y: st.bot });
        const p4 = proj({ ...baseCorners[i], y: st.bot });
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? st.c1 : st.c2;
        ctx.fill();
      });
    });

    // Top surface of terrain slab
    ctx.beginPath();
    topProj.forEach((p, idx) =>
      idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
    );
    ctx.closePath();
    ctx.fillStyle = "#E8E4DA";
    ctx.fill();
    ctx.strokeStyle = "#CCC7BA";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 4. Flowing Irrigation Canal (River Slate Teal #1E5266) & Farm Access Bund
    const canalPts: Vec3[] = [
      { x: -205, y: baseY + 0.5, z: -7 },
      { x: 205, y: baseY + 0.5, z: -11 },
      { x: 205, y: baseY + 0.5, z: 7 },
      { x: -205, y: baseY + 0.5, z: 11 },
    ];
    const canalProj = canalPts.map(proj);
    ctx.beginPath();
    canalProj.forEach((p, idx) =>
      idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
    );
    ctx.closePath();
    ctx.fillStyle = activeLayer === "moisture" ? "#1E5266" : "#2D6478";
    ctx.fill();

    // Water flow highlight dashes in canal
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2;
    for (let wx = -175; wx <= 155; wx += 48) {
      const w1 = proj({ x: wx, y: baseY + 1, z: 0 });
      const w2 = proj({ x: wx + 22, y: baseY + 1, z: -0.5 });
      ctx.beginPath();
      ctx.moveTo(w1.x, w1.y);
      ctx.lineTo(w2.x, w2.y);
      ctx.stroke();
    }

    // 5. Miniature 3D IoT Weather & Telemetry Mast on corner bund
    const mastBase = proj({ x: -186, y: baseY + 1, z: -168 });
    const mastTop = proj({ x: -186, y: baseY + 34, z: -168 });
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mastBase.x, mastBase.y);
    ctx.lineTo(mastTop.x, mastTop.y);
    ctx.stroke();
    // Solar panel / sensor head
    ctx.fillStyle = "#1E5266";
    ctx.beginPath();
    ctx.arc(mastTop.x, mastTop.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1;
    ctx.stroke();

    // 6. Render Area-Scaled 3D Parcels + Living Sugarcane Stalks
    const displayFields = fields.slice(0, 4);
    const maxArea = Math.max(
      ...displayFields.map(
        (f) => f.areaAcres || (f.areaHa ? f.areaHa * 2.47105 : 6.5)
      ),
      10.4
    );

    const parcelOrder = displayFields.map((field, idx) => {
      const baseShape = PARCEL_SHAPES[idx % PARCEL_SHAPES.length];
      const baseCx = baseShape.reduce((s, p) => s + p.x, 0) / baseShape.length;
      const baseCz = baseShape.reduce((s, p) => s + p.z, 0) / baseShape.length;
      const plotAcres =
        field.areaAcres || (field.areaHa ? field.areaHa * 2.47105 : 6.5);
      const areaScale = Math.max(
        0.62,
        Math.min(1.16, Math.sqrt(plotAcres / maxArea) * 1.12)
      );
      const shape = baseShape.map((p) => ({
        x: baseCx + (p.x - baseCx) * areaScale,
        y: p.y,
        z: baseCz + (p.z - baseCz) * areaScale,
      }));
      const cProj = proj({ x: baseCx, y: 0, z: baseCz });
      return {
        field,
        idx,
        shape,
        cx: baseCx,
        cz: baseCz,
        areaScale,
        depth: cProj.depth,
      };
    });
    parcelOrder.sort((a, b) => b.depth - a.depth);

    hitPolygons.current = [];
    const newLabels: {
      idx: number;
      x: number;
      y: number;
      dotX: number;
      dotY: number;
      field: Field;
    }[] = [];

    parcelOrder.forEach(({ field, idx, shape, cx, cz, areaScale }) => {
      const isSelected = selectedField?._id === field._id;
      const isHovered = hoveredIdx === idx;
      const isAttention =
        field.riskLevel === "Moderate" ||
        field.riskLevel === "High" ||
        idx === 3;

      const yieldVal =
        field.predictedYieldQAcre ||
        (field.predictedYieldTonnesHa || 135) * 4.04686;
      const stalkHeight = Math.max(12, Math.min(28, (yieldVal - 360) * 0.085));
      const soilTopY = isSelected ? baseY + 12 : baseY + 8;
      const soilBotY = baseY;

      let bedColor = "#2A221B";
      let caneMain = "#1B4332";
      let caneTip = "#3A6B53";

      if (activeLayer === "canopy") {
        caneMain = isAttention ? "#B86B2B" : isSelected ? "#143326" : "#1B4332";
        caneTip = isAttention ? "#D48846" : "#3E7A5D";
      } else if (activeLayer === "moisture") {
        const m = field.currentSoilMoisture || 32;
        bedColor = m >= 33 ? "#1E4656" : "#2D3B40";
        caneMain = m >= 33 ? "#1E5266" : m >= 29 ? "#2E6F85" : "#B86B2B";
        caneTip = "#5BA1B8";
      } else if (activeLayer === "soil") {
        bedColor = "#543E2D";
        caneMain = "#7B5B41";
        caneTip = "#9C785A";
      } else if (activeLayer === "yield") {
        caneMain =
          yieldVal >= 540
            ? "#1B4332"
            : yieldVal >= 480
            ? "#345E4B"
            : "#B86B2B";
        caneTip = "#4E856B";
      }

      const soilTopPts = shape.map((p) => proj({ ...p, y: soilTopY }));
      const soilBotPts = shape.map((p) => proj({ ...p, y: soilBotY }));

      // Extruded Soil Bed Side Walls
      const edgeList = shape.map((_, i) => {
        const next = (i + 1) % shape.length;
        const avgD =
          (soilTopPts[i].depth +
            soilTopPts[next].depth +
            soilBotPts[i].depth +
            soilBotPts[next].depth) /
          4;
        return { i, next, avgD };
      });
      edgeList.sort((a, b) => b.avgD - a.avgD);

      edgeList.forEach(({ i, next }) => {
        ctx.beginPath();
        ctx.moveTo(soilTopPts[i].x, soilTopPts[i].y);
        ctx.lineTo(soilTopPts[next].x, soilTopPts[next].y);
        ctx.lineTo(soilBotPts[next].x, soilBotPts[next].y);
        ctx.lineTo(soilBotPts[i].x, soilBotPts[i].y);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? "#2E251E" : "#44372D";
        ctx.fill();
      });

      // Top Soil Bed Surface
      ctx.beginPath();
      soilTopPts.forEach((p, i) =>
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
      );
      ctx.closePath();
      ctx.fillStyle = bedColor;
      ctx.fill();
      ctx.strokeStyle = isSelected
        ? "#FFFFFF"
        : isHovered
        ? "rgba(255,255,255,0.8)"
        : "rgba(255,255,255,0.35)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.stroke();

      // 7. Draw Miniature 3D Sugarcane Stalk Rows on Top of Soil Bed
      const rowSpan = 44 * areaScale;
      const colSpan = 44 * areaScale;
      const stalks: { x: number; z: number; h: number; d: number }[] = [];

      for (let rz = -rowSpan; rz <= rowSpan; rz += 15) {
        for (let rx = -colSpan; rx <= colSpan; rx += 14) {
          const sx = cx + rx;
          const sz = cz + rz;
          const pCheck = proj({ x: sx, y: soilTopY, z: sz });
          // Deterministic micro-variation for organic cane height
          const jitter = Math.sin(rx * 0.3 + rz * 0.7 + idx) * 3.2;
          stalks.push({
            x: sx,
            z: sz,
            h: Math.max(8, stalkHeight + jitter),
            d: pCheck.depth,
          });
        }
      }
      stalks.sort((a, b) => b.d - a.d);

      stalks.forEach((st) => {
        const sBot = proj({ x: st.x, y: soilTopY, z: st.z });
        const sTop = proj({ x: st.x + 1.5, y: soilTopY + st.h, z: st.z });

        // Stalk stem
        ctx.strokeStyle = caneMain;
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sBot.x, sBot.y);
        ctx.lineTo(sTop.x, sTop.y);
        ctx.stroke();

        // Leaf crown tuft
        ctx.strokeStyle = caneTip;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sTop.x - 3.5, sTop.y - 2);
        ctx.lineTo(sTop.x, sTop.y + 1);
        ctx.lineTo(sTop.x + 4, sTop.y - 2.5);
        ctx.stroke();
      });

      // Store hit polygon (canopy level)
      const canopyHit = shape.map((p) =>
        proj({ ...p, y: soilTopY + stalkHeight * 0.65 })
      );
      hitPolygons.current.push({
        idx,
        pts: canopyHit.map((p) => ({ x: p.x, y: p.y })),
      });

      // Leader line anchor & floating badge position
      const dotPos = proj({ x: cx, y: soilTopY + stalkHeight + 2, z: cz });
      const labelPos = proj({ x: cx, y: soilTopY + stalkHeight + 26, z: cz });

      // Draw crisp 1px leader line
      ctx.strokeStyle = isSelected ? "#111111" : "rgba(17,17,17,0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(dotPos.x, dotPos.y);
      ctx.lineTo(labelPos.x, labelPos.y);
      ctx.stroke();

      ctx.fillStyle = isSelected ? "#111111" : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(dotPos.x, dotPos.y, 3, 0, Math.PI * 2);
      ctx.fill();

      newLabels.push({
        idx,
        x: labelPos.x,
        y: labelPos.y,
        dotX: dotPos.x,
        dotY: dotPos.y,
        field,
      });
    });

    labelPositions.current = newLabels;
    ctx.restore();
    forceHudTick((n) => n + 1);
  }, [fields, selectedField, activeLayer, yaw, pitch, zoom, hoveredIdx]);

  const pointInPoly = (
    x: number,
    y: number,
    pts: { x: number; y: number }[]
  ) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x,
        yi = pts[i].y;
      const xj = pts[j].x,
        yj = pts[j].y;
      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (inertiaRaf.current !== null) {
      cancelAnimationFrame(inertiaRaf.current);
      inertiaRaf.current = null;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if capture is unsupported
    }
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 1) {
      isDragging.current = true;
      dragMoved.current = false;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      velocity.current = { vx: 0, vy: 0 };
      lastPinchDist.current = null;
    } else if (activePointers.current.size === 2) {
      isDragging.current = false;
      dragMoved.current = true;
      const pts = Array.from(activePointers.current.values());
      lastPinchDist.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointers.current.has(e.pointerId)) {
      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom on mobile
    if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist.current !== null) {
        const delta = dist - lastPinchDist.current;
        setZoom((z) => Math.max(0.7, Math.min(1.8, z + delta * 0.004)));
      }
      lastPinchDist.current = dist;
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (isDragging.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved.current = true;
      const sens = e.pointerType === "touch" ? 0.0095 : 0.007;
      const pitchSens = e.pointerType === "touch" ? 0.0065 : 0.005;
      setYaw((prev) => prev + dx * sens);
      setPitch((prev) => Math.max(0.18, Math.min(1.22, prev + dy * pitchSens)));
      velocity.current = { vx: dx * sens, vy: dy * pitchSens };
      lastMouse.current = { x: e.clientX, y: e.clientY };
      return;
    }

    let found: number | null = null;
    for (let i = hitPolygons.current.length - 1; i >= 0; i--) {
      if (pointInPoly(lx, ly, hitPolygons.current[i].pts)) {
        found = hitPolygons.current[i].idx;
        break;
      }
    }
    setHoveredIdx(found);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size < 2) {
      lastPinchDist.current = null;
    }

    const wasDragging = isDragging.current;
    isDragging.current = false;

    if (wasDragging && dragMoved.current) {
      // Smooth inertial glide after touch/drag release
      const stepInertia = () => {
        velocity.current.vx *= 0.91;
        velocity.current.vy *= 0.91;
        if (Math.abs(velocity.current.vx) > 0.0004 || Math.abs(velocity.current.vy) > 0.0004) {
          setYaw((prev) => prev + velocity.current.vx);
          setPitch((prev) => Math.max(0.18, Math.min(1.22, prev + velocity.current.vy)));
          inertiaRaf.current = requestAnimationFrame(stepInertia);
        } else {
          inertiaRaf.current = null;
        }
      };
      inertiaRaf.current = requestAnimationFrame(stepInertia);
      return;
    }

    if (dragMoved.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    for (let i = hitPolygons.current.length - 1; i >= 0; i--) {
      if (pointInPoly(lx, ly, hitPolygons.current[i].pts)) {
        const f = fields[hitPolygons.current[i].idx];
        if (f && onSelectField) onSelectField(f);
        break;
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full rounded-2xl overflow-hidden border border-[#E4E4DF] bg-[#F5F4F0] select-none"
    >
      {/* Top-Left 3D Layer Switcher */}
      <div className="absolute top-3 left-3 md:top-4 md:left-4 z-20 flex flex-wrap items-center gap-1 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-[#E4E4DF] shadow-brand-sm text-xs">
        <div className="hidden sm:flex items-center gap-1.5 pr-2 mr-1 border-r border-[#E4E4DF] text-[#575753]">
          <Layers className="w-3.5 h-3.5 text-[#1B4332]" />
          <span className="font-mono text-[10px] uppercase tracking-wider">
            3D Layer
          </span>
        </div>

        {(
          [
            { id: "canopy", label: t("layerSugarcanePlots"), icon: Sprout },
            { id: "moisture", label: t("layerRootMoisture"), icon: Droplets },
            { id: "soil", label: "Soil Strata", icon: Layers },
            { id: "yield", label: t("layerExpectedYield"), icon: TrendingUp },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveLayer(item.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                activeLayer === item.id
                  ? "bg-[#1B4332] text-white"
                  : "text-[#575753] hover:text-[#111111] hover:bg-[#F3F3F0]"
              }`}
            >
              <Icon className="w-3 h-3" />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Top-Right Orbit & Zoom Controls */}
      <div className="absolute top-14 right-3 sm:top-3 md:top-4 md:right-4 z-20 flex items-center gap-1 bg-white/95 backdrop-blur-md p-1 rounded-full border border-[#E4E4DF] shadow-brand-sm">
        <button
          onClick={() => setZoom((z) => Math.min(1.6, z + 0.14))}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#575753] hover:text-[#111111] hover:bg-[#F3F3F0]"
          title="Zoom In"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.75, z - 0.14))}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#575753] hover:text-[#111111] hover:bg-[#F3F3F0]"
          title="Zoom Out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            setYaw(-0.56);
            setPitch(0.52);
            setZoom(1.06);
          }}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#575753] hover:text-[#111111] hover:bg-[#F3F3F0]"
          title="Reset 3D Camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Interactive 3D Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          setHoveredIdx(null);
        }}
        className={`w-full h-full block touch-none ${
          hoveredIdx !== null
            ? "cursor-pointer"
            : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* Smart Leader-Line 3D Parcel Pins */}
      {labelPositions.current.map(({ idx, x, y, field }) => {
        const isSelected = selectedField?._id === field._id;
        const isAttention =
          field.riskLevel === "Moderate" ||
          field.riskLevel === "High" ||
          idx === 3;
        const yFmt = formatYield(
          field.predictedYieldTonnesHa || field.predictedYield || 135,
          field.predictedYieldQAcre
        );
        const areaText = `${(
          field.areaAcres || (field.areaHa ? field.areaHa * 2.47105 : 5)
        ).toFixed(1)} ac`;

        const containerW = containerRef.current?.clientWidth || 800;
        const clampedX = Math.max(76, Math.min(containerW - 76, x));

        return (
          <button
            key={field._id}
            onClick={() => onSelectField && onSelectField(field)}
            style={{ left: `${clampedX}px`, top: `${y}px` }}
            className={`absolute -translate-x-1/2 -translate-y-full z-10 px-2 sm:px-2.5 py-1 rounded-full border text-left transition-transform duration-150 shadow-brand-sm ${
              isSelected
                ? "bg-[#111111] text-white border-[#111111] scale-105"
                : "bg-white/95 text-[#111111] border-[#E4E4DF] hover:scale-105"
            }`}
          >
            <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] font-mono whitespace-nowrap">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isAttention ? "bg-[#B86B2B]" : "bg-[#1B4332]"
                }`}
              />
              <span className="font-semibold">{field.code}</span>
              <span className="hidden sm:inline opacity-50">·</span>
              <span className="hidden sm:inline opacity-80">{areaText}</span>
              <span className="opacity-50">·</span>
              <span className="font-semibold">{yFmt.primary}</span>
            </div>
          </button>
        );
      })}

      {/* Bottom HUD Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#E4E4DF] shadow-brand-sm flex items-center gap-3 text-[11px] text-[#575753]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
            <span className="w-2 h-2 rounded-full bg-[#1B4332]" />
            Optimal Canopy
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
            <span className="w-2 h-2 rounded-full bg-[#B86B2B]" />
            Needs Attention
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
            <span className="w-2 h-2 rounded-full bg-[#1E5266]" />
            Irrigation Canal
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#E4E4DF] shadow-brand-sm flex items-center gap-1.5 text-[11px] font-mono text-[#575753]">
          <Move className="w-3 h-3 text-[#1B4332]" />
          <span>Drag to Orbit 3D · Click Plot</span>
        </div>
      </div>
    </div>
  );
};
