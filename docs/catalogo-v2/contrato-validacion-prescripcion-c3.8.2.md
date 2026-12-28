# EVORIX — C3.8.2 · Validación no operativa de la prescripción

Erik ratificó la arquitectura y los principios de [C3.8.1](./diseno-politicas-y-microciclos-c3.8.1.md), no sus rangos numéricos. El [contrato TypeScript](../../backend/src/services/sport-prescription.types.ts) reutiliza las claves de política, necesidad y estímulo de C3.7. El [validador](../../backend/src/services/sport-prescription-validation.domain.ts) comprueba descriptores ya suministrados; no modifica el orquestador, genera sesiones ni elige ejercicios.

| Dimensión | Decisión |
|---|---|
| Validez estructural | Revisión de esquema y política coincidentes, procedencia, necesidades y papeles, días y semanas, identificadores de serie, métodos, carga/unidades, rango y escalas. Los avisos de frecuencia, recuperación o papeles semanales ausentes no equivalen a errores de formato, pero tampoco acreditan un plan. |
| Aprobación deportiva | Estado declarado, con referencia exigida si es aprobado. El módulo no comprueba autenticidad ni vigencia de la fuente. |
| Autorización y factibilidad | Siempre no autorizado y no acreditado en este bloque. Un documento estructuralmente válido o con presupuesto suficiente no demuestra viabilidad ni recuperación. |

Cuerpo griego exige papeles diferenciados de fuerza, volumen y función, vinculados a intenciones distintas y a necesidades explícitas; si falta un papel en el descriptor semanal se informa. Las series y los rangos se suministran por descriptor, sin prescribir umbrales, cadencias ni un tope de 12 para hipertrofia. Híbrido exige carrera, fuerza, potencia, explosividad y reactividad; esto no acredita las cuatro brechas pendientes. Los perfiles masculino, femenino y personalizado solo guardan énfasis configurable. Los niveles se expresan por disciplina, diferenciando fuerza, carrera y técnica pliométrica cuando se declara.

Las series físicas tienen identificador único en el borrador, incluso entre semanas. Los informes mantienen series directas e indirectas separadas por región; una anotación muscular no crea una serie adicional. Un aporte indirecto solo cuenta para frecuencia si coincide con una regla explícita de necesidad, familia, región y referencia de evidencia de la política. No se asignan coeficientes. Se cuentan días distintos por semana; el mínimo de dos se comprueba donde la regla aplica, y la aplicabilidad pendiente, los aplazamientos explicados y las carencias se notifican.

Cada bloque separa trabajo, recuperación y transiciones. En superserie los componentes comparten rondas de igual longitud: una pausa entre rondas, no una pausa completa por componente. Las transiciones entre componentes se cuentan una vez por paso y ronda; la transición posterior al bloque se cuenta una vez. Pueden participar regiones de un mismo grupo cuando se declara compatibilidad con evidencia; el validador solo acredita la presencia de esa referencia. El total incluye preparación y margen y se contrasta con el máximo suministrado. El RPE real por serie es opcional en el borrador y no se deriva del objetivo.

Running representa modalidad autónoma o combinada, capacidad inicial y horizontes variables, incluidas metas de 5, 10 y 20 km como metros parametrizables. La comparabilidad estructural exige modo, base temporal y referencia de protocolo coincidentes. No se compara directamente cinta y exterior ni tiempo activo y transcurrido. No hay programas, progresión, plazos garantizados, catálogo conectado ni dosis reales activadas.

## Evolución C3.12.1 — esquema 2

La política y el borrador deben declarar el mismo esquema y clave de
política. El esquema 1 experimental conserva sus avisos de frecuencia
y devuelve `NOT_EVALUATED` en completitud. No equivale al motor V1.
Los dos esquemas usan el mismo validador y cómputo, no motores paralelos.

- El esquema 2 conserva la necesidad principal y su estímulo y exige
  una ocurrencia con ID, identidad y configuración versionadas,
  referencia de combinación y una lista de necesidades adicionales.
  La familia se declara por separado. Se rechazan IDs de ocurrencia o
  de serie repetidos dentro del borrador, incluso entre semanas, y
  referencias duplicadas o incompatibles de necesidad y estímulo.
  Compartir la misma configuración entre ocurrencias es legítimo.
- La proyección semanal muestra la ocurrencia, sus necesidades,
  método, aportes y series. La validación comprueba coherencia de
  referencias, no su autenticidad ni la elegibilidad de un descriptor
  aislado. En composición, las identidades y configuraciones proceden
  de la selección contextual previa.
- El total físico cuenta IDs únicos de series de resistencia y
  técnicas. Los aportes directos, secundarios y funcionales se
  proyectan por región y canal. Directos y secundarios acreditados
  comparten un conjunto de días musculares sin duplicar la fecha;
  los funcionales tienen otro conjunto y no acreditan días musculares.
  Las series técnicas se informan aparte por método y no dan volumen
  directo. El descriptor de carrera sigue reservado: sus unidades
  temporales no cuentan como series de fuerza ni generan un programa.
- `completion` declara versión, alcance `SYNTHETIC_ONLY` y criterios
  con IDs únicos. Exige un criterio obligatorio de número exacto de
  sesiones no vacías y otro de techo temporal por sesión; puede añadir
  necesidad y frecuencia por canal como mínimos o preferencias.
  El tiempo respeta tanto la ventana como el techo de la política.
  Una región sin aplicabilidad evaluada no acredita frecuencia.
- Cada criterio devuelve `SATISFIED`, `UNMET` o `INSUFFICIENT_DATA`.
  La evaluación global es `COMPLETE` solo cuando todos los mínimos
  de todas las semanas se cumplen; una preferencia pendiente no impide
  ese estado. Un dato requerido desconocido da `INSUFFICIENT_DATA`
  si no existe un mínimo ya incumplido. Una estructura no interpretable
  da `NOT_EVALUATED`; un exceso de tiempo calculable sí se informa.
  Ninguno de estos estados autoriza la operación o la persistencia.
