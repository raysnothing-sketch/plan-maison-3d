"use client";

import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import HouseCanvas from "./HouseCanvas";
import PlanBoard from "./PlanBoard";
import { DEFAULT_SPEC, generatePlan } from "@/lib/house";
import { updateCaptions } from "@/lib/captions";

const STEPS = [
  {
    index: "01 · Le programme",
    title: "Une intention, pas un dessin.",
    body: "300 m², quatre chambres, garage double, séjour plein sud. Le brief fixe le cadre : le terrain, la surface, la lumière.",
    short: "Programme",
    range: [0, 0.2],
  },
  {
    index: "02 · Le plan",
    title: "Chaque pièce trouve sa place.",
    body: "Deux niveaux se tracent : garage et séjour double hauteur en bas, suite parentale et chambres en haut. Le plan reste la source de vérité.",
    short: "Plan",
    range: [0.2, 0.4],
  },
  {
    index: "03 · L'extrusion",
    title: "Le trait prend de la hauteur.",
    body: "Les cloisons quittent le sol et montent à 3,15 m. Le plan 2D devient une silhouette habitable, étage après étage.",
    short: "Murs",
    range: [0.4, 0.62],
  },
  {
    index: "04 · La toiture",
    title: "Le volume se referme.",
    body: "Toits plats à débords, volume navy en porte-à-faux, verrière centrale : la villa tient debout et la terrasse se glisse au sud.",
    short: "Toiture",
    range: [0.62, 0.82],
  },
  {
    index: "05 · La validation",
    title: "Le dessin devient un projet.",
    body: "Surface, retraits, orientation, lumière : chaque contrôle confirme la cohérence du plan et du volume.",
    short: "Livraison",
    range: [0.82, 1],
  },
] as const;

export default function HeroScrub() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const captionsRef = useRef<(HTMLDivElement | null)[]>([]);
  const railRef = useRef<(HTMLLIElement | null)[]>([]);
  const barRef = useRef<HTMLSpanElement | null>(null);
  const countRef = useRef<HTMLSpanElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const planRef = useRef<HTMLDivElement | null>(null);
  const progress = useRef(0);
  const plan = useMemo(() => generatePlan(DEFAULT_SPEC), []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current!;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const paint = (p: number) => {
      progress.current = p;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p})`;
      }
      updateCaptions(captionsRef.current, STEPS, p);
      const active = STEPS.findIndex(
        (s) => p >= s.range[0] && p <= s.range[1],
      );
      const index = active < 0 ? STEPS.length - 1 : active;
      if (countRef.current) {
        countRef.current.textContent = `0${index + 1} / 05`;
      }
      railRef.current.forEach((el, i) => {
        el?.classList.toggle("is-active", i === index);
        el?.classList.toggle("is-done", i < index);
      });
      if (hintRef.current) {
        hintRef.current.style.opacity = p > 0.03 ? "0" : "1";
      }
      if (planRef.current) {
        const fade = 1 - Math.min(1, Math.max(0, (p - 0.03) / 0.22));
        const eased = fade * fade * (3 - 2 * fade);
        planRef.current.style.opacity = eased.toFixed(3);
        planRef.current.style.transform = `translateY(${((1 - eased) * -18).toFixed(1)}px) scale(${(0.965 + eased * 0.035).toFixed(3)})`;
      }
    };

    if (reduced) {
      section.classList.add("is-static");
      paint(0.9);
      return;
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => paint(self.progress),
    });

    paint(0);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      trigger.kill();
    };
  }, []);

  const jumpTo = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const trigger = ScrollTrigger.getAll().find(
      (t) => t.trigger === section,
    );
    if (!trigger) return;
    const target = trigger.start + ((index + 0.5) / STEPS.length) * (trigger.end - trigger.start);
    window.scrollTo({ top: target, behavior: "smooth" });
  };

  return (
    <section
      ref={sectionRef}
      className="hero-scrub"
      aria-label="Démonstration : un plan 2D se transforme en maison 3D au fil du scroll"
    >
      <div className="hero-pin">
        <div className="hero-canvas">
          <HouseCanvas
            plan={plan}
            spec={DEFAULT_SPEC}
            build={progress}
            mode="auto"
          />
        </div>
        <div className="hero-plan" ref={planRef} aria-hidden="true">
          <PlanBoard plan={plan} draw />
        </div>
        <div className="hero-veil" aria-hidden="true" />

        <div className="hero-inner">
          <div className="hero-head">
            <p className="eyebrow">Élévation · atelier de plans 3D</p>
            <h1>
              Du trait
              <br />
              <em>au volume.</em>
            </h1>
            <p className="hero-lede">
              Décrivez la maison. Validez le programme. Regardez le plan
              devenir un volume, puis une maison. Le scroll fait le reste.
            </p>
          </div>

          <div className="hero-meta">
            <span>Plan 2D</span>
            <i aria-hidden="true" />
            <span>5 étapes</span>
            <i aria-hidden="true" />
            <span>100 % scroll</span>
          </div>

          <div className="hero-bottom">
            <div className="hero-copy">
              <div className="hero-captions">
                {STEPS.map((step, i) => (
                  <div
                    key={step.index}
                    className="hero-caption"
                    ref={(el) => {
                      captionsRef.current[i] = el;
                    }}
                    style={{ opacity: 0 }}
                  >
                    <span className="caption-index">{step.index}</span>
                    <h2>{step.title}</h2>
                    <p>{step.body}</p>
                  </div>
                ))}
              </div>
              <a className="btn btn-ghost hero-cta" href="#atelier">
                Créer mon plan
                <span aria-hidden="true">→</span>
              </a>
            </div>

            <ol className="hero-rail" aria-label="Étapes de la démonstration">
              {STEPS.map((step, i) => (
                <li key={step.short} ref={(el) => { railRef.current[i] = el; }}>
                  <button type="button" onClick={() => jumpTo(i)}>
                    <span>0{i + 1}</span>
                    {step.short}
                  </button>
                </li>
              ))}
              <li className="hero-rail-bar" aria-hidden="true">
                <span ref={barRef} />
              </li>
            </ol>
          </div>

          <div className="hero-foot">
            <div className="hero-hint" ref={hintRef}>
              <span>Défilez pour construire</span>
              <i aria-hidden="true" />
            </div>
            <span className="hero-count" ref={countRef}>
              01 / 05
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
