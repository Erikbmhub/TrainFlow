# D.2 — Expedientes documentales para la demostración

**Alcance acordado:** cuerpo griego, intermedio habitual, neutro, cuatro sesiones de hasta 3600 s. Revisión de las 11 referencias de D.1, sin asignar días ni añadir alternativas. Son el conjunto de revisión con las proyecciones documentales disponibles, no un mínimo deportivo demostrado.

## Hechos verificados

Identidades `kinetic:<UUID>` contrastadas con inventario y perfil del paquete local de revisión (esquema 2, lote `C3.4-7`, SHA-256 del inventario `0b6bacdae36ee017ee42278dcba68ce6d6ab3c24c792988430dd8d03254ab503`). La huella versiona la **fuente documental**, no la identidad acreditada en contexto. Las configuraciones usan `c3.9.3-draft-1` en el [registro versionado](../../backend/src/data/catalog-v2/configuration-definitions.ts). Los papeles proceden de los [vínculos por objetivo](../../backend/src/data/catalog-v2/objective-review-links.ts) y las regiones de la [revisión regional](../../backend/src/data/catalog-v2/regional-review-definitions.ts).

| UUID | Configuración | Proyección y papel documental | Comprobación concreta pendiente |
|---|---|---|---|
| d586b5aa-c2f4-4cb5-8038-d10b03c3b763 | `bench-press-barbell-flat` | Pecho; empuje/fuerza | Estación, barra, banco plano, soportes o asistencia según contexto, rango y base de carga. |
| 1069769c-bde1-4d35-957f-070c23350968 | `seated-row-low-cable` | Espalda alta; tracción/fuerza | Polea, apoyo, accesorio, recorrido y lectura de la estación. |
| eb499497-bc63-451d-9e3d-4e1ca6bfd6dc | `lat-pulldown-wide-grip` | Dorsales; tracción/fuerza o volumen | Polea anterior, barra del agarre documentado y apoyo de muslos; no equiparar otras variantes. |
| c5ee9fe9-a22b-47e0-9239-0c7ad56b0996 | `seated-dumbbell-press` | Hombros (deltoides anterior); empuje/fuerza o volumen | Par de mancuernas, banco con respaldo y base por implemento o total explicitada. |
| 89d7e2eb-bd09-46bb-9aa0-ad68550cb6c5 | `leg-press-machine` | Cuádriceps; rodilla/volumen | Máquina concreta, ajuste, seguros y lectura; sin crédito automático a gemelos. |
| 0d2914a1-143f-4c76-a712-d845972822bf | `hip-thrust-barbell-bench` | Glúteos; posterior/volumen | Banco estable, barra, acolchado y montaje; sin crédito automático a isquios. |
| cf2c608b-ad21-4932-956b-03b716911524 | `seated-leg-curl` | Isquios; complemento de pierna/volumen | Máquina, eje y apoyo; lectura de esa estación. No sustituye una bisagra. |
| ac6024f7-ab06-466a-88c2-7159cb149e93 | `standing-calf-raise` | Gemelos; complemento de pierna/volumen | Máquina, almohadillas, apoyo y criterio de rango; lectura de esa estación. |
| 4b1f659e-3c18-4662-a905-7a451bc611b7 | `low-cable-biceps-curl` | Flexores de codo; complemento de brazos/volumen | Polea baja, barra recta, agarre y lectura de esa estación. |
| 400b84e2-d746-49dc-af45-e1615fb00c71 | `cable-triceps-pushdown` | Extensores de codo; complemento de brazos/volumen | Polea alta, accesorio concreto, rango y lectura de esa estación. |
| a5abae0c-44fd-445e-b315-ae411e61d77c | `cable-pallof-press` | Tronco/función, separado del mínimo muscular | Altura de polea, asa, apoyos y unidad por lado; contrastar el registro de la dosis técnica. |

Las condiciones se reutilizan del contraste C3.6.2 y de la consolidación C3.6.3. Hay **10/10 grupos y 5/5 necesidades con referencia nominal**, pero **0/10 grupos con frecuencia acreditada y 0/5 necesidades con oferta acreditada**. Las fichas no convierten sus músculos declarados en créditos directos o indirectos. No se presupone que una misma dosis cubra fuerza y volumen por aparecer en ambos papeles.

## Supuestos y datos pendientes

| Ámbito | Supuesto permitido para delimitar la demostración | Evidencia necesaria para cerrar |
|---|---|---|
| Identidad y elegibilidad | Se revisa solo la variante de la tabla. | Revisión de identidad en alcance; aprobación vigente por identidad, configuración, necesidad, estímulo, contexto y política; revisión de exclusiones y registro. Adjuntar referencias verificables para `catalog_review`, `context_check`, `accredited_assessment` y `recording_contract`. |
| Competencia, dosis y aportes | El perfil intermedio habitual resuelve bandas, no acredita destreza ni fija cargas. | Observación de competencia admisible; una tupla indivisible revisada por uso (método, series, reps/intensidad y base de carga o unidad técnica, trabajo, pausas, transiciones). Validar aportes por canal y sus reglas de crédito, sin duplicar dosis. |
| Disponibilidad y equipo | Cuatro ventanas de hasta 60 min, sin fechas ni gimnasio supuestos. | Día local, zona, anclaje e intervalos; inspección del equipo y accesorios concretos por franja e identificación de ventanas compatibles. El equipo requerido en la ficha no implica disponibilidad. |
| Recuperación | No se asume descanso por falta de registros. | Cargas anterior y siguiente confirmadas, ausentes con evidencia o desconocidas; reglas aplicables entre ocurrencias y bordes, versionadas, con procedencia y distinción entre veto y preferencia. |

No se introducen aprobaciones ni datos personales en el repositorio. Registrar referencias opacas, alcance y vigencia en el expediente revisado cuando se aporten. No usar estos expedientes documentales como entrada autorizada ni convertir los desconocidos en ausencias confirmadas. La asignación semanal queda expresamente fuera de D.2.
