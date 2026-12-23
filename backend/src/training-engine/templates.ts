import { limits, secondsFor, volume, withinLimits } from "./volume.ts";
import { choose, type Row, type Key } from "./selection.ts";
import { prescribe, type Level, type Dose, type Method } from "./period.ts";

type Config = { goal: "strength" | "hybrid"; level: Level; days_per_cycle: number; session_minutes: 60 | 90 };
export class TemplateError extends Error {}

export function validFrequency(level: unknown, days: number) {
  if (!Number.isInteger(days)) return false;
  if (level === undefined) return days === 3 || days === 4;
  return (level === "expert" || level === "beginner" || level === "intermediate")
    && days >= (level === "expert" ? 4 : 3) && days <= 6;
}

const orders = {
  strength: {
    3: ["full", "upper", "legs"],
    4: ["legs", "upper", "posterior", "torso"],
    5: ["legs", "upper", "easy", "posterior", "torso"],
    6: ["legs", "upper", "easy", "posterior", "torso", "restore"],
  },
  hybrid: {
    3: ["athletic", "mixed", "pace"],
    4: ["athletic", "mixed", "pace", "full"],
    5: ["athletic", "mixed", "easy", "pace", "full"],
    6: ["athletic", "mixed", "easy", "pace", "full", "restore"],
  },
} as const;

const titles = {
  full: "Fuerza global", upper: "Empuje y tracción", legs: "Fuerza inferior",
  posterior: "Cadena posterior", torso: "Torso y estabilidad", easy: "Base aeróbica",
  restore: "Recuperación activa", athletic: "Técnica y fuerza inferior",
  mixed: "Torso y carrera suave", pace: "Carrera por intervalos",
};

function layout(day: keyof typeof titles, novice: boolean, long: boolean): Key[] {
  const technique: Key[] = novice ? [] : ["throw","jump","lateral"];
  const days: Record<keyof typeof titles, Key[]> = {
    full: ["hips","squat","press","row","hinge","plank","stretch"],
    upper: ["arms","press","row","shoulder","pull","biceps","pallof","chest"],
    legs: ["hips","ankle","squat","hinge","lunge","calf","plank","stretch"],
    posterior: ["hips","cat","ankle","hinge","leg","glute","curl","pallof","calf","flexor"],
    torso: ["arms","pull","shoulder","row","press","triceps","abs","chest"],
    easy: ["hips","ankle","bike","cat","stretch","flexor"],
    restore: ["cat","hips","arms","ankle","bike","stretch","chest","flexor"],
    athletic: ["hips","ankle",...technique,"squat","hinge","lunge","plank","stretch"],
    mixed: ["arms","ankle","press","row","pull","run","chest"],
    pace: ["hips","ankle","bike",...(novice ? [] : ["skip" as const]),"run","plank","stretch","flexor"],
  };
  const keys = days[day];
  // Complementos tras los movimientos principales. Evitar superar el límite de series.
  if (long) {
    if (day === "upper") keys.splice(5,1,"raise","biceps");
    if (!novice && day === "torso") keys.splice(5,0,"fly");
    if (day === "full") keys.splice(-2,0,"biceps");
    if (day === "mixed") keys.splice(-2,0,"triceps");
    if (day === "legs") keys.splice(-2,0,"quad","hipAssist");
    if (day === "athletic") keys.splice(-2,0,"curl","calf");
  }
  if (novice && day === "posterior") keys.splice(keys.indexOf("glute"),1);
  if (long && day === "upper") {
    keys.splice(keys.indexOf("pallof"),1);
    keys.unshift("cat");
  }
  if (long && !novice && day === "torso") keys.splice(keys.indexOf("abs"),1);
  if (!long && day === "upper" && !novice) keys.splice(5,0,"fly");
  return keys;
}

