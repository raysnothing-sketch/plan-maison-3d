"use client";

import { useMemo } from "react";
import type { Opening, Plan, Room } from "@/lib/house";
import { ROOM_COLORS } from "@/lib/house";

type Props = {
  plan: Plan;
  floor?: number;
  draw?: boolean;
};

const fmt = (v: number) =>
  v.toLocaleString("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

export default function PlanBoard({ plan, floor = 0, draw = false }: Props) {
  const level = plan.floors[Math.min(floor, plan.floors.length - 1)];
  const tw = plan.terrainW;
  const td = plan.terrainD;
  const hx = (tw - plan.houseW) / 2;
  const frontY = td - 8;
  const hy = frontY - plan.houseD;

  const padX = Math.max(3.2, plan.houseW * 0.16);
  const padNorth = 3.4;
  const padSouth = Math.max(4.2, plan.houseD * 0.4);
  const vx = hx - padX;
  const vy = hy - padNorth;
  const vw = plan.houseW + padX * 2;
  const vh = plan.houseD + padNorth + padSouth;

  const toX = (x: number) => hx + x;
  const toY = (z: number) => hy + plan.houseD - z;
  const roomRect = (room: Room) => ({
    x: toX(room.x),
    y: toY(room.z + room.d),
    w: room.w,
    h: room.d,
  });

  const trees = useMemo(
    () => [
      { x: hx - 2.2, y: frontY + 3.2, r: 1.25 },
      { x: hx + plan.houseW + 2.3, y: frontY + 2.4, r: 1.05 },
      { x: hx - 1.8, y: hy - 2.6, r: 1.15 },
      { x: hx + plan.houseW + 1.9, y: hy + 2.2, r: 0.95 },
    ],
    [hx, hy, frontY, plan.houseW],
  );

  return (
    <div className="planboard">
      <div className="planboard-top">
        <span className="planboard-tag">
          {level.id === "rdc" ? "Plan RDC" : "Plan étage"}
        </span>
        <span className="planboard-scale">échelle 1:100</span>
      </div>

      <div className="planboard-meta">
        <span>{level.name}</span>
        <span>{fmt(level.surface)} m²</span>
      </div>

      <svg
        className="plan-svg"
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        role="img"
        aria-labelledby={`plan-title-${level.id} plan-desc-${level.id}`}
      >
        <title id={`plan-title-${level.id}`}>
          {level.name} de la villa, {fmt(level.surface)} mètres carrés
        </title>
        <desc id={`plan-desc-${level.id}`}>
          {level.rooms.map((r) => r.name).join(", ")}. Emprise de{" "}
          {fmt(plan.houseW)} par {fmt(plan.houseD)} mètres.
        </desc>

        <defs>
          <pattern id="grid" width="2" height="2" patternUnits="userSpaceOnUse">
            <path
              d="M 2 0 L 0 0 0 2"
              fill="none"
              stroke="#ddd5c6"
              strokeWidth="0.03"
            />
          </pattern>
          <pattern id="deck" width="0.5" height="1" patternUnits="userSpaceOnUse">
            <rect width="0.5" height="1" fill="#d9cdb8" />
            <path d="M 0.47 0 L 0.47 1" stroke="#baab92" strokeWidth="0.035" />
          </pattern>
          <pattern
            id="paving"
            width="1.1"
            height="1.1"
            patternUnits="userSpaceOnUse"
          >
            <rect width="1.1" height="1.1" fill="#dfd8ca" />
            <path d="M 0 1.1 L 1.1 0" stroke="#cfc6b5" strokeWidth="0.03" />
          </pattern>
          <pattern
            id="gravel"
            width="0.55"
            height="0.55"
            patternUnits="userSpaceOnUse"
          >
            <rect width="0.55" height="0.55" fill="#e6dfd1" />
            <circle cx="0.18" cy="0.2" r="0.035" fill="#c9bfad" />
            <circle cx="0.4" cy="0.42" r="0.025" fill="#cec4b2" />
          </pattern>
        </defs>

        {/* terrain */}
        <rect
          x="0"
          y="0"
          width={tw}
          height={td}
          fill="#eee8da"
          stroke="#c8bdab"
          strokeWidth="0.09"
          strokeDasharray="0.9 0.5"
        />
        <rect x="0" y="0" width={tw} height={td} fill="url(#grid)" opacity="0.5" />

        {/* rue */}
        <rect x="0" y={td - 1.5} width={tw} height="1.5" fill="url(#paving)" />
        <line
          x1="0"
          y1={td - 1.5}
          x2={tw}
          y2={td - 1.5}
          stroke="#b8ac98"
          strokeWidth="0.06"
        />
        <text
          x={tw - 0.8}
          y={td - 0.55}
          textAnchor="end"
          fontSize="0.62"
          fill="#6e6455"
          fontFamily="ui-monospace, monospace"
          letterSpacing="0.16"
        >
          RUE
        </text>

        {/* haies */}
        {[
          { x: 0.5, y: 1.2, w: 0.8, h: td - 4.2 },
          { x: tw - 1.3, y: 1.2, w: 0.8, h: td - 4.2 },
        ].map((hedge, i) => (
          <g key={i}>
            <rect
              x={hedge.x}
              y={hedge.y}
              width={hedge.w}
              height={hedge.h}
              fill="#cfd8bf"
              stroke="#a9b79a"
              strokeWidth="0.05"
            />
            {Array.from(
              { length: Math.max(2, Math.round(hedge.h / 1.4)) },
              (_, k) => (
                <circle
                  key={k}
                  cx={hedge.x + hedge.w / 2}
                  cy={hedge.y + 0.7 + k * 1.4}
                  r="0.33"
                  fill="#b8c6a7"
                />
              ),
            )}
          </g>
        ))}

        {/* driveway + chemin */}
        <g>
          <rect
            x={toX(plan.garage.x) - 0.25}
            y={toY(plan.garage.z) - 0.1}
            width={plan.garage.w + 0.5}
            height={td - 1.5 - (toY(plan.garage.z) - 0.1)}
            fill="url(#paving)"
            stroke="#c3b9a6"
            strokeWidth="0.05"
          />
          <rect
            x={toX(plan.porch.x + plan.porch.w / 2) - 1.3}
            y={toY(plan.porch.z) - 0.1}
            width="2.6"
            height={td - 1.5 - (toY(plan.porch.z) - 0.1)}
            fill="url(#paving)"
            stroke="#c3b9a6"
            strokeWidth="0.05"
          />
        </g>

        {/* arbres */}
        {trees.map((tree, i) => (
          <g key={i} opacity="0.85">
            <circle
              cx={tree.x}
              cy={tree.y}
              r={tree.r}
              fill="#c3cdb6"
              stroke="#9aa88e"
              strokeWidth="0.05"
            />
            <circle cx={tree.x} cy={tree.y} r="0.16" fill="#8c997f" />
            <circle
              cx={tree.x + tree.r * 0.3}
              cy={tree.y - tree.r * 0.25}
              r={tree.r * 0.55}
              fill="#d2dac6"
            />
          </g>
        ))}

        {/* terrasse couverte RDC */}
        {floor === 0 && plan.coveredTerrace ? (
          <g>
            <rect
              x={toX(plan.coveredTerrace.x)}
              y={toY(plan.coveredTerrace.z + plan.coveredTerrace.d)}
              width={plan.coveredTerrace.w}
              height={plan.coveredTerrace.d}
              fill="url(#deck)"
              stroke="#a8997f"
              strokeWidth="0.06"
            />
            <text
              x={toX(plan.coveredTerrace.x + plan.coveredTerrace.w / 2)}
              y={toY(plan.coveredTerrace.z + plan.coveredTerrace.d / 2) + 0.18}
              textAnchor="middle"
              fontSize="0.44"
              fill="#6e604c"
              fontFamily="ui-monospace, monospace"
              letterSpacing="0.04"
            >
              TERRASSE COUVERTE
            </text>
          </g>
        ) : null}

        {/* dalle / emprise */}
        <rect
          x={hx}
          y={hy}
          width={plan.houseW}
          height={plan.houseD}
          fill={floor === 0 ? "#f8f4ea" : "#f6f1e6"}
          stroke="#2b2620"
          strokeWidth="0.26"
        />

        {/* trémie / palier */}
        {floor === 1 ? (
          <g>
            <rect
              x={toX(5.6)}
              y={toY(1.4)}
              width="3.2"
              height="1.4"
              fill="#efe9dc"
              stroke="#8c8171"
              strokeWidth="0.05"
              strokeDasharray="0.22 0.16"
            />
            <text
              x={toX(7.2)}
              y={toY(1.4) + 0.85}
              textAnchor="middle"
              fontSize="0.36"
              fill="#7a6f5d"
              fontFamily="ui-monospace, monospace"
            >
              PONT
            </text>
          </g>
        ) : null}

        {/* pièces */}
        {level.rooms.map((room, i) => {
          const r = roomRect(room);
          const area = room.w * room.d;
          const compact = area < 5.4 || room.w < 1.9;
          return (
            <g
              key={room.id}
              className={draw ? "plan-room is-drawing" : "plan-room"}
              style={draw ? { animationDelay: `${110 + i * 70}ms` } : undefined}
            >
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                fill={ROOM_COLORS[room.kind]}
              />
              <FurniturePlan room={room} rect={r} />
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                fill="none"
                stroke="#2b2620"
                strokeWidth="0.06"
              />
              {!compact ? (
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 - 0.18}
                  textAnchor="middle"
                  fontSize={r.w < 2.4 ? 0.32 : 0.43}
                  fill="#2b2620"
                  fontFamily="ui-monospace, monospace"
                  letterSpacing="0.04"
                >
                  {room.name.toUpperCase()}
                </text>
              ) : null}
              {!compact ? (
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 0.36}
                  textAnchor="middle"
                  fontSize={r.w < 2.4 ? 0.3 : 0.38}
                  fill="#4f483c"
                  fontFamily="ui-monospace, monospace"
                >
                  {fmt(area)} m²
                </text>
              ) : (
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 0.12}
                  textAnchor="middle"
                  fontSize="0.28"
                  fill="#4f483c"
                  fontFamily="ui-monospace, monospace"
                >
                  {fmt(area)}
                </text>
              )}
            </g>
          );
        })}

        {/* escalier */}
        {floor === 0 ? (
          <Stair plan={plan} hx={hx} hy={hy} />
        ) : (
          <StairVoid plan={plan} hx={hx} hy={hy} />
        )}

        {/* murs */}
        <g className={draw ? "plan-walls is-drawing" : "plan-walls"}>
          {level.walls.map((wall, i) => (
            <line
              key={`${i}-${wall.x1}-${wall.z1}`}
              x1={toX(wall.x1)}
              y1={toY(wall.z1)}
              x2={toX(wall.x2)}
              y2={toY(wall.z2)}
              stroke="#2b2620"
              strokeWidth={wall.exterior ? 0.3 : 0.13}
              strokeLinecap="square"
            />
          ))}
        </g>

        {/* ouvertures */}
        <g>
          {level.openings.map((opening) => (
            <OpeningSymbol
              key={opening.id}
              opening={opening}
              hx={hx}
              hy={hy}
              houseD={plan.houseD}
            />
          ))}
        </g>

        {/* balcon */}
        {floor === 1 && plan.balcony ? (
          <g>
            <rect
              x={toX(plan.balcony.x)}
              y={toY(plan.balcony.z)}
              width={plan.balcony.w}
              height={plan.balcony.d}
              fill="#e7dfd0"
              stroke="#2b2620"
              strokeWidth="0.08"
              strokeDasharray="0.3 0.18"
            />
            <line
              x1={toX(plan.balcony.x)}
              y1={toY(plan.balcony.z)}
              x2={toX(plan.balcony.x + plan.balcony.w)}
              y2={toY(plan.balcony.z)}
              stroke="#2b2620"
              strokeWidth="0.12"
            />
            <text
              x={toX(plan.balcony.x + plan.balcony.w / 2)}
              y={toY(plan.balcony.z) + plan.balcony.d / 2 + 0.12}
              textAnchor="middle"
              fontSize="0.36"
              fill="#6e6455"
              fontFamily="ui-monospace, monospace"
            >
              BALCON
            </text>
          </g>
        ) : null}

        {/* terrasse étage */}
        {floor === 1 && plan.upperTerrace ? (
          <g>
            <rect
              x={toX(plan.upperTerrace.x)}
              y={toY(plan.upperTerrace.z + plan.upperTerrace.d)}
              width={plan.upperTerrace.w}
              height={plan.upperTerrace.d}
              fill="url(#deck)"
              stroke="#a8997f"
              strokeWidth="0.08"
            />
            <text
              x={toX(plan.upperTerrace.x + plan.upperTerrace.w / 2)}
              y={toY(plan.upperTerrace.z + plan.upperTerrace.d / 2) + 0.15}
              textAnchor="middle"
              fontSize="0.38"
              fill="#6e604c"
              fontFamily="ui-monospace, monospace"
            >
              TERRASSE
            </text>
          </g>
        ) : null}

        {/* cotes */}
        <g stroke="#7a6f5d" strokeWidth="0.04" fill="#7a6f5d">
          <line x1={hx} y1={hy - 1.4} x2={hx + plan.houseW} y2={hy - 1.4} />
          <line x1={hx} y1={hy - 1.65} x2={hx} y2={hy - 1.15} />
          <line
            x1={hx + plan.houseW}
            y1={hy - 1.65}
            x2={hx + plan.houseW}
            y2={hy - 1.15}
          />
          <text
            x={hx + plan.houseW / 2}
            y={hy - 1.72}
            textAnchor="middle"
            fontSize="0.6"
            stroke="none"
            fontFamily="ui-monospace, monospace"
          >
            {fmt(plan.houseW)} m
          </text>

          <line x1={hx - 1.4} y1={hy} x2={hx - 1.4} y2={hy + plan.houseD} />
          <line x1={hx - 1.65} y1={hy} x2={hx - 1.15} y2={hy} />
          <line
            x1={hx - 1.65}
            y1={hy + plan.houseD}
            x2={hx - 1.15}
            y2={hy + plan.houseD}
          />
          <text
            x={hx - 1.75}
            y={hy + plan.houseD / 2}
            textAnchor="middle"
            fontSize="0.6"
            stroke="none"
            fontFamily="ui-monospace, monospace"
            transform={`rotate(-90 ${hx - 1.75} ${hy + plan.houseD / 2})`}
          >
            {fmt(plan.houseD)} m
          </text>
        </g>

        {/* nord */}
        <g transform={`translate(${vx + vw - 2.1} ${vy + 2.4})`} fill="#5d5343">
          <line
            x1="0"
            y1="0.9"
            x2="0"
            y2="-0.9"
            stroke="#5d5343"
            strokeWidth="0.05"
          />
          <path d="M 0 -1.15 L 0.36 -0.5 L 0 -0.68 L -0.36 -0.5 Z" />
          <text
            x="0"
            y="-1.5"
            textAnchor="middle"
            fontSize="0.62"
            fontFamily="ui-monospace, monospace"
          >
            N
          </text>
        </g>

        {/* échelle */}
        <g transform={`translate(${vx + 0.9} ${vy + vh - 1.1})`}>
          {[0, 1, 2, 3, 4, 5].map((m) => (
            <rect
              key={m}
              x={m - 0.5}
              y="-0.05"
              width="1"
              height="0.18"
              fill={m % 2 === 0 ? "#5d5343" : "#f8f4ea"}
              stroke="#5d5343"
              strokeWidth="0.03"
            />
          ))}
          <text
            x="5"
            y="0.55"
            fontSize="0.4"
            fill="#5d5343"
            fontFamily="ui-monospace, monospace"
          >
            5 m
          </text>
        </g>
      </svg>

      {draw ? <span className="plan-scan" aria-hidden="true" /> : null}

      <div className="planboard-legend">
        <span>
          <i style={{ background: ROOM_COLORS.sejour }} /> jour
        </span>
        <span>
          <i style={{ background: ROOM_COLORS.chambre }} /> nuit
        </span>
        <span>
          <i style={{ background: ROOM_COLORS.sdb }} /> eau
        </span>
        <span>
          <i style={{ background: ROOM_COLORS.garage }} /> garage
        </span>
      </div>
    </div>
  );
}

