import { secondsFor, volume, withinLimits } from "../src/training-engine/volume.ts";
import test from "node:test";
import assert from "node:assert/strict";
import master from "../src/data/catalog/exercises.json" with { type: "json" };
import raw from "../src/data/raw/kinetic-es.json" with { type: "json" };
import { buildWorkouts, validFrequency, TemplateError } from "../src/training-engine/templates.ts";
import { suggest, roundDown } from "../src/training-engine/load.ts";
import { phase } from "../src/training-engine/period.ts";

const rows = master.filter(e=>e.automatic).map(e=>({...e,id:e.external_id}));
test("Maestro cubre la descarga una vez y separa revisión de selección", () => {
  assert.equal(master.length,908);
  assert.deepEqual(new Set(master.map(e=>e.source+":"+e.external_id)),new Set(raw.map(e=>"kinetic:"+e.id)));
  assert.equal(master.filter(e=>e.legacy).length,61);
  assert.equal(master.filter(e=>e.image_url).length,114);
  assert.equal(rows.length,137);
  assert.equal(rows.filter(row=>row.legacy).length,61);
  assert.ok(rows.some(row=>!row.image_url));
  assert.ok(master.every(e=>e.automatic === !e.review.length));
});

for (const level of ["beginner","intermediate","expert"])
  for (const days_per_cycle of [3,4,5,6])
    for (const session_minutes of [60,90])
      for (const goal of ["strength","hybrid"]) {
        const config = {level,days_per_cycle,session_minutes,goal};
        test(JSON.stringify(config), () => {
          if (level==="expert" && days_per_cycle===3)
            return assert.throws(()=>buildWorkouts(config,rows),TemplateError);
          const workouts = buildWorkouts(config,rows);
          assert.deepEqual(workouts,buildWorkouts(config,[...rows].reverse()));
          assert.equal(workouts.length,days_per_cycle);
          assert.ok(workouts.every(w=>w.estimated_minutes<=session_minutes));
          const exercises = workouts.flatMap(w=>w.workoutExercises);
          const patterns = new Set(exercises.map(e=>rows.find(r=>r.id===e.exercise_id).movement_type));
          for (const p of ["squat","hinge","horizontal_push","horizontal_pull","vertical_pull"])
            assert.ok(patterns.has(p));
          if (days_per_cycle >= 4) assert.ok(patterns.has("vertical_push"));
          const methods = exercises.map(e=>e.schedule[0].method);
          if(level==="beginner") assert.ok(!methods.some(m=>["plyometrics","hiit","power"].includes(m)));
          if(goal==="hybrid") assert.ok(exercises.some(e=>e.schedule[0].interval));
          const volume = i=>exercises.reduce((v,e)=>v+e.schedule[i].sets,0);
          for (const week of [4,8,12]) {
            assert.equal(phase(week,level).deload,true);
            assert.ok(volume(week-1)<volume(week-2));
            assert.ok(exercises.every(e=>e.schedule.length===12 && (e.schedule[week-1].target_rpe??0)<=5));
          }
        });
      }

test("Fallo controlado sin material o nivel válido",()=>{
  assert.equal(validFrequency(undefined,5),false);
  assert.equal(validFrequency("admin",4),false);
  assert.throws(()=>buildWorkouts({goal:"strength",level:"beginner",days_per_cycle:3,session_minutes:60},
    rows.map(e=>({...e,equipment:[]}))),TemplateError);
});

test("Comparación sin extras, cargas mixtas, cierres ajenos al ciclo ni descarga anterior",()=>{
  const schedule = Array(12).fill({sets:2,reps:8,target_rpe:7,method:"strength"});
  const one = {set_number:1,weight_kg:60,reps:8,rpe:5};
  const two = {...one,set_number:2};
  const prev = {cycleNumber:3,status:"finished",registeredSets:[one,two,{...one,set_number:3,weight_kg:90}]};
  const get = (week,history)=>suggest(schedule,week,"expert",history,2.5);
  assert.equal(get(5,[prev,{...prev,cycleNumber:4}]).weight,62.5);
  assert.equal(get(4,[prev]).weight,52.5);
  assert.equal(get(5,[]),null);
  assert.equal(get(5,[{...prev,status:"discarded"}]),null);
  assert.equal(get(5,[{...prev,registeredSets:[one]}]),null);
  assert.equal(get(5,[{...prev,registeredSets:[one,{...two,weight_kg:55}]}]),null);
  for(const change of [{reps:7},{rpe:10}])
    assert.ok(get(5,[{...prev,registeredSets:[one,{...two,...change}]}]).weight<60);
  assert.equal(roundDown(63,2.5),62.5);
  assert.equal(suggest(schedule.map(e=>({...e,method:"power"})),5,"expert",[prev]),null);
});

