"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import HouseCanvas from "./HouseCanvas";
import PlanBoard from "./PlanBoard";
import {
  DEFAULT_SPEC,
  generatePlan,
  planMetrics,
  validatePlan,
  type HouseSpec,
} from "@/lib/house";
import { fmtNumber } from "@/lib/format";

const LABELS = ["Décrire", "Valider", "Plan", "Volume", "Livrer"];

const TITLES = [
  {
    kicker: "01 — Le programme",
    title: "Décrivez la villa.",
    body: "Terrain, surface, chambres, terrasse. Quatre réglages suffisent à poser le cadre du projet sur deux niveaux.",
  },
  {
    kicker: "02 — Le contrôle",
    title: "Validez avant de dessiner.",
    body: "Le programme est confronté aux règles simples d'un plan : surfaces minimales, retraits, orientation, garage double.",
  },
  {
    kicker: "03 — Le plan",
    title: "Le plan se trace.",
    body: "Deux niveaux se dessinent : garage et séjour double hauteur au rez-de-chaussée, suite parentale et chambres à l'étage.",
  },
  {
    kicker: "04 — Le volume",
    title: "La maison se construit.",
    body: "Le rez-de-chaussée s'extrude, les baies se posent, le volume navy en porte-à-faux et la verrière se referment.",
  },
  {
    kicker: "05 — La livraison",
    title: "Validez la maison.",
    body: "Le récapitulatif rassemble le programme, les deux plans, les contrôles et les dimensions du volume.",
  },
] as const;

