// Importamos los tipos de datos de Sequelize.
import { DataTypes } from "sequelize";

// Importamos la conexión a PostgreSQL.
import { sequelize } from "../config/database.js";

// ========================================
// EXPRESIONES REGULARES
// ========================================

// Caracteres permitidos y longitud entre 3 y 12.
const USERNAME_FORMAT_REGEX = /^[A-Za-z0-9_-]{3,12}$/;

// El nombre debe contener al menos tres letras.
const USERNAME_LETTERS_REGEX = /[A-Za-z].*[A-Za-z].*[A-Za-z]/;

// ========================================
// MODELO USER
// ========================================

const User = sequelize.define(
  "User",
  {
    // Identificador único universal.
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
    },

    // Nombre de usuario.
    username: {
      type: DataTypes.STRING(12),
      allowNull: false,

      validate: {
        notEmpty: true,

        // Validación personalizada del formato.
        validFormat(value) {
          if (!USERNAME_FORMAT_REGEX.test(value)) {
            throw new Error(
              "El nombre de usuario debe tener entre 3 y 12 caracteres y solo puede contener letras, números, guiones y guiones bajos."
            );
          }
        },

        // Validación personalizada del número de letras.
        minimumLetters(value) {
          if (!USERNAME_LETTERS_REGEX.test(value)) {
            throw new Error(
              "El nombre de usuario debe contener al menos tres letras."
            );
          }
        },
      },
    },

    // Correo electrónico único.
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,

      // Normalizamos el correo antes de almacenarlo.
      set(value) {
        this.setDataValue(
          "email",
          typeof value === "string"
            ? value.trim().toLowerCase()
            : value
        );
      },

      validate: {
        notEmpty: true,

        isEmail: {
          msg: "El correo electrónico no es válido.",
        },
      },
    },

    // Hash de la contraseña.
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: true,

      validate: {
        notEmpty: true,
      },
    },

    // Identificador de autenticación mediante Google.
    google_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,

      validate: {
        notEmpty: true,
      },
    },

    // Fotografía de perfil opcional.
    profile_image_url: {
      type: DataTypes.STRING(2048),
      allowNull: true,
      defaultValue: null,

      validate: {
        isUrl: {
          msg: "La URL de la fotografía no es válida.",
        },
      },
    },

    // Rol dentro de la plataforma.
    role: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "user",

      validate: {
        isIn: [["user", "admin"]],
      },
    },

    // Nivel de suscripción.
    subscription_type: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "free",

      validate: {
        isIn: [["free", "premium"]],
      },
    },

    // Estado de habilitación de la cuenta.
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    // Estado de verificación del correo electrónico.
    email_verified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },

  // ========================================
  // CONFIGURACIÓN DEL MODELO
  // ========================================

  {
    tableName: "users",

    timestamps: true,

    createdAt: "created_at",
    updatedAt: "updated_at",

    // Excluimos los atributos sensibles
    // de las consultas habituales.
    defaultScope: {
      attributes: {
        exclude: ["password_hash", "google_id"],
      },
    },

    // Scope específico para la autenticación local.
    scopes: {
      withPassword: {
        attributes: {
          exclude: ["google_id"],
        },
      },
    },
  }
);

// ========================================
// SERIALIZACIÓN SEGURA
// ========================================

// Eliminamos atributos sensibles al convertir
// una instancia User en un objeto JSON.
User.prototype.toJSON = function () {
  const values = { ...this.get() };

  delete values.password_hash;
  delete values.google_id;

  return values;
};

// Exportamos el modelo.
export default User;