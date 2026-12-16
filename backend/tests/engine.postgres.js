import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { verifyDisposable } from "./helpers/disposable.js";
import { sequelize } from "../src/config/database.js";
import { buildWorkouts } from "../src/training-engine/templates.ts";
import migration11 from "../migrations/20261215190000-training-engine.cjs";
import seed from "../seeders/20261203161434-import-exercise-catalog.cjs";
await verifyDisposable(sequelize);
const { withTestUsers, loginUser, authenticatedRequest, Exercise, Workout, WorkoutExercise } =
  await import("./helpers/sports.helpers.js");

test("Migración 11: down y up sobre catálogo sembrado, con destino marcado y sin planes", async () => {
  await verifyDisposable(sequelize);
  const db = sequelize.getQueryInterface();
  const [[{ count }]] = await sequelize.query("SELECT count(*)::int AS count FROM training_plans");
  assert.equal(count, 0, "Ensayo reservado a una base nueva sin planes");
  const flags = async () => {
    const [ex,plan,we] = await Promise.all(["exercises","training_plans","workout_exercises"]
      .map(table=>db.describeTable(table)));
    return [!!ex.legacy,!!ex.automatic,!!plan.level,!!we.schedule];
  };
  const catalog = async () => (await sequelize.query(
    "SELECT id,source,external_id FROM exercises ORDER BY id"))[0];
  const before = await catalog();
  assert.equal(before.length,908);
  assert.deepEqual(await flags(),[true,true,true,true]);
  await migration11.down(db);
  try {
    assert.deepEqual(await flags(),[false,false,false,false]);
    assert.deepEqual(await catalog(), before);
    const [checks] = await sequelize.query(`
      SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint
      WHERE conname IN ('training_plans_days_per_cycle_check','workouts_day_number_check')`);
    assert.equal(checks.length,2);
    for (const {definition} of checks) {
      assert.match(definition,/4/);
      assert.doesNotMatch(definition,/6/);
    }
  } finally {
    await migration11.up(db);
    await seed.up(db);
  }
  assert.deepEqual(await flags(),[true,true,true,true]);
  assert.deepEqual(await catalog(),before);
  assert.equal(await Exercise.count({where:{legacy:true}}),61);
  assert.equal(await Exercise.count({where:{automatic:true}}),137);
});

test("UPSERT conserva los UUID y mantiene las 908 claves",async()=>{
  const ids = async()=> (await Exercise.findAll({attributes:["id","external_id"],order:[["external_id","ASC"]],raw:true}));
  const before = await ids();
  assert.equal(before.length,908);
  await seed.up(sequelize.getQueryInterface());
  assert.deepEqual(await ids(),before);
});

test("V1 real: aislamiento, 36 avances parciales, descarga, consulta histórica y cierre terminal",async()=>{
  await withTestUsers(["user","admin"],async([user,other])=>{
    const auth = await loginUser(user), admin = await loginUser(other);
    const api=(method,url,who=auth)=>authenticatedRequest(who,method,"/api/"+url);
    const post=(url,data)=>api("post",url).send(data);
    const config={gender:"female",goal:"hybrid",level:"intermediate",days_per_cycle:3,session_minutes:60};
    const created=await post("plans",config).expect(201);
    const plan=created.body.plan;
    assert.equal(plan.level,config.level);
    await api("patch","plans/"+plan.id+"/status").send({status:"completed"}).expect(409);
    const days=await Workout.findAll({where:{plan_id:plan.id},order:[["day_number","ASC"]]});
    const db = sequelize.getQueryInterface();
    const before = await WorkoutExercise.findAll({where:{workout_id:days[0].id},order:[["id","ASC"]],raw:true});
    assert.ok(before.length && before.every(row=>row.schedule.length===12));
    await assert.rejects(migration11.down(db),error =>
      error.original?.code==="P0001" && error.original?.message==="Existen prescripciones V1");
    assert.deepEqual(await WorkoutExercise.findAll({where:{workout_id:days[0].id},order:[["id","ASC"]],raw:true}),before);
    const tasks=await Promise.all(days.map(d=>WorkoutExercise.findAll({where:{workout_id:d.id}})));
    let first;
    for(let i=0;i<36;i++) {
      const week=Math.floor(i/3)+1;
      const exercise=tasks[i%3].find(e=>e.schedule[0].method==="strength") ?? tasks[i%3].find(e=>e.schedule[0].method==="mobility");
      const workout="workouts/"+days[i%3].id;
      const session_uuid=randomUUID();
      const session=(await post(workout+"/sessions",{session_uuid}).expect(201)).body;
      assert.equal(session.cycleNumber,week);
      const path="workout-sessions/"+session.workoutSessionId;
      first ??= path;
      const dose=session.prescription[exercise.id];
      assert.deepEqual(dose,exercise.schedule[week-1]);
      if (i===12 || i===24) {
        const info=(await api("get",workout+"/progress").expect(200)).body;
        assert.match(info.prescription[exercise.id].suggestion.reason, new RegExp("semana "+(week-2)+"$"));
      }
      if(i===3) {
        await api("get",workout+"/progress",admin).expect(404);
        const info=(await api("get",workout+"/progress").expect(200)).body;
        assert.equal(info.prescription[exercise.id].suggestion.weight,61.5);
      }
      for(let n=1;n<=dose.sets;n++) {
        const weight=dose.method==="strength"?{weight_kg:60}:{};
        await post("workout-exercises/"+exercise.id+"/sets",{session_uuid,set_number:n,reps:dose.reps,rpe:5,...weight}).expect(201);
      }
      const close=()=>post(path+"/finish",{expectedVersion:String(1+dose.sets),confirmPartial:true});
      const result=(await close().expect(200)).body.planProgress;
      assert.equal(result.program.recentEffort,true);
      if(i<35) assert.equal(result.currentCycle,Math.floor((i+1)/3)+1);
      else {
        assert.equal(result.programComplete,true);
        assert.equal(result.nextDay,null);
        assert.equal(result.progress,100);
        assert.equal((await close().expect(200)).body.planProgress.currentCycle,12);
        await post("workouts/"+days[0].id+"/sessions",{session_uuid:randomUUID()}).expect(409);
      }
    }
    const original=(await api("get",first).expect(200)).body;
    assert.equal(original.cycleNumber,1);
    assert.deepEqual(original.prescription[tasks[0][0].id],tasks[0][0].schedule[0]);
  });
});

