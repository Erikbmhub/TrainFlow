import * as authService from "../services/auth.service.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 15 * 60 * 1000,
  path: "/",
});

const setAuthCookie = (res, accessToken) => {
  res.cookie(authService.AUTH_COOKIE_NAME, accessToken, cookieOptions());
};

const register = async (req, res) => {
  try {
    const result = await authService.register(req.body);
    setAuthCookie(res, result.accessToken);

    return res.status(201).json({
      message: "Usuario registrado correctamente.",
      user: result.user,
    });
  } catch (error) {
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({
        message: "Los datos enviados no son válidos.",
      });
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        message: "El correo electrónico o nombre de usuario ya está registrado.",
      });
    }

    console.error(error);
    return res.status(500).json({ message: "No se pudo registrar el usuario." });
  }
};

const login = async (req, res) => {
  try {
    const result = await authService.login(req.body);
    setAuthCookie(res, result.accessToken);

    return res.status(200).json({
      message: "Acceso correcto.",
      user: result.user,
    });
  } catch (error) {
    if (error.code === "INVALID_CREDENTIALS") {
      return res.status(401).json({ message: "Credenciales no válidas." });
    }

    console.error(error);
    return res.status(500).json({ message: "No se pudo iniciar sesión." });
  }
};

export { login, register };
