import { readFileSync } from "node:fs";
import yaml from "js-yaml";

// Localizamos el documento OpenAPI.
const openapiPath = new URL("../docs/openapi.yaml", import.meta.url);

// Leemos el archivo YAML.
const openapiContent = readFileSync(openapiPath, "utf8");

// Convertimos el YAML en un objeto JavaScript.
const swaggerSpec = yaml.load(openapiContent);

export default swaggerSpec;
