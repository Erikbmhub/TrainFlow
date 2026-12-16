import type { Level } from "./period.ts";

export type Row = {
  id: string; source: string; external_id: string; category: string;
  movement_type: string; primary_muscle: string; tracking_type: string; equipment: string[];
  name: string; instructions: string;
};

// Contratos revisados, no un segundo catálogo. El orden resuelve empates.
// UUID de origen, categoría, patrón, grupo principal, registro, equipo, nivel mínimo y lateralidad.
type Variant = readonly [string, string, string, string, string, string, Level, boolean];
export const selection = {
  arms: [
    ["420a4421-acb9-482a-8a54-7d92c06eda63", "mobility", "mobility", "shoulders", "reps", "bodyweight", "beginner", false], // shoulder-circles
    ["d8bb214b-a098-4635-8a8b-978547aba43d", "mobility", "mobility", "shoulders", "reps", "bodyweight", "beginner", false], // arm-circles
    ["d3f47842-118c-4146-92b3-3cae67c0f697", "mobility", "mobility", "lats", "reps", "bodyweight", "beginner", false], // dynamic-back-stretch
    ["f19b5409-a38d-4b9e-969c-cc36662a533e", "mobility", "mobility", "shoulders", "reps", "bodyweight", "beginner", false], // elbow-circles
  ],
  hips: [
    ["6318d43f-397f-4679-a98d-52b7ff044ccb", "mobility", "mobility", "abductors", "reps", "bodyweight", "beginner", false], // standing-hip-circles
    ["f2fd561b-2b29-4497-a23b-f5574d4380ff", "mobility", "mobility", "abductors", "reps", "bodyweight", "intermediate", false], // hip-circles-prone
  ],
  ankle: [
    ["ec45c21c-8c30-47b4-aec3-0ed2a1809199", "mobility", "mobility", "calves", "reps", "bodyweight", "beginner", false], // ankle-circles
  ],
  cat: [
    ["4865665e-882e-45f4-821a-73e205a367da", "mobility", "mobility", "lower-back", "reps", "bodyweight", "beginner", false], // cat-cow
    ["3a16a734-344c-4f58-a22a-d775da468cd8", "mobility", "mobility", "abdominals", "reps", "stability_ball", "intermediate", false], // torso-rotation
  ],
  stretch: [
    ["20cb4bab-de14-4e6c-80cd-51369dacf72f", "flexibility", "stretch", "hamstrings", "time", "bodyweight,exercise_mat", "beginner", false], // seated-floor-hamstring-stretch
    ["e825db4d-8155-406c-97f1-8a7ce9550079", "flexibility", "stretch", "quadriceps", "time", "bodyweight", "beginner", false], // quad-stretch
    ["44215b16-fa77-4289-a528-99adbd13dde6", "flexibility", "stretch", "calves", "time", "bodyweight", "beginner", false], // standing-soleus-and-achilles-stretch
    ["fd5f7934-3778-40d5-a771-07a23afd4367", "flexibility", "stretch", "lower-back", "time", "bodyweight", "intermediate", false], // child-s-pose
  ],
  flexor: [
    ["d16ff260-bb5a-4e42-b78d-ed8614bb4520", "flexibility", "stretch", "hip_flexors", "time", "bodyweight,exercise_mat", "beginner", false], // kneeling-hip-flexor
    ["c8a13e1a-2cb2-49cf-8a2a-a5ac66b8e610", "flexibility", "stretch", "calves", "time", "bodyweight,wall", "beginner", false], // calf-stretch-hands-against-wall
  ],
  chest: [
    ["cbf74f8f-0901-417c-b382-a12587d455b1", "flexibility", "stretch", "chest", "time", "bodyweight,doorway", "beginner", false], // doorway-chest-stretch
    ["738a8995-b928-4c2e-8702-147cfa26b6d1", "flexibility", "stretch", "middle-back", "time", "bodyweight", "beginner", false], // upper-back-stretch
    ["835bb3cc-7ab9-44fa-a781-0f8f97c3bf8c", "flexibility", "stretch", "triceps", "time", "bodyweight", "intermediate", false], // triceps-stretch
  ],
  squat: [
    ["bd6fc10e-7e7a-4ad3-883e-b462c17a4622", "strength", "squat", "quadriceps", "weight_reps", "dumbbell,kettlebell", "beginner", false], // goblet-squat
    ["486e1ee3-ced8-4022-8ab7-eb5e0a4c47aa", "strength", "squat", "quadriceps", "weight_reps", "dumbbell", "intermediate", false], // dumbbell-squat
    ["d7197b65-849e-4d1b-9359-5c64b906916f", "strength", "squat", "quadriceps", "weight_reps", "dumbbell,flat_bench", "intermediate", false], // dumbbell-squat-to-a-bench
    ["605ab3e8-4491-4737-aa22-f06598adadf5", "strength", "squat", "quadriceps", "weight_reps", "barbell,squat_rack", "expert", false], // barbell-squat
    ["fafb2d9c-3867-4340-8214-7e6d5a9acea0", "strength", "squat", "quadriceps", "weight_reps", "machine", "intermediate", false], // hack-squat
    ["cb879fff-8feb-4a28-b71a-fbd17a03548b", "strength", "squat", "quadriceps", "reps", "bodyweight", "beginner", false], // bodyweight-squat
    ["7f31d328-8f85-4728-8874-2dfcb849feac", "strength", "squat", "quadriceps", "weight_reps", "machine", "intermediate", false], // smith-machine-squat
  ],
  leg: [
    ["89d7e2eb-bd09-46bb-9aa0-ad68550cb6c5", "strength", "squat", "quadriceps", "weight_reps", "leg_press_machine", "beginner", false], // leg-press
  ],
  hinge: [
    ["27ce438e-60db-4128-8f39-f85025cab1b7", "strength", "hinge", "hamstrings", "weight_reps", "dumbbell", "beginner", false], // dumbbell-romanian-extension
    ["15f4d417-d0fc-4e5d-b274-2f83a89f1c68", "strength", "hinge", "hamstrings", "weight_reps", "barbell", "intermediate", false], // romanian-deadlift
    ["e75767eb-0443-417b-a3c3-6dc162c3ef3a", "strength", "hinge", "quadriceps", "weight_reps", "trap_bar", "expert", false], // trap-bar-deadlift
    ["042ce42d-96e8-4801-8407-9279396cbd18", "strength", "hinge", "lower-back", "weight_reps", "barbell", "expert", false], // barbell-deadlift
    ["b7698955-a3ad-46f3-89c3-1fd689ad77d8", "strength", "hinge", "hamstrings", "weight_reps", "barbell", "expert", false], // sumo-deadlift
  ],
  glute: [
    ["0d2914a1-143f-4c76-a712-d845972822bf", "strength", "hinge", "glutes", "weight_reps", "barbell,flat_bench", "intermediate", false], // barbell-hip-thrust
    ["6c164b1f-8663-4bc2-909e-22f394d3c881", "strength", "isolation", "glutes", "reps", "bodyweight", "intermediate", true], // single-leg-glute-bridge
    ["8a110130-5382-47e4-b9c3-fd686216095d", "strength", "isolation", "glutes", "reps", "bodyweight", "beginner", false], // butt-lift-bridge
  ],
  lunge: [
    ["c1bf50be-2329-4dd8-8306-834690dd42dc", "strength", "lunge", "quadriceps", "weight_reps", "dumbbell", "beginner", true], // dumbbell-lunges
    ["ff896ffe-c2c5-4037-82d1-fe8524d31d0a", "strength", "lunge", "quadriceps", "weight_reps", "dumbbell", "intermediate", true], // dumbbell-rear-lunge
    ["37db639e-6a5c-4629-b7e6-1adabae7b150", "strength", "lunge", "quadriceps", "reps", "bodyweight", "beginner", true], // bodyweight-walking-lunge
    ["5bd73c95-7e16-4d47-a014-0d66da98896e", "strength", "lunge", "quadriceps", "weight_reps", "barbell,squat_rack", "expert", true], // barbell-lunge
  ],
  press: [
    ["040c3ef8-9101-4d01-a6e0-262695aefa9f", "strength", "horizontal_push", "chest", "weight_reps", "dumbbell,flat_bench", "beginner", false], // dumbbell-bench-press
    ["18a90d51-558e-4595-a721-19fa9fa68e06", "strength", "horizontal_push", "chest", "weight_reps", "adjustable_bench,dumbbell", "intermediate", false], // incline-dumbbell-press
    ["d586b5aa-c2f4-4cb5-8038-d10b03c3b763", "strength", "horizontal_push", "chest", "weight_reps", "barbell,bench_press_station,flat_bench", "expert", false], // barbell-bench-press
    ["384a3662-4207-409b-8fd1-5f118afe33cc", "strength", "horizontal_push", "chest", "reps", "bodyweight", "intermediate", false], // pushups
    ["a679cb2b-7a29-4f59-9e5e-7faf06664e6d", "strength", "horizontal_push", "chest", "weight_reps", "machine", "beginner", false], // machine-bench-press
    ["c5b0fcc0-c6c5-4047-a499-6b8ee4b84007", "strength", "horizontal_push", "chest", "weight_reps", "dumbbell,flat_bench", "intermediate", false], // dumbbell-bench-press-with-neutral-grip
    ["1d43bc87-0c78-4e48-b9a8-339caccab2ca", "strength", "horizontal_push", "chest", "weight_reps", "adjustable_bench,barbell,squat_rack", "expert", false], // barbell-incline-bench-press
    ["24b4964b-df04-4e9b-a1f7-a236f10a8fd4", "strength", "horizontal_push", "chest", "weight_reps", "adjustable_bench,dumbbell", "intermediate", false], // hammer-grip-incline-db-bench-press
    ["9ee75ead-2562-4dda-b759-2fc7d8fc89e1", "strength", "horizontal_push", "chest", "weight_reps", "barbell,bench_press_station,flat_bench", "expert", false], // barbell-bench-press-medium-grip
  ],
  row: [
    ["1069769c-bde1-4d35-957f-070c23350968", "strength", "horizontal_pull", "middle-back", "weight_reps", "cables", "beginner", false], // seated-cable-rows
    ["25a42cb6-a4aa-4c88-a955-f131760c8a38", "strength", "horizontal_pull", "middle-back", "weight_reps", "dumbbell,flat_bench", "intermediate", true], // one-arm-dumbbell-row
    ["44ca00db-6c3b-4e4b-a3e0-1e44c2deda08", "strength", "horizontal_pull", "middle-back", "weight_reps", "barbell", "expert", false], // bent-over-barbell-row
    ["40c83bfa-9011-4113-9c05-295f21c0bdf8", "strength", "horizontal_pull", "middle-back", "weight_reps", "adjustable_bench,dumbbell", "intermediate", false], // dumbbell-incline-row
    ["4b06c746-bd8a-4cc6-85c1-4a22d077e6fe", "strength", "horizontal_pull", "middle-back", "weight_reps", "dumbbell", "intermediate", false], // bent-over-two-dumbbell-row
    ["50ec36d6-78fc-4d2c-a47f-c09f41ecd581", "strength", "horizontal_pull", "middle-back", "weight_reps", "kettlebell", "intermediate", true], // one-arm-kettlebell-row
    ["86cf0212-7e53-4127-808e-1fc2a171b51d", "strength", "horizontal_pull", "middle-back", "weight_reps", "barbell", "expert", false], // reverse-grip-bent-over-rows
    ["8d3da002-5de4-40f5-aecb-5b4cfdf68c14", "strength", "horizontal_pull", "middle-back", "weight_reps", "cables", "intermediate", true], // seated-one-arm-cable-pulley-rows
    ["cd77e564-32e6-4d51-8575-1fc09e6cf06e", "strength", "horizontal_pull", "middle-back", "weight_reps", "dumbbell", "intermediate", false], // bent-over-two-dumbbell-row-with-palms-in
    ["d7474891-7700-40ae-af74-56073ea83d0d", "strength", "horizontal_pull", "lats", "weight_reps", "machine", "intermediate", false], // leverage-iso-row
  ],
  pull: [
    ["19555d90-6ae1-46e1-a109-82acd3b70f38", "strength", "vertical_pull", "lats", "weight_reps", "cables", "beginner", false], // v-bar-pulldown
    ["eb499497-bc63-451d-9e3d-4e1ca6bfd6dc", "strength", "vertical_pull", "lats", "weight_reps", "cables", "intermediate", false], // wide-grip-lat-pulldown
    ["26d8bcd3-8faa-4cd0-b91f-53e8e069084c", "strength", "vertical_pull", "lats", "weight_reps", "cables", "intermediate", false], // underhand-cable-pulldowns
    ["8e10b953-e3a3-4b00-82ef-cd9c71be64e9", "strength", "vertical_pull", "lats", "weight_reps", "cables", "intermediate", false], // close-grip-front-lat-pulldown
    ["3b92f71e-2a8d-4cb1-bbaa-8b07218ffb87", "strength", "vertical_pull", "lats", "weight_reps", "cables", "intermediate", true], // one-arm-lat-pulldown
    ["ace882b2-0462-4ff1-aba3-0d57d5d118a7", "strength", "vertical_pull", "lats", "reps", "pull_up_bar", "expert", false], // pullups
    ["ef081851-bab0-46a4-bf67-bfd376d2c5c9", "strength", "vertical_pull", "lats", "reps", "pull_up_bar", "expert", false], // chin-up
  ],
  shoulder: [
    ["01c9dec2-bd6c-4dff-976f-108b3b8fa340", "strength", "vertical_push", "shoulders", "weight_reps", "shoulder_press_machine", "beginner", false], // machine-shoulder-military-press
    ["c5ee9fe9-a22b-47e0-9239-0c7ad56b0996", "strength", "vertical_push", "shoulders", "weight_reps", "adjustable_bench,dumbbell", "intermediate", false], // seated-dumbbell-press
    ["023df5e5-9fdf-4426-bf58-724d69e43de6", "strength", "vertical_push", "shoulders", "weight_reps", "cables", "intermediate", false], // cable-shoulder-press
    ["a876c8d8-7630-4887-9b5f-2384b9a4c7fa", "strength", "vertical_push", "shoulders", "weight_reps", "barbell,squat_rack", "expert", false], // standing-military-press
    ["d609bdf6-3be2-4206-9198-095e33fffbf8", "strength", "vertical_push", "shoulders", "weight_reps", "dumbbell", "intermediate", false], // dumbbell-shoulder-press
  ],
  raise: [
    ["95d63886-d777-414e-b6fd-89a09f251b91", "strength", "isolation", "shoulders", "weight_reps", "dumbbell", "beginner", false], // dumbbell-lateral-raise
    ["0bc6c3be-db6f-4858-8456-a62a466639bc", "strength", "isolation", "shoulders", "weight_reps", "reverse_fly_machine", "beginner", false], // reverse-machine-flyes
    ["23240ddc-66b2-443d-b7c7-81ff91bfc9eb", "strength", "isolation", "shoulders", "weight_reps", "dumbbell", "intermediate", false], // side-lateral-raise
    ["a559b3e5-7719-440f-b265-da54173213ee", "strength", "isolation", "shoulders", "weight_reps", "cables", "intermediate", false], // cable-rear-delt-fly
  ],
  fly: [
    ["38727539-abb7-47a9-95f3-f4043d91d999", "strength", "isolation", "chest", "weight_reps", "cables", "intermediate", false], // cable-crossover
    ["28aacd69-0bdc-4e3f-91fc-f2436f1c9511", "strength", "isolation", "chest", "weight_reps", "machine", "intermediate", false], // butterfly
    ["4aba0e31-4c5b-45d3-b32b-1bc3480b06c7", "strength", "isolation", "chest", "weight_reps", "machine", "beginner", false], // machine-pec-fly
    ["5c67c6f4-7006-43b4-9c25-723801048192", "strength", "isolation", "chest", "weight_reps", "cables", "intermediate", false], // low-cable-crossover
    ["dbef58d1-bda6-44e3-8f8d-e0af657ef47e", "strength", "isolation", "chest", "weight_reps", "dumbbell,flat_bench", "intermediate", false], // dumbbell-flyes
  ],
  biceps: [
    ["4b1f659e-3c18-4662-a905-7a451bc611b7", "strength", "isolation", "biceps", "weight_reps", "cables,straight_bar_attachment", "beginner", false], // standing-biceps-cable-curl
    ["d449c653-6ace-431f-ac2a-94e9256b6098", "strength", "isolation", "biceps", "weight_reps", "ez_bar", "intermediate", false], // ez-bar-curl
    ["f6f0744e-8c52-4323-87ee-21c25de4e24e", "strength", "isolation", "biceps", "weight_reps", "dumbbell", "beginner", false], // hammer-curls
    ["3d2ee0a3-43a9-4b45-82ef-af75458d266e", "strength", "isolation", "biceps", "weight_reps", "machine", "beginner", false], // machine-bicep-curl
    ["5fda84b2-bae7-483a-9756-76805bd10a5e", "strength", "isolation", "biceps", "weight_reps", "dumbbell", "intermediate", true], // alternate-hammer-curl
    ["82d1ac9b-c306-4508-a492-f4916b7a989a", "strength", "isolation", "biceps", "weight_reps", "dumbbell", "intermediate", true], // dumbbell-alternate-bicep-curl
    ["a12d01ac-feeb-42df-9dc2-2c5564b23971", "strength", "isolation", "biceps", "weight_reps", "adjustable_bench,dumbbell", "intermediate", false], // incline-hammer-curls
    ["ae263ea7-039d-47c1-865e-1763edf8c56e", "strength", "isolation", "biceps", "weight_reps", "dumbbell", "intermediate", true], // cross-body-hammer-curl
    ["b486c98b-9976-4106-9168-885b2243ae40", "strength", "isolation", "biceps", "weight_reps", "cables", "intermediate", false], // cable-hammer-curls-rope-attachment
    ["c90e90a5-55a4-4b74-868c-b21e6f4792ff", "strength", "isolation", "biceps", "weight_reps", "adjustable_bench,dumbbell", "intermediate", false], // incline-dumbbell-curl
    ["dc04b2c1-9a52-41c0-9dfd-eeb6e2639e55", "strength", "isolation", "biceps", "weight_reps", "dumbbell", "intermediate", false], // dumbbell-bicep-curl
    ["e8db53da-73ac-4a4b-af78-132775a0cdbd", "strength", "isolation", "biceps", "weight_reps", "barbell", "intermediate", false], // barbell-curl
  ],
  triceps: [
    ["4b98c4ad-5c09-4561-87a4-6b0f48145d1a", "strength", "isolation", "triceps", "weight_reps", "ez_bar,flat_bench", "intermediate", false], // ez-bar-skullcrusher
    ["b921879c-7b32-45b4-9d4c-06456223b2ef", "strength", "isolation", "triceps", "weight_reps", "cables,rope_attachment", "intermediate", false], // cable-rope-overhead-triceps-extension
    ["e4ee0194-ca75-4f99-a067-67c494b6921d", "strength", "isolation", "triceps", "weight_reps", "cables,rope_attachment", "beginner", false], // triceps-pushdown-rope-attachment
    ["09dcbf5c-97d1-4512-aa6c-84188f2faf47", "strength", "isolation", "triceps", "weight_reps", "dumbbell,flat_bench", "intermediate", false], // lying-dumbbell-tricep-extension
    ["1387d8f8-0edc-4ee2-a9de-318f1911b636", "strength", "isolation", "triceps", "weight_reps", "cables", "intermediate", false], // reverse-grip-triceps-pushdown
    ["400b84e2-d746-49dc-af45-e1615fb00c71", "strength", "isolation", "triceps", "weight_reps", "cables", "intermediate", false], // triceps-pushdown
    ["a2faa3f8-886a-4078-b847-86e9d169da66", "strength", "isolation", "triceps", "weight_reps", "cables", "intermediate", false], // triceps-pushdown-v-bar-attachment
  ],
  calf: [
    ["ac6024f7-ab06-466a-88c2-7159cb149e93", "strength", "isolation", "calves", "weight_reps", "standing_calf_raise_machine", "beginner", false], // standing-calf-raises
    ["b7385c7f-1e55-4df6-b2a8-b9bf0f4752c0", "strength", "isolation", "calves", "weight_reps", "seated_calf_raise_machine", "beginner", false], // seated-calf-raise
    ["af803d51-5b1a-450a-9392-8b6c798f5138", "strength", "isolation", "calves", "weight_reps", "machine", "intermediate", false], // calf-press
    ["c7f8ce72-a495-49cb-89a5-1e13ff363b9e", "strength", "isolation", "calves", "weight_reps", "machine", "intermediate", false], // calf-press-on-the-leg-press-machine
  ],
  curl: [
    ["a7e1453b-9243-460d-94c5-59802178d804", "strength", "isolation", "hamstrings", "weight_reps", "lying_leg_curl_machine", "beginner", false], // lying-leg-curls
    ["cf2c608b-ad21-4932-956b-03b716911524", "strength", "isolation", "hamstrings", "weight_reps", "seated_leg_curl_machine", "beginner", false], // seated-leg-curl
    ["33e3e773-94b3-4262-bb22-d40a0b705c01", "strength", "isolation", "hamstrings", "weight_reps", "machine", "intermediate", true], // standing-leg-curl
  ],
  quad: [
    ["96ed3edb-556b-4b09-beee-106aeffdec76", "strength", "isolation", "quadriceps", "weight_reps", "leg_extension_machine", "beginner", false], // leg-extensions
    ["df9265a2-4cd8-445f-ba7f-9f1f7241165f", "strength", "isolation", "quadriceps", "weight_reps", "machine", "intermediate", true], // single-leg-leg-extension
  ],
  hipAssist: [
    ["1e182513-8c1f-46ac-be6c-38b81ccc466d", "strength", "isolation", "glutes", "weight_reps", "ankle_strap,cables", "intermediate", true], // one-legged-cable-kickback
    ["d46c606d-35d1-4783-82ee-b26d6d11f0c4", "strength", "isolation", "glutes", "weight_reps", "hip_abduction_machine", "beginner", false], // thigh-abductor
  ],
  abs: [
    ["561a3b19-45e0-4834-b8d0-20b98a90d20a", "strength", "isolation", "abdominals", "weight_reps", "cables,rope_attachment", "intermediate", false], // cable-crunch
    ["3f1622e6-9100-46d5-92dc-18434f5864d7", "strength", "isolation", "abdominals", "reps", "bodyweight", "intermediate", false], // tuck-crunch
    ["689fc233-6e6f-441c-9bb6-886cb3995fbe", "strength", "isolation", "abdominals", "reps", "bodyweight", "beginner", false], // reverse-crunch
    ["b76d7d8f-4fe9-4e80-a906-97c7ac75e90e", "strength", "isolation", "abdominals", "reps", "bodyweight", "intermediate", false], // crunches
    ["c6b22507-b54f-465b-a6cb-040d737b0c78", "strength", "isolation", "abdominals", "weight_reps", "machine", "intermediate", false], // ab-crunch-machine
  ],
  pallof: [
    ["a5abae0c-44fd-445e-b315-ae411e61d77c", "strength", "anti_rotation", "abdominals", "weight_reps", "cables,handle_attachment", "beginner", true], // pallof-press
  ],
  plank: [
    ["e415dbf1-eb35-4d84-a126-bf4b4f3bb295", "strength", "isometric", "abdominals", "time", "bodyweight", "beginner", false], // plank
  ],
  bike: [
    ["32f4967a-cf3d-4830-80e6-d82172a49443", "cardio", "locomotion", "quadriceps", "distance_time", "stationary_bike", "beginner", false], // bicycling-stationary
    ["1ab35247-3d4a-4988-9642-a2a97c4cae03", "cardio", "locomotion", "quadriceps", "time", "elliptical_machine", "beginner", false], // elliptical-trainer
    ["8171d494-3edd-49ae-8974-bbf7b086d5c3", "cardio", "locomotion", "quadriceps", "distance_time", "treadmill", "beginner", false], // walking-treadmill
    ["91e5e779-1f63-40ae-939a-c349013a7421", "cardio", "locomotion", "quadriceps", "distance_time", "rowing_machine", "intermediate", false], // rowing-stationary
    ["2cb7b206-56c5-4769-abbc-a7de30480736", "cardio", "locomotion", "quadriceps", "distance_time", "stationary_bike", "beginner", false], // recumbent-bike
    ["78759dd2-b7ec-48ef-9e1b-ff3fd9095ab6", "cardio", "locomotion", "quadriceps", "time", "stair_climber", "intermediate", false], // stairmaster
    ["808773b0-e161-4e47-bad7-806d325730d1", "cardio", "locomotion", "quadriceps", "time", "stair_climber", "intermediate", false], // step-mill
  ],
  run: [
    ["e0629da0-3493-48ac-bd2a-38c8d79a45da", "cardio", "locomotion", "quadriceps", "distance_time", "bodyweight", "beginner", false], // trail-running-walking
    ["c6378398-8c07-412a-b774-5499ce462abf", "cardio", "locomotion", "quadriceps", "distance_time", "treadmill", "beginner", false], // running-treadmill
    ["a8dc67ad-c43e-4d81-a587-99652aaae969", "cardio", "locomotion", "quadriceps", "distance_time", "treadmill", "beginner", false], // jogging-treadmill
  ],
  throw: [
    ["63aabe2f-d46d-4294-b795-942ff7b439ac", "power", "throw", "lats", "weight_reps", "medicine_ball", "intermediate", false], // overhead-slam
    ["a994e4d2-7fda-4827-8881-351b86650811", "power", "hinge", "glutes", "weight_reps", "kettlebell", "expert", true], // one-arm-kettlebell-swings
    ["af49e471-0bb9-41a1-9253-1235f3826260", "power", "locomotion", "quadriceps", "weight_distance", "sled,weight_plates", "expert", false], // sled-push
  ],
  jump: [
    ["c3724aca-41a9-4aff-8f40-203c17bdfed9", "power", "jump", "quadriceps", "reps", "bodyweight", "intermediate", false], // standing-long-jump
    ["22de226f-213d-43ff-a333-6832df722b26", "power", "jump", "quadriceps", "reps", "plyometric_box", "intermediate", false], // front-box-jump
    ["327000e7-d991-4a9e-a335-a4a74ce3228e", "power", "jump", "quadriceps", "reps", "bodyweight", "intermediate", false], // freehand-jump-squat
    ["407072e0-f67c-43c0-b604-9039ad6fa958", "power", "jump", "quadriceps", "reps", "bodyweight", "intermediate", false], // star-jump
    ["821ee43e-9247-45d2-a1b5-9e212c0dcda7", "power", "jump", "quadriceps", "reps", "bodyweight", "intermediate", false], // rocket-jump
  ],
  lateral: [
    ["c665d47b-089c-4b8e-8e2d-d6a924a99002", "agility", "jump", "adductors", "reps", "bodyweight", "intermediate", false], // lateral-bound
    ["13e23199-7633-40d4-a939-eb58bdc75c39", "agility", "jump", "adductors", "reps", "bodyweight,cones", "intermediate", false], // lateral-cone-hops
    ["744598da-7278-459e-af16-724bd7ab3eff", "agility", "jump", "quadriceps", "time", "plyometric_box", "expert", false], // side-to-side-box-shuffle
  ],
  skip: [
    ["dc59aedc-619a-4b9b-9806-6aae4d913496", "agility", "locomotion", "quadriceps", "time", "bodyweight", "intermediate", false], // fast-skipping
  ],
} as const satisfies Record<string, readonly Variant[]>;