export default function Studio() {
  const [spec, setSpec] = useState<HouseSpec>(DEFAULT_SPEC);
  const [step, setStep] = useState(1);
  const [planReady, setPlanReady] = useState(false);
  const [buildDone, setBuildDone] = useState(false);
  const [stepAria, setStepAria] = useState("Étape 1 sur 5");

  const plan = useMemo(() => generatePlan(spec), [spec]);
  const checks = useMemo(() => validatePlan(spec, plan), [spec, plan]);
  const metrics = useMemo(() => planMetrics(spec, plan), [spec, plan]);
  const warnings = checks.filter((c) => c.status === "warn").length;
  const bedrooms = plan.floors[1].rooms.filter((r) => r.kind === "chambre")
    .length;
  const [floor, setFloor] = useState(0);

  const build = useRef(1);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const barRef = useRef<HTMLSpanElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setStepAria(`Étape ${step} sur 5, ${LABELS[step - 1]}`);
  }, [step]);

  useEffect(() => {
    tweenRef.current?.kill();
    if (step === 4) {
      build.current = 0;
      setBuildDone(false);
      const state = { v: 0 };
      tweenRef.current = gsap.to(state, {
        v: 1,
        duration: 2.5,
        ease: "power2.inOut",
        onUpdate: () => {
          build.current = state.v;
          if (barRef.current) {
            barRef.current.style.transform = `scaleX(${state.v})`;
          }
          if (pctRef.current) {
            pctRef.current.textContent = `${Math.round(state.v * 100)} %`;
          }
        },
        onComplete: () => setBuildDone(true),
      });
    } else if (step === 5) {
      build.current = 1;
      setBuildDone(true);
    } else {
      build.current = 1;
      setBuildDone(false);
    }
    return () => {
      tweenRef.current?.kill();
    };
  }, [step]);

  useEffect(() => {
    if (step !== 3) {
      setPlanReady(false);
      return;
    }
    setPlanReady(false);
    const timer = window.setTimeout(() => setPlanReady(true), 2100);
    return () => window.clearTimeout(timer);
  }, [step]);

  const update = <K extends keyof HouseSpec,>(
    key: K,
    value: HouseSpec[K],
  ) => setSpec((prev) => ({ ...prev, [key]: value }));

  const reset = () => {
    setSpec(DEFAULT_SPEC);
    setStep(1);
  };

  const download = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      programme: spec,
      plan: {
        emprise: [plan.houseW, plan.houseD],
        surfaceUtile: plan.surface,
        chambres: bedrooms,
        hauteur: Number(metrics.height.toFixed(2)),
        niveaux: plan.levels,
        etages: plan.floors.map((f) => ({
          nom: f.name,
          surface: f.surface,
          pieces: f.rooms.map((r) => ({
            nom: r.name,
            surface: Number((r.w * r.d).toFixed(1)),
            dimensions: [r.w, r.d],
          })),
          ouvertures: f.openings.map((o) => ({
            type: o.kind,
            facade: o.side,
            largeur: o.width,
          })),
        })),
        pieces: plan.rooms.map((r) => ({
          nom: r.name,
          surface: Number((r.w * r.d).toFixed(1)),
          dimensions: [r.w, r.d],
        })),
        ouvertures: plan.openings.map((o) => ({
          type: o.kind,
          facade: o.side,
          largeur: o.width,
        })),
      },
      controles: checks.map((c) => ({
        point: c.label,
        statut: c.status === "ok" ? "conforme" : "attention",
        detail: c.detail,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "elevation-programme.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="studio" id="atelier" aria-labelledby="atelier-title">
      <div className="section-head">
        <p className="eyebrow">L'atelier · cinq étapes</p>
        <h2 id="atelier-title">
          À vous de décrire.
          <br />
          <em>Nous construisons le reste.</em>
        </h2>
        <p className="section-lede">
          Un parcours guidé : le programme se transforme en plan, le plan en
          volume, le volume en maison validée. Chaque étape reste modifiable.
        </p>
      </div>

      <div className="studio-shell">
        <div className="studio-panel">
          <div className="studio-rail" aria-label="Étapes de l'atelier">
            {LABELS.map((label, i) => {
              const n = i + 1;
              return (
                <button
                  key={label}
                  type="button"
                  className="studio-rail-step"
                  aria-current={step === n ? "step" : undefined}
                  data-done={step > n}
                  disabled={n > step}
                  onClick={() => setStep(n)}
                >
                  <span>0{n}</span>
                  {label}
                </button>
              );
            })}
          </div>

          <div className="studio-content">
            <p className="studio-kicker">{TITLES[step - 1].kicker}</p>
            <h3>{TITLES[step - 1].title}</h3>
            <p className="studio-body">{TITLES[step - 1].body}</p>

            {step === 1 ? (
              <SpecForm
                spec={spec}
                update={update}
                plan={plan}
                warnings={warnings}
                onNext={() => setStep(2)}
              />
            ) : null}

            {step === 2 ? (
              <div className="stack">
                <div className="check-head">
                  <strong>
                    {checks.length - warnings} conformes
                  </strong>
                  <span>
                    {warnings
                      ? `${warnings} point${warnings > 1 ? "s" : ""} d'attention`
                      : "aucun écart"}
                  </span>
                </div>
                <ul className="checks">
                  {checks.map((check) => (
                    <li
                      key={check.id}
                      className={check.status === "warn" ? "is-warn" : ""}
                    >
                      <span className="check-icon" aria-hidden="true">
                        {check.status === "warn" ? "!" : "✓"}
                      </span>
                      <div>
                        <strong>{check.label}</strong>
                        <p>{check.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setStep(3)}
                  >
                    {warnings
                      ? "Accepter et générer le plan"
                      : "Générer le plan"}
                    <span aria-hidden="true">→</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => setStep(1)}
                  >
                    Modifier
                  </button>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="stack">
                <div className={`meter ${planReady ? "" : "is-running"}`}>
                  <span
                    className="meter-fill"
                    style={{ transform: planReady ? "scaleX(1)" : undefined }}
                  />
                </div>
                <ul className="logs">
                  <li>
                    <span>01</span> Implantation sur le terrain
                  </li>
                  <li>
                    <span>02</span> Distribution des pièces
                  </li>
                  <li>
                    <span>03</span> Murs, ouvertures, cotation
                  </li>
                </ul>
                <p className="studio-status" role="status">
                  {planReady
                    ? `Plan prêt : ${fmtNumber(plan.surface, 0)} m² utiles, ${bedrooms} chambres, ${plan.openings.length} ouvertures.`
                    : "Tracé du plan en cours…"}
                </p>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!planReady}
                    onClick={() => setStep(4)}
                  >
                    Générer la maison 3D
                    <span aria-hidden="true">→</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => setStep(2)}
                  >
                    Revenir au contrôle
                  </button>
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="stack">
                <div className="meter">
                  <span className="meter-fill" ref={barRef} />
                </div>
                <div className="build-head">
                  <strong>Construction du volume</strong>
                  <span ref={pctRef}>{buildDone ? "100 %" : "0 %"}</span>
                </div>
                <ul className="logs logs-live">
                  <li>
                    <span>01</span> Extrusion des murs porteurs
                  </li>
                  <li>
                    <span>02</span> Pose des baies et de la porte
                  </li>
                  <li>
                    <span>03</span> Assemblage de la toiture
                  </li>
                </ul>
                <p className="studio-status" role="status">
                  {buildDone
                    ? "Maquette prête. Vue 3/4, ombres douces, terrasse au sud."
                    : "Extrusion en cours…"}
                </p>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!buildDone}
                    onClick={() => setStep(5)}
                  >
                    Voir la maison
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="stack">
                <dl className="summary">
                  <div>
                    <dt>Surface utile</dt>
                    <dd>{fmtNumber(metrics.surface, 0)} m²</dd>
                  </div>
                  <div>
                    <dt>Chambres</dt>
                    <dd>{bedrooms}</dd>
                  </div>
                  <div>
                    <dt>Emprise</dt>
                    <dd>
                      {plan.houseW.toFixed(1)} × {plan.houseD.toFixed(1)} m
                    </dd>
                  </div>
                  <div>
                    <dt>Hauteur</dt>
                    <dd>{metrics.height.toFixed(1)} m</dd>
                  </div>
                  <div>
                    <dt>Niveaux</dt>
                    <dd>2 · R+1</dd>
                  </div>
                  <div>
                    <dt>Terrasse</dt>
                    <dd>{plan.upperTerrace ? "RDC + étage" : "RDC seule"}</dd>
                  </div>
                  <div>
                    <dt>Terrain</dt>
                    <dd>
                      {spec.terrainW} × {spec.terrainD} m
                    </dd>
                  </div>
                </dl>

                <ul className="delivery">
                  <li>Plans du rez-de-chaussée et de l'étage, cotés et ouverts</li>
                  <li>
                    Maquette 3D : volumes navy et crème, verrière, balcon,
                    terrasses
                  </li>
                  <li>
                    {checks.length - warnings}/{checks.length} contrôles
                    conformes
                    {warnings
                      ? `, ${warnings} écart${warnings > 1 ? "s" : ""} accepté${warnings > 1 ? "s" : ""}`
                      : ""}
                  </li>
                </ul>

                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={download}
                  >
                    Télécharger le programme
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => setStep(3)}
                  >
                    Revoir le plan
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={reset}
                  >
                    Recommencer
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <p className="studio-foot" aria-live="polite">
            <span>{stepAria}</span>
            <span>
              {plan.houseW.toFixed(1)} × {plan.houseD.toFixed(1)} m ·{" "}
              {bedrooms} ch.
            </span>
          </p>
        </div>

        <div className="studio-stage">
          {step === 1 || step >= 4 ? (
            <div className="stage-badges" aria-hidden="true">
              <span className="pill">
                <i className="dot" /> {step === 5 ? "Livraison" : "Aperçu"}
              </span>
              <span className="pill pill-quiet">
                {fmtNumber(plan.surface, 0)} m² · {bedrooms} ch.
              </span>
            </div>
          ) : null}

          {step === 1 ? (
            <HouseCanvas
              plan={plan}
              spec={spec}
              build={build}
              mode="massing"
              massing
            />
          ) : null}

          {step === 2 || step === 3 ? (
            <div className="stage-plan">
              <div className="floor-tabs" role="group" aria-label="Niveau affiché">
                {plan.floors.map((f, i) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={floor === i}
                    onClick={() => setFloor(i)}
                  >
                    {f.id === "rdc" ? "Rez-de-chaussée" : "Étage"}
                    <span>{f.surface.toFixed(1)} m²</span>
                  </button>
                ))}
              </div>
              <PlanBoard plan={plan} floor={floor} draw={step === 3} />
            </div>
          ) : null}

          {step >= 4 ? (
            <HouseCanvas
              plan={plan}
              spec={spec}
              build={build}
              mode={step === 4 ? "three-quarter" : "final"}
            />
          ) : null}

          {step === 1 || step >= 4 ? (
            <div className="stage-caption" aria-hidden="true">
              <span>Villa R+1 · 2 niveaux</span>
              <span>
                Toit plat · verrière · terrasse{" "}
                {spec.terrace ? "oui" : "non"}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function SpecForm({
  spec,
  update,
  plan,
  warnings,
  onNext,
}: {
  spec: HouseSpec;
  update: <K extends keyof HouseSpec>(key: K, value: HouseSpec[K]) => void;
  plan: ReturnType<typeof generatePlan>;
  warnings: number;
  onNext: () => void;
}) {
  const footprint = Math.max(
    60,
    (spec.terrainW - 8) * (spec.terrainD - 13),
  );
  const usable = Math.round(footprint * 2);

  return (
    <div className="stack">
      <div className="field-grid">
        <Field
          label="Largeur du terrain"
          value={spec.terrainW}
          unit="m"
          min={14}
          max={40}
          step={1}
          onChange={(v) => update("terrainW", v)}
        />
        <Field
          label="Profondeur du terrain"
          value={spec.terrainD}
          unit="m"
          min={14}
          max={40}
          step={1}
          onChange={(v) => update("terrainD", v)}
        />
      </div>

      <Field
        label="Surface habitable visée"
        value={spec.surface}
        unit="m²"
        min={180}
        max={420}
        step={5}
        onChange={(v) => update("surface", v)}
        hint={`Emprise possible ${(spec.terrainW - 8).toFixed(0)} × ${(spec.terrainD - 13).toFixed(0)} m, soit jusqu'à ${usable} m² sur deux niveaux.`}
      />

      <div className="field">
        <span className="field-label">Chambres</span>
        <div className="segmented" role="group" aria-label="Nombre de chambres">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={spec.bedrooms === n}
              onClick={() => update("bedrooms", n)}
            >
              {n}
            </button>
          ))}
        </div>
        <small className="field-hint">
          {spec.bedrooms >= 4
            ? "Quatre chambres à l'étage, dont une suite parentale."
            : "La quatrième chambre devient bureau."}
        </small>
      </div>

      <label className="switch">
        <input
          type="checkbox"
          checked={spec.terrace}
          onChange={(e) => update("terrace", e.target.checked)}
        />
        <span className="switch-track" aria-hidden="true">
          <span />
        </span>
        <span className="switch-text">
          Terrasse d'étage
          <small>Plein ciel au-dessus du séjour, pergola légère.</small>
        </span>
      </label>

      <div className="spec-preview">
        <span>
          Emprise <strong>{plan.houseW.toFixed(1)} × {plan.houseD.toFixed(1)} m</strong>
        </span>
        <span>
          Utile <strong>{fmtNumber(plan.surface, 0)} m²</strong>
        </span>
        <span>
          Contrôles{" "}
          <strong className={warnings ? "text-warn" : ""}>
            {warnings ? `${warnings} alerte${warnings > 1 ? "s" : ""}` : "conformes"}
          </strong>
        </span>
      </div>

      <div className="btn-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onNext}
        >
          Valider la description
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  hint?: string;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        <strong>
          {value} <small>{unit}</small>
        </strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}