function Stair({
  plan,
  hx,
  hy,
}: {
  plan: Plan;
  hx: number;
  hy: number;
}) {
  const st = plan.stair;
  const x = hx + st.x;
  const y = hy + plan.houseD - (st.z + st.d);
  const steps = 10;
  return (
    <g className="plan-stair">
      <rect
        x={x}
        y={y}
        width={st.w}
        height={st.d}
        fill="#efe9dc"
        stroke="#8c8171"
        strokeWidth="0.05"
      />
      {Array.from({ length: steps }, (_, i) => (
        <line
          key={i}
          x1={x}
          y1={y + (i * st.d) / steps}
          x2={x + st.w}
          y2={y + (i * st.d) / steps}
          stroke="#8c8171"
          strokeWidth="0.03"
        />
      ))}
      <line
        x1={x + st.w / 2}
        y1={y + st.d - 0.2}
        x2={x + st.w / 2}
        y2={y + 0.25}
        stroke="#6e6455"
        strokeWidth="0.05"
      />
      <path
        d={`M ${x + st.w / 2 - 0.18} ${y + 0.5} L ${x + st.w / 2} ${y + 0.2} L ${x + st.w / 2 + 0.18} ${y + 0.5}`}
        fill="none"
        stroke="#6e6455"
        strokeWidth="0.05"
      />
    </g>
  );
}

