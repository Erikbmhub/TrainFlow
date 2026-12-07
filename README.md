
# TrainFlow

Aplicación Full Stack para la generación personalizada de planes de entrenamiento y el seguimiento del rendimiento deportivo.

## Documentación de la API - Swagger

La API REST de TrainFlow está documentada mediante Swagger y la especificación OpenAPI 3.0.

La documentación permite consultar los endpoints, visualizar los esquemas de datos, comprobar los parámetros y ejecutar peticiones HTTP desde el navegador.

### Acceso en entorno local

- Swagger UI: http://localhost:3001/api-docs
- Especificación OpenAPI JSON: http://localhost:3001/api-docs.json

### Endpoints documentados

| Categoría | Endpoints |
|---|---:|
| Health | 1 |
| Plans | 6 |
| Workouts | 2 |
| Workout Exercises | 3 |
| Exercises | 1 |
| Total | 13 |

### Tecnologías de documentación

- Swagger UI Express
- Swagger JSDoc
- OpenAPI 3.0.3

## Testing

El backend dispone de pruebas automatizadas mediante Node.js Test Runner y Supertest.

Para ejecutar las pruebas desde la carpeta backend:

```bash
npm test
```

Resultado de la última ejecución:

- Tests ejecutados: 4
- Tests superados: 4
- Tests fallidos: 0
