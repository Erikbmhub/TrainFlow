# EVORIX — C3.7.4 · Prioridad contextual y vigencia

Este contrato complementa los de [elegibilidad](./contrato-elegibilidad-c3.7.2.md) y [cobertura y factibilidad](./contrato-cobertura-y-factibilidad-c3.7.3.md). Ordena candidatos para **una necesidad**; no selecciona una combinación para un ciclo, no certifica factibilidad y no autoriza prescripción. Se conserva Cuerpo griego como objetivo diferenciado de la primera V2 operativa y se mantiene la posibilidad de reemplazar progresivamente V1, sin tocarlo en este bloque.

## Alcance y reglas de orden

El paquete de evaluación contiene dictámenes de elegibilidad de una única instantánea, una política contextual aprobada y, cuando existen, la cobertura de esa misma instantánea y la constancia de continuidad de una referencia previa. El selector exige coincidencia de necesidad y versión de política en los dictámenes; no toma decisiones de otro objetivo, estímulo, nivel o contexto. Si el mismo candidato trae dictámenes contradictorios, no entra en el orden. La clave del candidato es la tupla identidad, revisión de identidad, configuración y revisión de configuración. No se transfieren méritos ni equivalencias por nombre, familia o similitud.

La política versionada declara el esquema `ADEQUACY_THEN_CONTINUITY_V1` y la adecuación acreditada, por candidato exacto, para el objetivo, estímulo, nivel y contexto evaluados. La política distingue aptitud general y especialización. Un especialista no entra en el orden si no coincide con la especialización solicitada en esa política, aunque tenga adecuación preferente. No hay bonificación por novedad ni penalización por contar repeticiones.

| Precedencia | Criterio | Motivo |
|---|---|---|
| 1 | Adecuación al estímulo: `PREFERRED` antes de `SUITABLE`; `UNSUITABLE` no entra | La adecuación deportiva acreditada prevalece sobre conservar una referencia o aumentar variedad. Las categorías proceden de datos de política, no de puntos ni pesos. |
| 2 | Continuidad comparable acreditada para la misma referencia y configuración | Si la adecuación es igual, conservar una referencia útil permite comparar resultados. No se supone comparabilidad de históricos ambiguos, ni se impone la rotación. |
| 3 | Comparación ordinal de la clave en su representación JSON de tupla, ascendente | Resuelve empates reproduciblemente; no acredita superioridad deportiva. |

El resultado declara ámbito y versión de política, esquema y criterios, candidatos elegibles, orden de candidatos con prioridad acreditada, referencias opacas de evidencia y criterio decisivo entre cada par consecutivo. También indica hallazgos por candidato. Una prioridad ausente, ambigua o sin evidencia, una elegibilidad pendiente de información o una continuidad no acreditada dejan la evaluación incompleta: el orden disponible es diagnóstico. Si no queda candidato adecuado y no hay información pendiente, se declara `NO_SUITABLE_CANDIDATE`. La cobertura ausente o insuficiente no se oculta ni se convierte en un plan. No se devuelve un ejercicio «elegido» ni autorización de uso.

## Contrato de vigencia

| Dato de instantánea | Cambios que obligan a actualizarlo |
|---|---|
| Ámbito y `contextRef` | Cambios en la necesidad, objetivo, estímulo o nivel; cambio de deportista, restricciones, entorno u otros hechos contextuales pertinentes. La referencia es opaca, sin PII. |
| Revisión de equipo y configuración | Otro modelo, material, montaje, disponibilidad o ajustes que cambien las condiciones de uso. |
| Revisión de evidencia | Cambios, sustitución o revocación en las evidencias, aprobaciones o comparabilidad utilizada; las caducidades temporales también acotan el horizonte. |
| Revisión de exclusiones | Cualquier actualización del conjunto aplicable de exclusiones preventivas. |
| Revisión de catálogo y clave/versionado de política | Cambios de identidades o configuraciones catalogadas; cambios de prioridades, reglas, alcance o retirada de la aprobación de la política. |

El productor de confianza debe evaluar elegibilidad, cobertura y prioridades contra **la misma instantánea**, emitir revisiones coherentes y acotar `validUntil` al primer límite de vigencia aplicable, sin valores implícitos. Se comprueba `evaluatedAt ≤ at < validUntil` en milisegundos explícitos, además del ámbito y revisiones. Si cambian, faltan revisiones o ya no hay vigencia, no se emite un orden reutilizable. Para cualquier uso futuro se repetirá la comprobación pura con la instantánea actual; ante discrepancia se descarta la evaluación y se recalcula. La función compara valores, no obtiene revisiones, verifica firmas ni evita por sí sola carreras entre esa comprobación y una escritura futura.

## Continuidad de la matriz

La [matriz ratificada](./matriz-cobertura-y-aceptacion-c3.7.2.json) conserva su contenido histórico. PS-04 acredita con fixtures la parte de continuidad y repetición de PO-01; PS-05 la puerta de especialización de PO-03. PS-03 acredita políticas contextuales diferenciadas, incluida Cuerpo griego, pero **no** completa PO-02: no comprueba su distribución real de fuerza, hipertrofia, equilibrio ni trabajo funcional. No se certifican PO como políticas operativas ni los casos RE de una integración futura.