function StairVoid({
  plan,
  hx,
  hy,
}: {
  plan: Plan;
  hx: number;
  hy: number;
}) {
  const st = plan.stair;
  const x = hx + st.x;
  const y = hy + plan.houseD - (st.z + st.d);
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={st.w}
        height={st.d}
        fill="#efe7d7"
        stroke="#8c8171"
        strokeWidth="0.05"
        strokeDasharray="0.24 0.16"
      />
      <text
        x={x + st.w / 2}
        y={y + st.d / 2 + 0.12}
        textAnchor="middle"
        fontSize="0.3"
        fill="#7a6f5d"
        fontFamily="ui-monospace, monospace"
      >
        TRÉMIE
      </text>
    </g>
  );
}

function OpeningSymbol({
  opening,
  hx,
  hy,
  houseD,
}: {
  opening: Opening;
  hx: number;
  hy: number;
  houseD: number;
}) {
  const t = 0.34;
  const horizontal = opening.side === "front" || opening.side === "back";
  const along = opening.center;
  const width = opening.width;

  let cx = 0;
  let cy = 0;
  if (horizontal) {
    cx = hx + along;
    cy = hy + houseD - opening.at;
  } else {
    cx = hx + opening.at;
    cy = hy + houseD - along;
  }

  const w = horizontal ? width : t;
  const h = horizontal ? t : width;

  if (opening.kind === "garage") {
    return (
      <g>
        <rect
          x={cx - w / 2}
          y={cy - h / 2}
          width={w}
          height={h}
          fill="#3a3f45"
        />
        {Array.from({ length: 9 }, (_, i) => (
          <line
            key={i}
            x1={cx - w / 2 + (i + 0.5) * (w / 9)}
            y1={cy - h / 2}
            x2={cx - w / 2 + (i + 0.5) * (w / 9)}
            y2={cy + h / 2}
            stroke="#5c646c"
            strokeWidth="0.03"
          />
        ))}
      </g>
    );
  }

  if (opening.kind === "door" || opening.kind === "sliding") {
    const dir =
      opening.side === "front"
        ? -1
        : opening.side === "back"
          ? 1
          : opening.side === "left"
            ? 1
            : -1;
    const hingeX = horizontal ? cx - w / 2 : cx;
    const hingeY = horizontal ? cy : cy + w / 2;
    return (
      <g>
        <rect
          x={cx - w / 2}
          y={cy - h / 2}
          width={w}
          height={h}
          fill="#f8f4ea"
        />
        {opening.kind === "sliding" ? (
          <>
            <line
              x1={horizontal ? cx - w / 2 : cx - 0.08}
              y1={horizontal ? cy - 0.08 : cy - w / 2}
              x2={horizontal ? cx + w / 2 : cx - 0.08}
              y2={horizontal ? cy - 0.08 : cy + w / 2}
              stroke="#5f7883"
              strokeWidth="0.06"
            />
            <line
              x1={horizontal ? cx - w / 2 : cx + 0.08}
              y1={horizontal ? cy + 0.08 : cy + w / 2}
              x2={horizontal ? cx + w / 2 : cx + 0.08}
              y2={horizontal ? cy + 0.08 : cy - w / 2}
              stroke="#5f7883"
              strokeWidth="0.06"
            />
          </>
        ) : (
          <>
            <line
              x1={hingeX}
              y1={hingeY}
              x2={
                horizontal
                  ? hingeX
                  : hingeX + (opening.side === "left" ? 1 : -1) * w
              }
              y2={horizontal ? hingeY + dir * w : hingeY}
              stroke="#7c6a52"
              strokeWidth="0.035"
            />
            <path
              d={
                horizontal
                  ? `M ${hingeX} ${hingeY} A ${w} ${w} 0 0 1 ${hingeX + w} ${hingeY + dir * w}`
                  : `M ${hingeX} ${hingeY} A ${w} ${w} 0 0 1 ${hingeX + (opening.side === "left" ? 1 : -1) * w} ${hingeY - w}`
              }
              fill="none"
              stroke="#7c6a52"
              strokeWidth="0.035"
              strokeDasharray="0.16 0.12"
            />
          </>
        )}
      </g>
    );
  }

  return (
    <g>
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        fill="#f8f4ea"
      />
      <line
        x1={horizontal ? cx - w / 2 : cx - 0.07}
        y1={horizontal ? cy - 0.07 : cy - w / 2}
        x2={horizontal ? cx + w / 2 : cx - 0.07}
        y2={horizontal ? cy - 0.07 : cy + w / 2}
        stroke="#5f7883"
        strokeWidth="0.055"
      />
      <line
        x1={horizontal ? cx - w / 2 : cx + 0.07}
        y1={horizontal ? cy + 0.07 : cy - w / 2}
        x2={horizontal ? cx + w / 2 : cx + 0.07}
        y2={horizontal ? cy + 0.07 : cy + w / 2}
        stroke="#5f7883"
        strokeWidth="0.055"
      />
    </g>
  );
}

