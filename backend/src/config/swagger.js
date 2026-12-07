// Generamos la especificación OpenAPI desde el archivo YAML.
import swaggerJsdoc from "swagger-jsdoc";
import { fileURLToPath } from "node:url";

const swaggerSpec = swaggerJsdoc({
  definition: { openapi: "3.0.3", info: { title: "TrainFlow API", version: "1.0.0" } },
  apis: [fileURLToPath(new URL("../docs/openapi.yaml", import.meta.url)).replaceAll("\\", "/")],
  failOnErrors: true,
});

export default swaggerSpec;
