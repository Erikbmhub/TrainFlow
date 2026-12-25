# EVORIX — C3.7.3 · Cobertura y factibilidad

Complementa el [contrato de elegibilidad](./contrato-elegibilidad-c3.7.2.md) y registra la ejecución de CO-01 a CO-05 de la [matriz ratificada](./matriz-cobertura-y-aceptacion-c3.7.2.json). Ambos conservan su contenido como evidencia histórica. No hay integración ni oferta deportiva operativa. Se mantiene la decisión de que V2 puede reemplazar progresivamente V1, sin cambios a V1 en este bloque.

## Cobertura estructural

El evaluador recibe el conjunto completo de necesidades de la política versionada, los contextos solicitados y los dictámenes de elegibilidad producidos para una única instantánea de contexto. Comprueba la versión de política y usa cada dictamen solo en su necesidad exacta. La etapa anterior es responsable de asociar los dictámenes a esa instantánea y de aplicar todas las exclusiones vigentes; no se mezclan decisiones antiguas o de otro deportista. El resultado solo informa un estado y un motivo ordenado por necesidad, sin priorizar ni devolver una selección.

| Resultado | Criterio |
|---|---|
| `STRUCTURALLY_SUFFICIENT` | Cada obligatoria tiene al menos un aporte elegible. No implica factibilidad. |
| `CONTEXT_INCOMPLETE` | Queda una obligatoria sin cubrir pero hay un candidato cuyo único bloqueo es información insuficiente. No hay faltantes definitivos entre las obligatorias del conjunto suministrado. |
| `CONTEXT_UNSUPPORTED` | Al menos una obligatoria no tiene ningún candidato elegible ni pendiente solo de información, según el conjunto suministrado. Se conservan también los motivos de las demás necesidades. |

Lo contextual solo se activa cuando se solicita su contexto; lo complementario se diagnostica sin bloquear. Una exclusión no se transforma en falta de información, incluso si al candidato le faltan otras comprobaciones. Demostrar una segunda contribución de la misma referencia requiere otro dictamen elegible para esa necesidad; su repetición entre candidatos no multiplica la cobertura.

El híbrido completo conserva fuerza, carrera en el entorno acordado, potencia, explosividad y reactividad, sin prescribir impacto diario. Cuerpo griego distingue fuerza, hipertrofia, equilibrio y función: la auditoría muscular es una comprobación de ciclo. Se mantienen el mínimo de dos estímulos musculares semanales cuando sea viable, énfasis individualizado, complementariedad y progresión como requisitos de la política futura, no como dosis ni fórmulas del evaluador.

## Factibilidad del ciclo (contrato separado)

El comprobador recibe la cobertura y un único escenario sintético ya descrito, nunca genera horarios ni intenta alternativas. Los días son índices positivos suministrados por el fixture. El escenario admite una sesión por día; cada sesión debe caer en un día disponible y tener duración positiva. El presupuesto total se comprueba contra la suma de las duraciones reservadas. La estimación explícita de tiempo requerido debe caber dentro de cada sesión; no se calcula a partir de ejercicios. Se trabaja en minutos enteros positivos, no en series, descansos ni dosis.

El fixture atestigua por separado si la distribución de estímulos, frecuencia, complementariedad y recuperación se cumplen conjuntamente para **ese mismo escenario**, además de los controles específicos de política (p. ej., auditoría muscular). El código no calcula estas valoraciones deportivas. Cada comprobación puede estar confirmada, incumplida o desconocida; una omitida es desconocida. Las comprobaciones de calendario y tiempo se calculan y no pueden sustituirse por atestaciones.

| Resultado | Criterio |
|---|---|
| `FEASIBILITY_PENDING` | No hay cobertura suficiente para evaluar el escenario o queda una comprobación desconocida sin un incumplimiento demostrado. |
| `CYCLE_NOT_VIABLE` | Con cobertura suficiente se demuestra al menos un incumplimiento para ese escenario. No descarta otros calendarios. |
| `FIXTURE_VIABILITY_ACCREDITED` | Hay cobertura suficiente y todas las comprobaciones del escenario sintético se satisfacen. No acredita un ciclo real. |

La salida conserva motivos deterministas (por necesidad en cobertura, por comprobación en factibilidad). No emite ni persiste planes, parciales o completos, ni cambia el objetivo solicitado.
