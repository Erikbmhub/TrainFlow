# EVORIX — Informe de cierre C3.7.2

**Estado:** evaluador puro implementado y validado localmente; sin integración ni despliegue. Rama `feature/catalogo-deportivo-v2`, base `073ed46`. Se conservaron los cambios documentales locales anteriores.

## Resultados

| Aspecto | Resultado |
|---|---|
| Decisión arquitectónica | V2 puede evolucionar o reemplazar V1. Los cambios futuros justificados de contratos, esquemas y datos deportivos no exigen mantener dos motores. Se deben preservar las funciones útiles y la autenticación y seguridad auditadas. Reinicializar o eliminar datos requiere verificación y autorización expresas. V1 no cambia en este bloque. |
| Evaluador | Una función TypeScript sin efectos externos evalúa identidad/configuración versionadas, necesidad, contexto y política. Exige aprobación, aplica exclusión por identidad y comprueba requisitos con evidencia admisible. Devuelve un dictamen, motivos estables y referencias opacas, nunca puntuaciones o dosis. |
| Evidencia | Separadas declaración, comprobación contextual y competencia acreditada. Incertidumbre obligatoria, incompatibilidad, revocación y excepciones sin justificación bloquean. La vigencia usa el instante explícito, no el reloj del sistema. |
| Carga | Una captura nueva y explícita puede resultar elegible aunque existan cargas históricas ambiguas. No se convierte ni mezcla el historial incompatible. |
| Política futura | Híbrido completo conserva fuerza, carrera, potencia, explosividad y reactividad, sin impacto diario. Cuerpo griego sigue requerido: fuerza, hipertrofia, equilibrio y función, con dos estímulos musculares semanales cuando sea viable, énfasis individualizado, complementariedad y progresión. |
| Cobertura | Se distingue cobertura estructural de factibilidad conjunta en el ciclo. La auditoría de equilibrio muscular es una comprobación de planificación, no un ejercicio. CO, PO y RE siguen pendientes. |
| Catálogo e integridad | Las 908 identidades y perfiles y las 39 exclusiones siguen intactas. V1 conserva sus 137 automáticos; cero activaciones V2. Coinciden la huella registrada del contrato original y las 17 huellas de fuentes. La matriz sucesora registra también la huella actual de la matriz original como referencia, sin modificarla. |

## Archivos

| Archivo | Cambio |
|---|---|
| [exercise-eligibility.domain.ts](../../backend/src/services/exercise-eligibility.domain.ts) | Tipos y evaluación pura: primero exclusión y aprobación, luego requisitos por clave, con referencias deduplicadas. |
| [exercise-eligibility.domain.test.js](../../backend/tests/exercise-eligibility.domain.test.js) | Casos sintéticos EL-01 a EL-17 y comprobaciones de alcance, privacidad y determinismo. |
| [contrato-elegibilidad-c3.7.2.md](./contrato-elegibilidad-c3.7.2.md) | Ratificación, frontera de confianza y reglas del dictamen; sucede al contrato externo sin sobrescribirlo. |
| [matriz-cobertura-y-aceptacion-c3.7.2.json](./matriz-cobertura-y-aceptacion-c3.7.2.json) | Conserva los 20 casos originales, añade ocho EL y separa los 11 casos posteriores no ejecutados de los 17 EL verificados. |
| [AGENTS.md](../../AGENTS.md) y [SDD.md](../SDD.md) | Decisión aprobada, alcance, evidencia y punto de continuidad. |
| [informe-c3.7.2.md](./informe-c3.7.2.md) | Informe de cierre del bloque. |

## Pruebas ejecutadas

| Comprobación | Resultado |
|---|---|
| EL-01 a EL-09 | **9/9.** Aprobación sintética válida, exclusión, equipo, técnica, registro nuevo, vigencia/configuración, alcance de aprobación, impacto y preferencia opcional. |
| EL-10 a EL-17 | **8/8.** Históricos ambiguos con captura comparable, requisito ausente, excepción no justificada, fuente no admitida, contradicción, revocación, múltiples motivos y vigencia explícita. |
| Regresión focalizada de motor V1 y métricas | **60/60.** 57 de motor y 3 de métricas; 77/77 en total con EL. |
| `npm run typecheck` en backend | Correcto, TypeScript estricto. |
| Sintaxis | JavaScript correcto con `node --check`. Ese modo de Node no procesó el TypeScript directamente; el módulo se comprobó con el typecheck y su importación real en las pruebas. |
| Lint pertinente | No aplicable: no hay lint de backend configurado y no se modificó frontend. |
| Integridad y `git diff --check` | Correctos. Se comprobó también el whitespace de los archivos nuevos sin añadirlos al índice y la correspondencia entre casos EL de la matriz y de las pruebas. |

Comandos focalizados desde el backend: `node --test tests/exercise-eligibility.domain.test.js tests/workout-metrics.domain.test.js tests/engine.test.js`, `npm run typecheck` y `node --check tests/exercise-eligibility.domain.test.js`. No se ejecutó la suite completa, HTTP ni PostgreSQL; no hay integración que certificar en este bloque. Sin cambios en README, OpenAPI, diagramas, autenticación, seguridad, catálogo, configuración o datos. Sin commit, push ni merge.

## Conclusiones y siguiente paso

La elegibilidad contextual está validada como decisión reproducible sobre entradas sintéticas. No acredita referencias reales, competencia individual ni viabilidad de un plan. En una integración posterior, el riesgo principal es usar aprobaciones, versiones, exclusiones o evidencias obsoletas o no confiables: el futuro adaptador deberá resolverlas desde fuentes autorizadas y verificar que el contexto no cambió antes de prescribir.

**Siguiente paso recomendado, no iniciado:** especificar y autorizar el comprobador de cobertura estructural y factibilidad de ciclo con fixtures, usando los casos CO. Mantener el selector, la prescripción, la progresión y el catálogo operativo fuera de ese primer bloque.