function FurniturePlan({ room, rect }: { room: Room; rect: { x: number; y: number; w: number; h: number } }) {
  const { x, y, w, h } = rect;
  const line = {
    fill: "none",
    stroke: "#6c6151",
    strokeWidth: 0.04,
  } as const;

  if (room.kind === "garage") {
    return (
      <g>
        {[0.28, 0.66].map((t, i) => (
          <g key={i} {...line}>
            <rect
              x={x + w * t - w * 0.16}
              y={y + h * 0.16}
              width={w * 0.32}
              height={h * 0.62}
              rx="0.24"
            />
            <line
              x1={x + w * t - w * 0.16}
              y1={y + h * 0.36}
              x2={x + w * t + w * 0.16}
              y2={y + h * 0.36}
            />
            <line
              x1={x + w * t - w * 0.16}
              y1={y + h * 0.6}
              x2={x + w * t + w * 0.16}
              y2={y + h * 0.6}
            />
          </g>
        ))}
      </g>
    );
  }

  if (room.kind === "sejour") {
    return (
      <g {...line}>
        <rect x={x + w * 0.1} y={y + h * 0.2} width={w * 0.42} height="0.95" rx="0.1" />
        <rect x={x + w * 0.56} y={y + h * 0.34} width={w * 0.26} height="0.5" rx="0.06" />
        <rect x={x + w * 0.16} y={y + h * 0.58} width={w * 0.32} height="0.9" rx="0.08" />
        <circle cx={x + w * 0.62} cy={y + h * 0.72} r="0.18" />
      </g>
    );
  }

  if (room.kind === "cuisine") {
    return (
      <g {...line}>
        <rect x={x + w * 0.06} y={y + h * 0.08} width={w * 0.55} height="0.62" />
        <rect x={x + w * 0.7} y={y + h * 0.08} width={w * 0.24} height="0.62" />
        <rect x={x + w * 0.34} y={y + h * 0.4} width={w * 0.34} height="1.05" rx="0.05" />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={x + w * (0.4 + i * 0.08)} cy={y + h * 0.58} r="0.1" />
        ))}
        <rect x={x + w * 0.24} y={y + h * 0.64} width="2.4" height="1.1" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={`c${i}`}
            cx={x + w * 0.24 + (i % 3) * 0.8 + 0.4}
            cy={y + h * 0.64 + (i < 3 ? -0.16 : 1.26)}
            r="0.16"
          />
        ))}
      </g>
    );
  }

  if (room.kind === "chambre") {
    const bw = Math.min(1.75, w * 0.62);
    const bd = Math.min(2.15, h * 0.5);
    return (
      <g {...line}>
        <rect x={x + w * 0.12} y={y + h * 0.16} width={bw} height={bd} rx="0.06" />
        <rect x={x + w * 0.12 + 0.1} y={y + h * 0.16 + 0.12} width={bw - 0.2} height="0.42" />
        <line
          x1={x + w * 0.12}
          y1={y + h * 0.16 + bd * 0.42}
          x2={x + w * 0.12 + bw}
          y2={y + h * 0.16 + bd * 0.42}
        />
        <rect x={x + w - 0.7} y={y + 0.3} width="0.42" height="0.42" />
      </g>
    );
  }

  if (room.kind === "sdb") {
    return (
      <g {...line}>
        <rect x={x + 0.2} y={y + 0.2} width={Math.min(1.25, w - 0.4)} height="0.62" rx="0.08" />
        <circle cx={x + w - 0.45} cy={y + h - 0.45} r="0.24" />
        <rect x={x + w - 0.85} y={y + 0.25} width="0.5" height="0.35" />
      </g>
    );
  }

  if (room.kind === "dressing") {
    return (
      <g {...line}>
        <rect x={x + 0.15} y={y + 0.15} width={w - 0.3} height="0.34" />
        <rect x={x + 0.15} y={y + h - 0.49} width={w - 0.3} height="0.34" />
      </g>
    );
  }

  if (room.kind === "bureau") {
    return (
      <g {...line}>
        <rect x={x + w * 0.2} y={y + h * 0.16} width={Math.min(1.8, w * 0.5)} height="0.7" />
        <circle cx={x + w * 0.45} cy={y + h * 0.42} r="0.2" />
        <rect x={x + w * 0.65} y={y + h * 0.2} width="0.4" height="1.4" />
      </g>
    );
  }

  if (room.kind === "service") {
    return (
      <g {...line}>
        <rect x={x + 0.16} y={y + 0.16} width={w - 0.32} height="0.4" />
        <circle cx={x + w - 0.45} cy={y + h - 0.4} r="0.16" />
      </g>
    );
  }

  return null;
}
