import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { stdin, stdout } from "node:process";

import { sequelize } from "../config/database.js";
import User from "../models/user.model.js";
import { hashPassword } from "../services/auth.service.js";
import { validateRegistration } from "../validators/auth.validator.ts";

const DEVELOPMENT_HOST =
  "ep-noisy-butterfly-bgapsdet.c-9.eu-central-1.aws.neon.tech";

let hideInput = false;

const output = new Writable({
  write(chunk, encoding, callback) {
    if (!hideInput) {
      stdout.write(chunk);
    }
    callback();
  },
});

const rl = createInterface({
  input: stdin,
  output,
  terminal: true,
});

async function createAdmin(): Promise<void> {
  const databaseUrl = new URL(process.env.DATABASE_URL ?? "");

  if (
    process.env.NODE_ENV !== "development" ||
    databaseUrl.hostname !== DEVELOPMENT_HOST ||
    databaseUrl.pathname !== "/trainflow"
  ) {
    throw new Error(
      "Operación bloqueada: solo se permite crear administradores en Neon development.",
    );
  }

  if (!stdin.isTTY) {
    throw new Error("Se requiere una terminal interactiva.");
  }

  console.log("\n=== CREAR ADMINISTRADOR TRAINFLOW ===\n");

  const username = await rl.question("Nombre de usuario: ");
  const email = await rl.question("Correo electrónico: ");

  let password: string;
  let confirmation: string;

  try {
    stdout.write("Contraseña: ");
    hideInput = true;
    password = await rl.question("");
    stdout.write("\nRepite la contraseña: ");
    confirmation = await rl.question("");
  } finally {
    hideInput = false;
    stdout.write("\n");
  }

  if (password !== confirmation) {
    throw new Error("Las contraseñas no coinciden.");
  }

  const result = await validateRegistration({
    username,
    email,
    password,
  });

  if (!result.ok) {
    for (const error of result.errors) {
      console.error(`${error.field}: ${error.message}`);
    }

    process.exitCode = 1;
    return;
  }

  const confirm = await rl.question(
    "¿Confirmas la creación del administrador en development? (s/n): ",
  );

  if (confirm.trim().toLowerCase() !== "s") {
    console.log("Operación cancelada.");
    return;
  }

  const password_hash = await hashPassword(result.data.password);

  const admin = await User.create({
    username: result.data.username,
    email: result.data.email,
    password_hash,
    role: "admin",
    subscription_type: "free",
    is_active: true,
    email_verified: false,
  });

  console.log("\nAdministrador creado correctamente.");

  console.table({
    id: admin.get("id"),
    username: admin.get("username"),
    email: admin.get("email"),
    role: admin.get("role"),
  });
}

try {
  await createAdmin();
} catch (error: unknown) {
  if (
    error instanceof Error &&
    error.name === "SequelizeUniqueConstraintError"
  ) {
    console.error("El usuario o correo electrónico ya existe.");
  } else if (error instanceof Error && error.name.startsWith("Sequelize")) {
    console.error("No se pudo crear el administrador en PostgreSQL.");
  } else {
    console.error(
      error instanceof Error ? error.message : "Error desconocido.",
    );
  }

  process.exitCode = 1;
} finally {
  rl.close();
  await sequelize.close();
}
