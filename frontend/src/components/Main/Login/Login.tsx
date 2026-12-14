import { useState, useRef } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { LogIn, UserRound, LockKeyhole, Eye, EyeOff } from "lucide-react";

import LoadingIndicator from "../../LoadingIndicator";
import { useAuth } from "../../../hooks/useAuth";
import { validateLoginForm } from "../../../utils/authValidation";

import type { LoginData, AuthErrorResponse } from "../../../types/auth.types";

import type { LoginErrors } from "../../../utils/authValidation";

import "./Login.css";

// Página de inicio de sesión de TrainFlow.
const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // ========================================
  // 1. ESTADOS DEL FORMULARIO
  // ========================================

  const [formData, setFormData] = useState<LoginData>({
    identifier: "",
    password: "",
  });

  const [errors, setErrors] = useState<LoginErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Evitamos envíos simultáneos del formulario.
  const submitting = useRef(false);

  // ========================================
  // 2. ACTUALIZACIÓN DE LOS CAMPOS
  // ========================================

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = event.target;
    const field = name as keyof LoginData;

    setFormData((previousData) => ({
      ...previousData,
      [field]: value,
    }));

    // Limpiamos el error del campo modificado.
    setErrors((previousErrors) => ({
      ...previousErrors,
      [field]: undefined,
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
    const validationErrors = validateLoginForm(formData);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      // Normalizamos el identificador sin modificar la contraseña.
      const data: LoginData = {
        identifier: formData.identifier.trim().toLowerCase(),
        password: formData.password,
      };

      await login(data);

      // Limpiamos las credenciales del formulario.
      setFormData({
        identifier: "",
        password: "",
      });

      // Redirigimos al inicio tras una autenticación correcta.
      navigate("/", { replace: true });
    } catch (error: unknown) {
      // Gestionamos los errores HTTP devueltos por la API.
      if (isAxiosError<AuthErrorResponse>(error)) {
        const response = error.response?.data;

        setError(response?.message || "No se ha podido iniciar sesión.");

        const serverErrors: LoginErrors = {};

        // Asociamos los errores a los campos conocidos.
        if (Array.isArray(response?.errors)) {
          for (const fieldError of response.errors) {
            if (
              fieldError.path === "identifier" ||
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
    <section className="login">
      <article className="login__card">
        {/* Presentación del formulario. */}
        <div className="login__intro">
          <LogIn className="login__title-icon" aria-hidden="true" />

          <h2 className="login__title">Inicia sesión</h2>

          <p className="login__description">
            Continúa tu evolución con TrainFlow.
          </p>
        </div>

        {/* Mensaje general de error. */}
        {error && (
          <div className="login__error" role="alert">
            {error}
          </div>
        )}

        <form
          className="login__form"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={loading}
        >
          <fieldset className="login__fields" disabled={loading}>
            {/* Nombre de usuario o correo electrónico. */}
            <div className="login__group">
              <label htmlFor="login-identifier">
                Usuario o correo electrónico
              </label>

              <div className="login__input-wrapper">
                <UserRound className="login__input-icon" aria-hidden="true" />

                <input
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  placeholder="Introduce tu usuario o correo"
                  autoComplete="username"
                  maxLength={255}
                  value={formData.identifier}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.identifier)}
                  aria-describedby={
                    errors.identifier ? "login-identifier-error" : undefined
                  }
                />
              </div>

              {errors.identifier && (
                <span
                  id="login-identifier-error"
                  className="login__field-error"
                >
                  {errors.identifier}
                </span>
              )}
            </div>

            {/* Contraseña del usuario. */}
            <div className="login__group">
              <label htmlFor="login-password">Contraseña</label>

              <div className="login__input-wrapper">
                <LockKeyhole className="login__input-icon" aria-hidden="true" />

                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Introduce tu contraseña"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "login-password-error" : undefined
                  }
                />

                <button
                  type="button"
                  className="login__password-toggle"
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

              {errors.password && (
                <span id="login-password-error" className="login__field-error">
                  {errors.password}
                </span>
              )}
            </div>
          </fieldset>

          {/* Bloqueamos el envío mientras se realiza el login. */}
          <button
            type="submit"
            className="login__submit"
            disabled={loading}
            aria-label={loading ? "Iniciando sesión..." : undefined}
          >
            {loading ? (
              <LoadingIndicator
                message="Iniciando sesión..."
                size="sm"
                inline
              />
            ) : (
              "Iniciar sesión"
            )}
          </button>
        </form>

        {/* Acceso al formulario de registro. */}
        <p className="login__register">
          ¿Todavía no tienes cuenta? <Link to="/register">Crear cuenta</Link>
        </p>
      </article>
    </section>
  );
};

export default Login;
