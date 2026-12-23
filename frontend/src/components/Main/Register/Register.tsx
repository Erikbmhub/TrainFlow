import { useState, useRef } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import {
  UserRoundPlus,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
} from "lucide-react";

import LoadingIndicator from "../../LoadingIndicator";
import { useAuth } from "../../../hooks/useAuth";
import { validateRegisterForm } from "../../../utils/authValidation";

import type {
  RegisterFormData,
  RegisterErrors,
} from "../../../utils/authValidation";

import type {
  AuthErrorResponse,
  RegisterData,
} from "../../../types/auth.types";

import "./Register.css";

// Página de registro de TrainFlow.
const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  // ========================================
  // 1. ESTADOS DEL FORMULARIO
  // ========================================

  const [formData, setFormData] = useState<RegisterFormData>({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<RegisterErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Evitamos envíos simultáneos del formulario.
  const submitting = useRef(false);

  // ========================================
  // 2. ACTUALIZACIÓN DE LOS CAMPOS
  // ========================================

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = event.target;
    const field = name as keyof RegisterFormData;

    setFormData((previousData) => ({
      ...previousData,
      [field]: value,
    }));

    // Limpiamos el error del campo modificado.
    setErrors((previousErrors) => ({
      ...previousErrors,
      [field]: undefined,
      ...(field === "password" ? { confirmPassword: undefined } : {}),
    }));

    setError(null);
  };

  // ========================================
  // 3. ENVÍO DEL FORMULARIO
  // ========================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    if (submitting.current) return;

    setError(null);

    // Validamos los campos antes de consultar la API.
    const validationErrors = validateRegisterForm(formData);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      // Enviamos únicamente los campos necesarios para el registro.
      const data: RegisterData = {
        username: formData.username,
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      };

      await register(data);

      // Limpiamos los datos del formulario tras el registro.
      setFormData({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
      });

      // El backend crea una sesión al registrar al usuario.
      navigate("/", { replace: true });
    } catch (error: unknown) {
      // Gestionamos los errores HTTP devueltos por la API.
      if (isAxiosError<AuthErrorResponse>(error)) {
        const response = error.response?.data;

        setError(response?.message || "No se ha podido completar el registro.");

        const serverErrors: RegisterErrors = {};

        // Asociamos los errores del servidor a los campos conocidos.
        if (Array.isArray(response?.errors)) {
          for (const fieldError of response.errors) {
            if (
              fieldError.path === "username" ||
              fieldError.path === "email" ||
              fieldError.path === "password"
            ) {
              serverErrors[fieldError.path] = fieldError.msg;
            }
          }
        }

        setErrors(serverErrors);
      } else {
        setError("Se ha producido un error inesperado.");
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  // ========================================
  // 4. RENDERIZADO DEL FORMULARIO
  // ========================================

  return (
    <section className="register">
      <article className="register__card">
        {/* Presentación del formulario. */}
        <div className="register__intro">
          <UserRoundPlus className="register__title-icon" aria-hidden="true" />

          <h2 className="register__title">Crea tu cuenta</h2>

          <p className="register__description">
            Comienza tu evolución con TrainFlow.
          </p>
        </div>

        {/* Mensaje general de error. */}
        {error && (
          <div className="register__error" role="alert">
            {error}
          </div>
        )}

        <form
          className="register__form"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={loading}
        >
          <fieldset className="register__fields" disabled={loading}>
            {/* Nombre de usuario. */}
            <div className="register__group">
              <label htmlFor="register-username">Nombre de usuario</label>

              <div className="register__input-wrapper">
                <UserRound
                  className="register__input-icon"
                  aria-hidden="true"
                />

                <input
                  id="register-username"
                  name="username"
                  type="text"
                  placeholder="Introduce tu usuario"
                  autoComplete="username"
                  maxLength={12}
                  value={formData.username}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby="register-username-help"
                />
              </div>

              <span
                id="register-username-help"
                className={
                  errors.username ? "register__field-error" : "register__help"
                }
              >
                {errors.username ||
                  "Entre 3 y 12 caracteres, con al menos tres letras."}
              </span>
            </div>

            {/* Correo electrónico. */}
            <div className="register__group">
              <label htmlFor="register-email">Correo electrónico</label>

              <div className="register__input-wrapper">
                <Mail className="register__input-icon" aria-hidden="true" />

                <input
                  id="register-email"
                  name="email"
                  type="email"
                  placeholder="usuario@ejemplo.com"
                  autoComplete="email"
                  maxLength={255}
                  value={formData.email}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "register-email-error" : undefined
                  }
                />
              </div>

              {errors.email && (
                <span
                  id="register-email-error"
                  className="register__field-error"
                >
                  {errors.email}
                </span>
              )}
            </div>

            {/* Contraseña. */}
            <div className="register__group">
              <label htmlFor="register-password">Contraseña</label>

              <div className="register__input-wrapper">
                <LockKeyhole
                  className="register__input-icon"
                  aria-hidden="true"
                />

                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Introduce tu contraseña"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="register-password-help"
                />

                <button
                  type="button"
                  className="register__password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </button>
              </div>

              <span
                id="register-password-help"
                className={
                  errors.password ? "register__field-error" : "register__help"
                }
              >
                {errors.password || "Entre 8 y 20 caracteres, sin espacios."}
              </span>
            </div>

            {/* Confirmación de contraseña. */}
            <div className="register__group">
              <label htmlFor="register-confirm-password">
                Confirmar contraseña
              </label>

              <div className="register__input-wrapper">
                <LockKeyhole
                  className="register__input-icon"
                  aria-hidden="true"
                />

                <input
                  id="register-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repite tu contraseña"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword
                      ? "register-confirm-error"
                      : undefined
                  }
                />

                <button
                  type="button"
                  className="register__password-toggle"
                  onClick={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Ocultar confirmación de contraseña"
                      : "Mostrar confirmación de contraseña"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </button>
              </div>

              {errors.confirmPassword && (
                <span
                  id="register-confirm-error"
                  className="register__field-error"
                >
                  {errors.confirmPassword}
                </span>
              )}
            </div>
          </fieldset>

          {/* Bloqueamos el envío mientras se realiza el registro. */}
          <button
            type="submit"
            className="register__submit"
            disabled={loading}
            aria-label={loading ? "Creando tu cuenta..." : undefined}
          >
            {loading ? (
              <LoadingIndicator
                message="Creando tu cuenta..."
                size="sm"
                inline
              />
            ) : (
              "Crear mi cuenta"
            )}
          </button>
        </form>

        {/* Acceso al formulario de inicio de sesión. */}
        <p className="register__login">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </article>
    </section>
  );
};

export default Register;
