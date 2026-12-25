type ConfigurationRole = "CORE" | "COMPLEMENT";

type ConfigurationDefinition = Readonly<{
  externalId: string;
  configurationId: string;
  role: ConfigurationRole;
  equipment: readonly string[];
  configurationVersion?: string;
  reviewAddendum?: Readonly<{
    reference: string;
    previousStatus: "DOCUMENTARY_ONLY" | "CORE_PENDING";
    sourceRefs: readonly string[];
    conditions: readonly string[];
    recordingBasis: "per_implement" | "external_total";
  }>;
}>;

export const documentaryConfigurationDefinitions: readonly ConfigurationDefinition[] = [
  {
    externalId: "d586b5aa-c2f4-4cb5-8038-d10b03c3b763",
    configurationId: "bench-press-barbell-flat",
    role: "CORE",
    equipment: ["barbell", "bench_press_station", "flat_bench"],
  },
  {
    externalId: "384a3662-4207-409b-8fd1-5f118afe33cc",
    configurationId: "push-up-floor",
    role: "CORE",
    equipment: ["bodyweight"],
  },
  {
    externalId: "1069769c-bde1-4d35-957f-070c23350968",
    configurationId: "seated-row-low-cable",
    role: "CORE",
    equipment: ["cables"],
  },
  {
    externalId: "eb499497-bc63-451d-9e3d-4e1ca6bfd6dc",
    configurationId: "lat-pulldown-wide-grip",
    role: "CORE",
    equipment: ["cables"],
  },
  {
    externalId: "c5ee9fe9-a22b-47e0-9239-0c7ad56b0996",
    configurationId: "seated-dumbbell-press",
    role: "CORE",
    equipment: ["dumbbell", "adjustable_bench"],
  },
  {
    externalId: "cb879fff-8feb-4a28-b71a-fbd17a03548b",
    configurationId: "bodyweight-squat",
    role: "CORE",
    equipment: ["bodyweight"],
  },
  {
    externalId: "bd6fc10e-7e7a-4ad3-883e-b462c17a4622",
    configurationId: "goblet-squat-kettlebell",
    role: "CORE",
    equipment: ["kettlebell"],
  },
  {
    externalId: "89d7e2eb-bd09-46bb-9aa0-ad68550cb6c5",
    configurationId: "leg-press-machine",
    role: "CORE",
    equipment: ["leg_press_machine"],
  },
  {
    externalId: "0d2914a1-143f-4c76-a712-d845972822bf",
    configurationId: "hip-thrust-barbell-bench",
    role: "CORE",
    equipment: ["barbell", "flat_bench"],
  },
  {
    externalId: "8a110130-5382-47e4-b9c3-fd686216095d",
    configurationId: "glute-bridge-floor",
    role: "CORE",
    equipment: ["bodyweight"],
  },
  {
    externalId: "c6378398-8c07-412a-b774-5499ce462abf",
    configurationId: "treadmill-running",
    role: "CORE",
    equipment: ["treadmill"],
  },

  // Complementos.

  {
    externalId: "cf2c608b-ad21-4932-956b-03b716911524",
    configurationId: "seated-leg-curl",
    role: "COMPLEMENT",
    equipment: ["seated_leg_curl_machine"],
  },
  {
    externalId: "96ed3edb-556b-4b09-beee-106aeffdec76",
    configurationId: "leg-extension",
    role: "COMPLEMENT",
    equipment: ["leg_extension_machine"],
  },
  {
    externalId: "ac6024f7-ab06-466a-88c2-7159cb149e93",
    configurationId: "standing-calf-raise",
    role: "COMPLEMENT",
    equipment: ["standing_calf_raise_machine"],
  },
  {
    externalId: "d46c606d-35d1-4783-82ee-b26d6d11f0c4",
    configurationId: "machine-hip-abduction",
    role: "COMPLEMENT",
    equipment: ["hip_abduction_machine"],
  },
  {
    externalId: "95d63886-d777-414e-b6fd-89a09f251b91",
    configurationId: "dumbbell-lateral-raise",
    role: "COMPLEMENT",
    equipment: ["dumbbell"],
  },
  {
    externalId: "0bc6c3be-db6f-4858-8456-a62a466639bc",
    configurationId: "reverse-fly-machine",
    role: "COMPLEMENT",
    equipment: ["reverse_fly_machine"],
  },
  {
    externalId: "4b1f659e-3c18-4662-a905-7a451bc611b7",
    configurationId: "low-cable-biceps-curl",
    role: "COMPLEMENT",
    equipment: ["cables", "straight_bar_attachment"],
  },
  {
    externalId: "400b84e2-d746-49dc-af45-e1615fb00c71",
    configurationId: "cable-triceps-pushdown",
    role: "COMPLEMENT",
    equipment: ["cables"],
  },
  {
    externalId: "e415dbf1-eb35-4d84-a126-bf4b4f3bb295",
    configurationId: "forearm-plank-floor",
    role: "COMPLEMENT",
    equipment: ["bodyweight"],
  },
  {
    externalId: "a5abae0c-44fd-445e-b315-ae411e61d77c",
    configurationId: "cable-pallof-press",
    role: "COMPLEMENT",
    equipment: ["cables", "handle_attachment"],
  },
  {
    externalId: "32f4967a-cf3d-4830-80e6-d82172a49443",
    configurationId: "stationary-bike",
    role: "COMPLEMENT",
    equipment: ["stationary_bike"],
  },

  {
    externalId: "15f4d417-d0fc-4e5d-b274-2f83a89f1c68",
    configurationId: "barbell-romanian-deadlift-bilateral",
    configurationVersion: "c3.10.1-draft-1",
    role: "CORE",
    equipment: ["barbell"],
    reviewAddendum: {
      reference: "C3.10.1-RDL-BB-01",
      previousStatus: "CORE_PENDING",
      sourceRefs: [
        "catalog-v2-profiles-draft.json#/profiles/63",
        "backend/src/data/catalog/exercises.json#/92",
        "review-c3.6.2/catalog-v2-core-reference-review-c3.6.2.json",
        "https://dxpprod.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/"
      ],
      conditions: [
        "Configuracion bilateral de barra sin deficit.",
        "Recogida y devolucion de barra diferenciadas del tramo repetido.",
        "No contar el acceso inicial como repeticion de trabajo.",
        "Recorrido individual reproducible y control tecnico acreditado.",
        "No exigir contacto con el suelo ni profundidad universal.",
        "Registrar repeticiones bilaterales y kg totales de barra y discos.",
        "No reinterpretar historicos V1 ni transferir carga desde mancuernas."
      ],
      recordingBasis: "external_total"
    }
  },
  {
    externalId: "27ce438e-60db-4128-8f39-f85025cab1b7",
    configurationId: "dumbbell-romanian-deadlift-bilateral",
    configurationVersion: "c3.10.1-draft-1",
    role: "CORE",
    equipment: ["dumbbell"],
    reviewAddendum: {
      reference: "C3.10.1-RDL-DB-01",
      previousStatus: "DOCUMENTARY_ONLY",
      sourceRefs: [
        "catalog-v2-profiles-draft.json#/profiles/35",
        "backend/src/data/catalog/exercises.json#/160",
        "design-c3.6.3/catalog-v2-core-consolidation-c3.6.3.json",
        "https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift",
        "https://www.acefitness.org/continuing-education/certified/may-2025/8865/the-ace-do-it-better-series-the-romanian-deadlift/"
      ],
      conditions: [
        "Configuracion bilateral con dos mancuernas de igual carga.",
        "Entorno, recogida y devolucion de implementos comprobables.",
        "Recorrido individual reproducible y control tecnico acreditado.",
        "No exigir contacto con el suelo ni profundidad universal.",
        "Registrar repeticiones bilaterales y kg por mancuerna.",
        "No reinterpretar historicos V1 ni transferir carga desde barra."
      ],
      recordingBasis: "per_implement"
    }
  },

];