test("Fuerza V1: experto, seis días, pausa, descarte y conflicto de creación",async()=>{
  await withTestUsers(["user"], async ([user])=>{
    const auth = await loginUser(user);
    const api=(method,url)=>authenticatedRequest(auth,method,"/api/"+url);
    const create=days=>api("post","plans").send({
      gender:"male", goal:"strength", level:"expert", days_per_cycle:days, session_minutes:90,
    });
    await create(3).expect(400);
    const attempts=await Promise.all([create(6),create(6)]);
    assert.deepEqual(attempts.map(r=>r.status).sort(),[201,409]);
    const id=attempts.find(r=>r.status===201).body.plan.id;
    const days=await Workout.findAll({where:{plan_id:id},order:[["day_number","ASC"]]});
    assert.deepEqual(days.map(d=>d.day_number),[1,2,3,4,5,6]);
    const active=(await api("post","workouts/"+days[0].id+"/sessions")
      .send({session_uuid:randomUUID()}).expect(201)).body;
    const progress=async()=> (await api("get","plans/"+id+"/progress").expect(200)).body;
    const change=status=>api("patch","plans/"+id+"/status").send({status}).expect(200);
    await change("paused");
    assert.equal((await progress()).activeSession.canWrite,false);
    await change("active");
    const result=(await api("post","workout-sessions/"+active.workoutSessionId+"/discard")
      .send({expectedVersion:active.version,confirmDiscard:true}).expect(200)).body;
    assert.equal(result.planProgress.currentCycle,1);
    assert.equal(result.planProgress.nextDay,1);
    assert.equal(result.planProgress.program.recentEffort,false);
  });
});

test("Cinco planes de referencia: misma prescripción en PostgreSQL y en las semanas de revisión", async () => {
  const available = await Exercise.findAll({where:{automatic:true},raw:true});
  for (const [goal,level,days_per_cycle,session_minutes] of [
    ["strength","intermediate",5,60], ["strength","expert",6,90],
    ["hybrid","intermediate",5,60], ["hybrid","expert",6,60], ["hybrid","expert",6,90],
  ]) {
    await withTestUsers(["user"], async ([user])=>{
      const auth=await loginUser(user);
      const config={goal,level,days_per_cycle,session_minutes};
      const response=await authenticatedRequest(auth,"post","/api/plans")
        .send({...config,gender:"female"}).expect(201);
      const days=await Workout.findAll({where:{plan_id:response.body.plan.id},order:[["day_number","ASC"]]});
      const expected=buildWorkouts(config,available);
      assert.equal(days.length,days_per_cycle);
      for(const [index,day] of days.entries()) {
        assert.equal(day.estimated_minutes,expected[index].estimated_minutes);
        const exercises=await WorkoutExercise.findAll({where:{workout_id:day.id},order:[["exercise_order","ASC"]]});
        const slots=expected[index].workoutExercises;
        assert.equal(exercises.length,slots.length);
        for(const [i,exercise] of exercises.entries()) {
          assert.equal(exercise.exercise_id,slots[i].exercise_id);
          for(const week of [1,3,4,5,11,12])
            assert.deepEqual(exercise.schedule[week-1],slots[i].schedule[week-1]);
        }
      }
    });
  }
});
