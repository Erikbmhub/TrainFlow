import { useLayoutEffect, useRef } from "react";
import "./WorkoutProgress.css";

interface WorkoutProgressProps {
  completed: number;
  total: number;
  percentage: number;
  children: React.ReactNode;
}

const WorkoutProgress = ({ completed, total, percentage, children }: WorkoutProgressProps) => {
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const progress = panel.current;
    const app = progress?.closest(".app");
    const header = app?.querySelector(".header");
    const footer = app?.querySelector(".footer");
    if (!progress || !header) return;

    // El alto puede cambiar por el nombre, los avisos o el ajuste de líneas.
    const root = document.documentElement;
    const measure = () => {
      const top = header.getBoundingClientRect().height;
      const bottom = footer?.getBoundingClientRect().height ?? 0;
      const height = progress.getBoundingClientRect().height;
      progress.style.top = `${top}px`;
      root.style.setProperty("--workout-top", `${top + height}px`);
      root.style.setProperty("--workout-bottom", `${bottom}px`);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header, { box: "border-box" });
    observer.observe(progress, { box: "border-box" });
    if (footer) observer.observe(footer, { box: "border-box" });

    return () => {
      observer.disconnect();
      root.style.removeProperty("--workout-top");
      root.style.removeProperty("--workout-bottom");
    };
  }, []);

  return (
    <div ref={panel} className="workout-progress">
      <div className="workout-progress__summary" role="status" aria-atomic="true">
        <span>{completed}/{total} ejercicios</span>
        <strong>{percentage}% completado</strong>
      </div>
      <progress
        className="workout-progress__bar"
        aria-label="Progreso del entrenamiento"
        value={percentage}
        max={100}
      />
      {children}
    </div>
  );
};

export default WorkoutProgress;
