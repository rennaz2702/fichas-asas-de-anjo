import {
  Cloud,
  Compass,
  Landmark,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EVERMERE_CITIES, EVERMERE_KINGDOMS } from "../../data/evermere";
import { EVERMERE_PROVINCES, type EvermereProvincePolygon } from "../../data/evermereProvinces";
import { ELEMENT_INFO } from "../../data/rules";
import { normalizeSearchText } from "../../services/dataService";
import type { EvermereCity, EvermereKingdomId } from "../../types/rpg";

const BASE_PROXIMITY_RADIUS_PERCENT = 5.0;
const DRAG_CLICK_THRESHOLD_PX = 5;

export function EvermereMapTab() {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [isPinching, setIsPinching] = useState(false);
  const [showProvinces, setShowProvinces] = useState(true);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0, moved: false });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const rafHoverRef = useRef<number | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mapLayerRef = useRef<HTMLDivElement | null>(null);

  const [hoveredCity, setHoveredCity] = useState<EvermereCity | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<EvermereProvincePolygon | null>(null);
  const [selectedCity, setSelectedCity] = useState<EvermereCity | null>(null);
  const [kingdomFilter, setKingdomFilter] = useState<EvermereKingdomId | "all">("all");
  const [search, setSearch] = useState("");

  const visibleCities = useMemo(() => {
    const q = normalizeSearchText(search);
    return EVERMERE_CITIES.filter((c) => {
      if (kingdomFilter !== "all" && c.kingdomId !== kingdomFilter) return false;
      if (
        q &&
        !normalizeSearchText(c.name).includes(q) &&
        !normalizeSearchText(c.kingdomName).includes(q) &&
        !normalizeSearchText(c.mapLabel ?? "").includes(q) &&
        !normalizeSearchText(c.government).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [kingdomFilter, search]);

  const clampPan = useCallback((x: number, y: number, currentZoom: number) => {
    if (currentZoom <= 1.01) return { x: 0, y: 0 };
    const box = viewportRef.current?.getBoundingClientRect();
    const maxPanX = ((box?.width ?? 900) * (currentZoom - 1)) / 2 + 80;
    const maxPanY = ((box?.height ?? 540) * (currentZoom - 1)) / 2 + 60;
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, y)),
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      const next = Math.max(1, Math.min(4.0, Math.round((zoomRef.current + delta) * 100) / 100));
      setZoom(next);
      setPan((p) => clampPan(p.x, p.y, next));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [clampPan]);

  useEffect(() => {
    return () => {
      if (rafHoverRef.current !== null) {
        window.cancelAnimationFrame(rafHoverRef.current);
      }
    };
  }, []);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomButton = (delta: number) => {
    const next = Math.max(1, Math.min(4.0, Math.round((zoomRef.current + delta) * 100) / 100));
    setZoom(next);
    setPan((p) => clampPan(p.x, p.y, next));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist: Math.max(1, dist), zoom: zoomRef.current };
      dragStartRef.current.moved = true;
      setIsPinching(true);
      setDragging(false);
      return;
    }

    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scaleFactor = dist / pinchStartRef.current.dist;
      const nextZoom = Math.max(
        1,
        Math.min(4.0, Math.round(pinchStartRef.current.zoom * scaleFactor * 100) / 100),
      );
      setZoom(nextZoom);
      setPan((p) => clampPan(p.x, p.y, nextZoom));
      return;
    }

    if (dragging) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > DRAG_CLICK_THRESHOLD_PX) {
        dragStartRef.current.moved = true;
        if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }
      }
      setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
      return;
    }

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafHoverRef.current !== null) return;
    rafHoverRef.current = window.requestAnimationFrame(() => {
      rafHoverRef.current = null;
      if (!mapLayerRef.current) return;
      const rect = mapLayerRef.current.getBoundingClientRect();
      const xPct = ((clientX - rect.left) / rect.width) * 100;
      const yPct = ((clientY - rect.top) / rect.height) * 100;

      if (xPct < 0 || xPct > 100 || yPct < 0 || yPct > 100) {
        setHoveredCity(null);
        return;
      }

      const effectiveRadius = BASE_PROXIMITY_RADIUS_PERCENT / Math.sqrt(zoom);
      let nearest: EvermereCity | null = null;
      let bestDist = Infinity;

      for (const city of visibleCities) {
        const dx = city.x - xPct;
        const dy = (city.y - yPct) * 0.62;
        const dist = Math.hypot(dx, dy);
        if (dist < effectiveRadius && dist < bestDist) {
          bestDist = dist;
          nearest = city;
        }
      }
      setHoveredCity(nearest);
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
      setIsPinching(false);
    }
    if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      dragStartRef.current = {
        x: remaining.x,
        y: remaining.y,
        panX: pan.x,
        panY: pan.y,
        moved: false,
      };
      setDragging(true);
      return;
    }
    setDragging(false);
  };

  const focusOnCity = (city: EvermereCity) => {
    setSelectedCity(city);
    setHoveredCity(city);
  };

  const activePreview = hoveredCity;
  const previewAtTop = activePreview ? activePreview.y > 58 : false;

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 pb-10">
      {/* Header & Search Controls */}
      <section className="rpg-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p
            className="font-gothic text-[11px] uppercase tracking-widest"
            style={{ color: "var(--accent)" }}
          >
            Mapa Vetorial • Províncias de Evermere
          </p>
          <h1 className="font-display text-xl font-bold">Mapa de Evermere</h1>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Passe sobre uma província ou aproxime-se de qualquer cidade para ver sua história.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cidade ou província..."
              className="rpg-input w-52 !py-1.5 pl-9 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowProvinces((v) => !v)}
            className={
              showProvinces
                ? "rpg-btn-primary flex items-center gap-1 !px-2.5 !py-1.5 text-xs"
                : "rpg-btn-secondary flex items-center gap-1 !px-2.5 !py-1.5 text-xs"
            }
            title="Mostrar/ocultar camada interativa das províncias"
          >
            <Layers size={14} />
            Províncias
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleZoomButton(0.35)}
              className="rpg-btn-secondary !p-1.5"
              title="Aumentar zoom"
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              onClick={() => handleZoomButton(-0.35)}
              className="rpg-btn-secondary !p-1.5"
              title="Diminuir zoom"
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="rpg-btn-secondary !p-1.5"
              title="Centralizar mapa"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* Province / Kingdom Filter Chips */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setKingdomFilter("all")}
          className="rounded-full border px-3 py-1 text-xs font-semibold transition"
          style={{
            borderColor: kingdomFilter === "all" ? "var(--accent)" : "var(--border-subtle)",
            backgroundColor: kingdomFilter === "all" ? "var(--accent-soft)" : "var(--bg-surface)",
            color: kingdomFilter === "all" ? "var(--accent)" : "var(--text-secondary)",
          }}
        >
          Todas as Províncias ({EVERMERE_CITIES.length} cidades)
        </button>
        {(Object.keys(EVERMERE_KINGDOMS) as EvermereKingdomId[]).map((kId) => {
          const k = EVERMERE_KINGDOMS[kId];
          const active = kingdomFilter === kId;
          return (
            <button
              key={kId}
              type="button"
              onClick={() => setKingdomFilter(active ? "all" : kId)}
              className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition"
              style={{
                borderColor: active ? k.color : "var(--border-subtle)",
                backgroundColor: active ? `${k.color}22` : "var(--bg-surface)",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: k.color }} />
              {k.name} ({k.element})
            </button>
          );
        })}
      </div>

      {/* Quick Search Results */}
      {search.trim() !== "" && (
        <div className="rpg-card flex flex-wrap items-center gap-2 px-4 py-2.5 text-xs">
          {visibleCities.length === 0 ? (
            <>
              <span style={{ color: "var(--text-secondary)" }}>
                Nenhuma cidade encontrada para "{search}".
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setKingdomFilter("all");
                }}
                className="rpg-btn-secondary !py-0.5 text-xs"
              >
                Limpar filtros
              </button>
            </>
          ) : (
            <>
              <span className="font-semibold" style={{ color: "var(--text-muted)" }}>
                Resultados ({visibleCities.length}):
              </span>
              {visibleCities.slice(0, 10).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => focusOnCity(c)}
                  className="rpg-btn-secondary flex items-center gap-1 !px-2 !py-0.5 text-xs"
                >
                  <MapPin size={11} style={{ color: EVERMERE_KINGDOMS[c.kingdomId].color }} />
                  {c.name} ({c.kingdomName})
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* Vector Map Viewport + Side Lore Drawer */}
      <div className="grid gap-4 md:grid-cols-12">
        <div
          ref={viewportRef}
          className={`rpg-card relative overflow-hidden select-none ${
            selectedCity ? "md:col-span-8" : "md:col-span-12"
          }`}
          style={{
            minHeight: "520px",
            cursor: dragging ? "grabbing" : "grab",
            touchAction: "none",
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            if (!dragging && !isPinching) {
              setHoveredCity(null);
              setHoveredProvince(null);
            }
          }}
        >
          <div className="flex h-full w-full items-center justify-center overflow-hidden p-2">
            <div
              ref={mapLayerRef}
              className="relative w-full"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: "center center",
                willChange: "transform",
                contain: "layout paint",
                transition: dragging || isPinching ? "none" : "transform 0.14s ease-out",
              }}
            >
              {/* Crisp 100% Vector SVG generated via ImageMagick + vtracer */}
              <img
                src="./assets/evermere-vector.svg"
                alt="Mapa Vetorial de Evermere"
                draggable={false}
                className="block w-full rounded-md shadow-xl"
              />

              {/* Interactive SVG Province Layer */}
              {showProvinces && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 h-full w-full"
                >
                  {EVERMERE_PROVINCES.map((prov) => {
                    const isActive = kingdomFilter === prov.id || hoveredProvince?.id === prov.id;
                    return (
                      <polygon
                        key={prov.id}
                        points={prov.points}
                        fill={isActive ? prov.color : "transparent"}
                        fillOpacity={isActive ? 0.16 : 0}
                        stroke={isActive ? prov.color : "transparent"}
                        strokeWidth={isActive ? 0.35 : 0}
                        strokeDasharray={prov.id === "ferrostoke" ? "0.8 0.5" : undefined}
                        className="cursor-pointer transition-all duration-150"
                        onMouseEnter={() => setHoveredProvince(prov)}
                        onMouseLeave={() =>
                          setHoveredProvince((cur) => (cur?.id === prov.id ? null : cur))
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          if (dragStartRef.current.moved) return;
                          setKingdomFilter((cur) => (cur === prov.id ? "all" : prov.id));
                        }}
                      />
                    );
                  })}
                </svg>
              )}

              {/* City Pins Overlay */}
              {visibleCities.map((city) => {
                const kingdom = EVERMERE_KINGDOMS[city.kingdomId];
                const isNear = hoveredCity?.id === city.id;
                const isSelected = selectedCity?.id === city.id;
                const highlighted = isNear || isSelected;
                const invScale = 1 / Math.max(1, zoom * 0.85);

                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dragStartRef.current.moved) return;
                      focusOnCity(city);
                    }}
                    style={{
                      left: `${city.x}%`,
                      top: `${city.y}%`,
                      transform: `translate(-50%, -50%) scale(${invScale})`,
                    }}
                    className="group absolute focus:outline-none"
                    aria-label={`${city.name} (${city.kingdomName})`}
                  >
                    <span
                      className={`flex items-center justify-center rounded-full border-2 shadow-lg transition-transform duration-150 ${
                        highlighted ? "scale-125" : "scale-95 hover:scale-115"
                      }`}
                      style={{
                        width: city.isCapitalOrLandmark ? "26px" : "20px",
                        height: city.isCapitalOrLandmark ? "26px" : "20px",
                        backgroundColor: highlighted ? kingdom.color : "rgba(15, 17, 24, 0.88)",
                        borderColor: highlighted ? "#fff4d2" : kingdom.color,
                        boxShadow: highlighted ? `0 0 18px ${kingdom.color}` : undefined,
                      }}
                    >
                      {city.isFloating ? (
                        <Cloud size={12} color="#fff" />
                      ) : city.isCapitalOrLandmark ? (
                        <Sparkles size={12} color="#fff" />
                      ) : (
                        <MapPin size={10} color="#fff" />
                      )}
                    </span>

                    {(highlighted || city.isFloating || city.isNomadic) && (
                      <span
                        className="font-display pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold shadow-md"
                        style={{
                          backgroundColor: "rgba(12, 13, 18, 0.94)",
                          color: "#f5e6c4",
                          border: `1px solid ${kingdom.color}`,
                        }}
                      >
                        {city.name}
                        {city.isFloating ? " (Céus)" : city.isNomadic ? " (Nômade)" : ""}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Province Hover Banner (when hovering empty land inside a province) */}
          {!activePreview && hoveredProvince && (
            <div
              className="pointer-events-none absolute bottom-4 left-4 z-20 max-w-sm rounded-xl border p-3.5 shadow-xl backdrop-blur-md"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: hoveredProvince.color,
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: hoveredProvince.color }}
                />
                <span className="font-display text-sm font-bold">
                  Província de {hoveredProvince.name} ({hoveredProvince.elementLabel})
                </span>
              </div>
              <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                {hoveredProvince.geopolitics}
              </p>
              <p className="font-gothic mt-1 text-[10px]" style={{ color: "var(--accent)" }}>
                Clique para filtrar cidades desta província
              </p>
            </div>
          )}

          {/* Proximity Hover Floating Summary Card */}
          {activePreview && (
            <div
              className={`pointer-events-none absolute left-4 right-4 z-20 max-w-md rounded-xl border p-4 shadow-2xl backdrop-blur-md ${
                previewAtTop ? "top-4" : "bottom-4"
              }`}
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: EVERMERE_KINGDOMS[activePreview.kingdomId].color,
              }}
            >
              <div className="flex items-start gap-3">
                <img
                  src={ELEMENT_INFO[activePreview.element].icon}
                  alt={activePreview.kingdomName}
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold">{activePreview.name}</h3>
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--text-primary)",
                        border: `1px solid ${EVERMERE_KINGDOMS[activePreview.kingdomId].color}`,
                      }}
                    >
                      {activePreview.kingdomName} • {activePreview.government}
                    </span>
                  </div>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {activePreview.shortSummary}
                  </p>
                  <p className="font-gothic mt-1.5 text-[11px]" style={{ color: "var(--accent)" }}>
                    Clique no marcador para abrir o Códice completo →
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Side Lore Drawer ("Códice de Evermere") */}
        {selectedCity && (
          <aside
            className="rpg-card flex max-h-[680px] flex-col overflow-hidden md:col-span-4"
            style={{ borderTop: `3px solid ${EVERMERE_KINGDOMS[selectedCity.kingdomId].color}` }}
          >
            <div
              className="flex items-start justify-between gap-2 border-b p-5"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="flex items-center gap-3">
                <img
                  src={ELEMENT_INFO[selectedCity.element].icon}
                  alt={selectedCity.kingdomName}
                  className="h-10 w-10 object-contain"
                />
                <div>
                  <p
                    className="font-gothic text-[10px] uppercase tracking-widest"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Códice de Evermere
                  </p>
                  <p
                    className="font-gothic text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--accent)" }}
                  >
                    Reino de {selectedCity.kingdomName} ({ELEMENT_INFO[selectedCity.element].name})
                  </p>
                  <h2 className="font-display text-xl font-bold">{selectedCity.name}</h2>
                  {selectedCity.mapLabel && (
                    <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Grafia no mapa: {selectedCity.mapLabel}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCity(null)}
                className="rpg-btn-secondary !p-1.5"
                aria-label="Fechar códice"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
              <div className="flex flex-wrap gap-2">
                <span
                  className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold"
                  style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  <Landmark size={13} /> {selectedCity.government}
                </span>
                {selectedCity.isNomadic && (
                  <span
                    className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold"
                    style={{ backgroundColor: "var(--mn-soft)", color: "var(--mn-color)" }}
                  >
                    <Compass size={13} /> Cidade Nômade
                  </span>
                )}
                {selectedCity.isFloating && (
                  <span
                    className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <Cloud size={13} /> Arquipélago Flutuante
                  </span>
                )}
              </div>

              <div>
                <h3
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Visão Geral
                </h3>
                <p className="mt-1 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {selectedCity.description}
                </p>
              </div>

              <div className="rpg-divider" />

              <div>
                <h3
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Cultura & Costumes
                </h3>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {selectedCity.culture}
                </p>
              </div>

              <div>
                <h3
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Vestimentas Típicas
                </h3>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {selectedCity.clothing}
                </p>
              </div>

              <div>
                <h3
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Feriados & Celebrações
                </h3>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {selectedCity.holidays}
                </p>
              </div>

              <div>
                <h3
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Religião & Fé
                </h3>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {selectedCity.religion}
                </p>
              </div>

              <div>
                <h3
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Raças Comuns
                </h3>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {selectedCity.races}
                </p>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