export type Key = keyof typeof selection;
const levels = { beginner: 0, intermediate: 1, expert: 2 };

function matches(row: Row, spec: Variant) {
  const [id, category, pattern, muscle, tracking, equipment] = spec;
  return row.source === "kinetic" && row.external_id === id &&
    row.category === category && row.primary_muscle === muscle &&
    row.movement_type === pattern && row.tracking_type === tracking &&
    Boolean(row.name?.trim() && row.instructions?.trim()) &&
    Array.isArray(row.equipment) && [...row.equipment].sort().join(",") === equipment;
}

export function compatible(row: Row, key: Key) {
  return selection[key].some(spec => matches(row, spec));
}

export function choose(rows: Map<string, Row>, key: Key, level: Level, offset: number, used: Set<string>, day: string) {
  const options = selection[key].filter(spec => {
    if (levels[level] < levels[spec[6]]) return false;
    if (key === "squat" && spec[4] === "reps" && level !== "beginner") return false;
    if (key === "bike" && (day === "restore" || day === "pace"))
      return ["stationary_bike","elliptical_machine","treadmill"].includes(spec[5]);
    if (key === "run" && day === "pace") return spec[0] !== "a8dc67ad-c43e-4d81-a587-99652aaae969";
    return true;
  });
  for (let i = 0; i < options.length; i++) {
    const spec = options[(offset + i) % options.length];
    const row = rows.get(spec[0]);
    if (row && !used.has(row.id) && matches(row, spec)) {
      used.add(row.id);
      return { row, unilateral: spec[7] };
    }
  }
}