function slot(key: Key, day: keyof typeof titles, config: Config, spec: Row) {
  const novice = config.level === "beginner";
  const long = config.session_minutes === 90;
  const sets = novice ? 2 : long ? 4 : 3;
  const dose = (method: Method, n: number, reps: number, rest: number, notes: string, seconds?: number): Dose =>
    ({ method, sets: n, reps: seconds ? null : reps, duration_seconds: seconds ?? null,
       rest_seconds: rest, notes, target_rpe: null });

  if (spec.category === "mobility") return dose("mobility",1,10,20,"Rango cómodo y controlado.");
  if (spec.category === "flexibility") return dose("recovery",2,0,15,"Sin dolor. Alterna lados si corresponde.",20);
  if (key === "plank") return dose("stability",2,0,45,"Detente si pierdes la postura.",novice ? 20 : 35);
  if (key === "throw" && spec.tracking_type === "weight_distance")
    return { ...dose("power",2,0,120,"Empuje corto, carga controlable y vía despejada."), distance_meters: 10 };
  if (key === "throw" && spec.movement_type === "hinge")
    return dose("power",2,4,120,"Usa una carga ligera. Prioriza el control de la bisagra.");
  if (key === "lateral" && spec.tracking_type === "time")
    return dose("agility",2,0,120,"Cajón bajo. Máximo tres aterrizajes por serie, sin buscar velocidad.",10);
  if (key === "throw") return dose("power",2,3,120,"Balón ligero. Prioriza velocidad y control.");
  if (key === "jump" || key === "lateral") return dose(key === "jump" ? "plyometrics" : "agility",
    2,3,120,"Aterriza con control, estabiliza y reinicia. Detente si pierdes calidad.");
  if (key === "skip") return dose("agility",2,0,60,"Ritmo técnico, sin esfuerzo máximo.",15);
  if (key === "run" && day === "pace") {
    const n = novice ? 5 : config.level === "expert" ? 8 : 6;
    const work = long ? 120 : 60;
    const easy = novice || config.days_per_cycle === 3;
    const rpe = easy ? 4 : config.level === "expert" ? 8 : 7;
    return { ...dose(easy ? "aerobic" : "hiit", n,0,90,
      "Acelera gradualmente, frena con control y camina durante la recuperación. Sin sprint máximo.",work),
      target_rpe: rpe, interval: { repetitions:n, workSeconds:work, recoverySeconds:90, rpe } };
  }
  if (key === "bike" || key === "run") {
    const minutes = day === "pace" ? 10 : day === "mixed" ? (long ? 22 : 14)
      : day === "restore" ? (long ? 35 : 25) : (long && !novice ? 50 : 32);
    return { ...dose(day === "restore" ? "recovery" : "aerobic",1,0,0,
      key === "run" ? "Ritmo conversacional. Alterna con caminata si lo necesitas." : "Mantén un ritmo conversacional.", minutes*60),
      target_rpe: day === "restore" ? 2 : 4 };
  }
  if (key === "pallof") return dose("stability",2,8,45,"Evita rotar el tronco.");
  if (key === "glute") return dose("hypertrophy",2,10,90,"Extensión de cadera controlada.");
  if (spec.movement_type === "isolation") return dose("hypertrophy",2,10,90,"Movimiento controlado.");
  return dose("strength",key === "lunge" ? 2 : sets,config.level === "expert" ? 6 : 8,long && !novice ? 150 : 120,
    "Mantén margen y técnica estable.");
}

function block(method: Method) {
  switch (method) {
    case "mobility": return "warmup";
    case "power": case "plyometrics": case "agility": return "power";
    case "strength": return "main";
    case "stability": case "hypertrophy": return "accessory";
    case "recovery": return "cooldown";
    default: return "conditioning";
  }
}