test("Todas las variantes autorizadas aparecen en alguna configuración real",()=>{
  const selected=new Set();
  for(const goal of ["strength","hybrid"]) for(const level of ["beginner","intermediate","expert"])
    for(const days_per_cycle of [3,4,5,6]) for(const session_minutes of [60,90]) {
      if(!validFrequency(level,days_per_cycle)) continue;
      const workouts=buildWorkouts({goal,level,days_per_cycle,session_minutes},rows);
      for(const day of workouts) {
        assert.equal(new Set(day.workoutExercises.map(e=>e.exercise_id)).size,day.workoutExercises.length);
        for(const e of day.workoutExercises) {
          selected.add(e.exercise_id);
          const row=rows.find(r=>r.id===e.exercise_id);
          for(const dose of e.schedule) {
            assert.equal(!!dose.reps,row.tracking_type.includes("reps"));
            assert.equal(!!dose.duration_seconds,row.tracking_type.includes("time"));
            assert.equal(!!dose.distance_meters,row.tracking_type==="weight_distance");
            if (dose.interval) assert.equal(dose.interval.repetitions,dose.sets);
          }
          for(const i of [3,7,11]) {
            const normal=e.schedule[i-1], light=e.schedule[i];
            assert.ok(light.sets<=normal.sets);
            assert.ok((light.target_rpe??0)<=(normal.target_rpe??0));
            if(normal.duration_seconds) assert.ok(light.duration_seconds<normal.duration_seconds);
            if(normal.distance_meters) assert.ok(light.distance_meters<normal.distance_meters);
          }
        }
      }
    }
  assert.deepEqual(selected,new Set(rows.map(r=>r.id)));
});

test("Cambios de patrón, identidad o equipo excluyen la variante y se usa una alternativa",()=>{
  const config={goal:"strength",level:"intermediate",days_per_cycle:5,session_minutes:60};
  const first=buildWorkouts(config,rows)[0].workoutExercises[2];
  for (const patch of [{source:"ajeno"},{movement_type:"jump"},{equipment:[]},{instructions:""}]) {
    const changed=rows.map(r=>r.id===first.exercise_id?{...r,...patch}:r);
    const next=buildWorkouts(config,changed)[0].workoutExercises[2];
    assert.notEqual(first.exercise_id,next.exercise_id);
  }
});

test("Carga tras descarga: vuelve a la última referencia normal y excluye peso corporal",()=>{
  const normal={method:"strength",sets:2,reps:8,target_rpe:7};
  const schedule=Array(12).fill(normal);
  const history=[3,4,7,8].map(cycleNumber=>({cycleNumber,status:"finished",
    registeredSets:[1,2].map(set_number=>({set_number,weight_kg:cycleNumber%4?60:40,reps:8,rpe:6}))}));
  for (const week of [5,9]) {
    const s=suggest(schedule,week,"intermediate",history);
    assert.equal(s.weight,61.5);
    assert.ok(s.reason.endsWith("semana "+(week-2)));
    assert.equal(suggest(schedule.map(d=>({...d,bodyweight:true})),week,"expert",history),null);
  }
});

test("Tiempo sin doble recuperación y con trabajo por lado",()=>{
  const dose={sets:3,duration_seconds:60,rest_seconds:90,interval:{recoverySeconds:90}};
  assert.equal(secondsFor(dose,false),60+180+180);
  assert.equal(secondsFor({...dose,duration_seconds:null},true),60+210+180);
});

test("44 programas completos, carga, tiempo y descargas",()=>{
  const byId=new Map(rows.map(r=>[r.id,r]));
  let plans=0, sessions=0, inRange=0;
  for (const level of ["beginner","intermediate","expert"])
    for(const goal of ["strength","hybrid"])
      for(const days_per_cycle of [3,4,5,6])
        for(const session_minutes of [60,90]) {
          if (!validFrequency(level,days_per_cycle)) continue;
          const days=buildWorkouts({level,goal,days_per_cycle,session_minutes},rows);
          plans++;
          for(const day of days) {
            sessions++;
            if(day.estimated_minutes>=session_minutes*.9) inRange++;
            const entries=day.workoutExercises.map(e=>({row:byId.get(e.exercise_id),schedule:e.schedule}));
            const first=volume(entries.map(x=>({row:x.row,dose:x.schedule[0]})));
            for(let w=0;w<12;w++) {
              const light=w%4===3;
              const doses=entries.map(x=>({row:x.row,dose:x.schedule[w]}));
              const v=volume(doses);
              assert.ok(withinLimits(v,level));
              assert.equal(Object.values(v.muscles).reduce((a,b)=>a+b,0),v.main+v.accessory);
              if(light) {
                assert.equal(v.hardIntervals,0);
                if(first.main) assert.ok(v.main<first.main);
                if(first.jumps) assert.ok(v.jumps<first.jumps);
              } else assert.deepEqual(v.patterns,first.patterns);
              let seconds=0;
              for(const {dose:d} of doses) {
                seconds+=secondsFor(d,d.notes.includes("por lado"));
                for(const match of d.notes.matchAll(/(\d+) min de (activación|marcha)/g)) seconds+=60*Number(match[1]);
                if(!light) {
                  seconds+=120*Number(d.notes.match(/Antes, (\d+) ×/)?.[1]??0);
                  seconds+=60*Number(d.notes.match(/durante (\d+) min/)?.[1]??0);
                }
              }
              if(!light) assert.equal(Math.ceil(seconds/60),day.estimated_minutes);
              assert.ok(seconds<=session_minutes*60);
            }
          }
        }
  assert.deepEqual([plans,sessions,inRange],[44,204,126]);
});

test("El límite incluye autocarga y excluye preparación y estabilidad",()=>{
  const row=rows[0];
  const entry=(method,sets)=>({row,dose:{method,sets,bodyweight:true}});
  const v=volume([entry("strength",11),entry("hypertrophy",2),entry("stability",2),entry("mobility",1)]);
  assert.equal(v.main+v.accessory,13);
  assert.equal(withinLimits(v,"beginner"),false);
  assert.equal(withinLimits(v,"intermediate"),true);
  assert.equal(withinLimits({...v,hardIntervals:7},"intermediate"),false);
  assert.equal(withinLimits({...v,jumps:13},"expert"),false);
});