export function buildWorkouts(config: Config, rows: Row[]) {
  const { level, days_per_cycle: days, session_minutes: minutes, goal } = config;
  if (!level || !validFrequency(level, days) || ![60,90].includes(minutes) || !Object.hasOwn(orders,goal))
    throw new TemplateError("Configuración deportiva incompatible.");
  const order = orders[goal][days as 3|4|5|6];
  const byId = new Map(rows.filter(r=>r.source === "kinetic").map(r=>[r.external_id,r]));
  // El índice cambia por configuración y aparición dentro del ciclo, nunca por semana.
  const variant = (days-3)*2 + Number(minutes === 90) + (goal === "hybrid" ? 8 : 0)
    + { beginner:0, intermediate:1, expert:4 }[level];
  const occurrences = new Map<Key,number>();
  const patterns = new Set<string>();
  const demanding = new Set<number>();
  const workouts = order.map((day,index) => {
    const keys = layout(day,level === "beginner",minutes === 90);
    if (day === "full" && goal === "hybrid") {
      // El día mixto ya contiene el empuje horizontal.
      keys[keys.indexOf("press")] = "shoulder";
      if (level !== "beginner") keys[keys.indexOf("plank")] = "abs";
    }
    const used = new Set<string>();
    const slots = keys.map((key,i) => {
      const count = occurrences.get(key) ?? 0;
      const chosen = choose(byId,key,level,variant + count,used,day);
      occurrences.set(key,count+1);
      if (!chosen) throw new TemplateError("Falta un ejercicio compatible para " + titles[day] + " (" + key + ").");
      const { row, unilateral } = chosen;
      patterns.add(row.movement_type);
      const base: Dose = slot(key,day,config,row);
      if (unilateral) base.notes += " Repeticiones por lado.";
      if (row.tracking_type === "reps") base.bodyweight = true;
      if (day === "full" && goal === "hybrid" && i === 0)
        base.notes += " Deja un día de descanso tras los intervalos intensos y recupera antes de volver a saltar.";
      return { row, base, unilateral, key };
    });

    if (level==="intermediate" && minutes===90) {
      const load = volume(slots.map(({row,base})=>({row,dose:base})));
      let excess = load.main + load.accessory - limits[level].working;
      for (const {base} of [...slots].reverse()) {
        if (excess<=0) break;
        if (base.method==="strength" && base.sets===4) {
          base.sets--;
          excess--;
        }
      }
    }
    const long = minutes === 90;
    const extended = long && !["restore","easy","pace"].includes(day);
    const warm = extended ? 8 : 5, cool = extended ? 7 : 5;
    let seconds = (warm+cool)*60 + slots.reduce((s,x)=>s+secondsFor(x.base,x.unilateral),0);
    const target = minutes * 0.9 * 60;
    const margin = () => Math.floor((minutes*60-seconds)/60);
    slots[0].base.notes += ` Antes de empezar, ${warm} min de activación general progresiva.`;
    slots[slots.length-1].base.notes += ` Termina con ${cool} min de marcha decreciente.`;

    // Una primera aproximación por patrón antes de repetir. No genera registros de carga.
    const lifts = slots.filter(x=>x.base.method === "strength" && x.row.tracking_type === "weight_reps");
    const rounds = new Map<Dose,number>();
    for (let pass=0; pass<limits[level].approaches; pass++) {
      for (const {base} of lifts) {
        if (margin()<2 || (pass>0 && seconds>=target)) break;
        rounds.set(base,pass+1);
        seconds += 120;
      }
    }
    for (const [base,n] of rounds)
      base.notes += ` Antes, ${n} × 3 repeticiones ligeras en bloques de 2 min (ajuste y pausa incluidos). Omítelas en descarga.`;

    const remaining = () => Math.max(0,target/60 - Math.ceil(seconds/60));
    const bike = slots.find(x=>x.key==="bike");
    if (bike && day!=="restore") {
      const cap = day==="pace" ? (long ? 7 : 6) : level==="beginner" ? 3 : 12;
      const extra = Math.min(cap,remaining());
      bike.base.duration_seconds! += extra*60;
      seconds += extra*60;
      if (day==="pace") {
        bike.base.target_rpe = 3;
        bike.base.notes += " Trabajo suave antes de la carrera. Reduce si notas fatiga.";
      }
    }
    if (["legs","posterior","torso","full","athletic","pace"].includes(day) && remaining()>=4) {
      const walk = Math.min(level==="beginner" ? 5 : long ? 12 : 10,remaining());
      const finish = slots.find(x=>x.base.method==="recovery")!;
      finish.base.notes += ` Antes de estirar, marcha suave a RPE 2 durante ${walk} min. Omítela en descarga.`;
      seconds += walk*60;
    }
    const workoutExercises = slots.map(({row,base},i)=>{
      const schedule = Array.from({length:12},(_,i) => prescribe(base,level,i+1));
      const first = schedule[0];
      return { exercise_id:row.id, exercise_order:i+1, block_type:block(first.method), schedule,
        sets:first.sets, reps:first.reps, duration_seconds:first.duration_seconds, distance_meters:first.distance_meters ?? null,
        rest_seconds:first.rest_seconds, target_rpe:first.target_rpe, notes:first.notes };
    });
    const load = volume(slots.map(({row,base})=>({row,dose:base})));
    if (load.hardIntervals || load.jumps) demanding.add(index);
    if (seconds > minutes*60 || !withinLimits(load,level) || new Set(keys).size !== keys.length)
      throw new TemplateError("Revisa duración, volumen o impacto en " + titles[day]);
    return { name: titles[day], day_number:index+1, estimated_minutes:Math.ceil(seconds/60), workoutExercises };
  });
  const required = ["horizontal_pull","horizontal_push","squat","hinge","vertical_pull"];
  if (days >= 4 || goal === "strength") required.push("vertical_push");
  if (required.some(p=>!patterns.has(p))
      || [...demanding].some(i=>demanding.has((i+1)%days)))
    throw new TemplateError("Distribución de fuerza o recuperación incompatible.");
  return workouts;
}
