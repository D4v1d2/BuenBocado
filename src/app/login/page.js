"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function explainAuthError(error, mode) {
  const code = String(error?.code || "").toLowerCase();
  const detail = String(error?.message || "").toLowerCase();
  const status = Number(error?.status || 0);

  if (error?.name === "TypeError" || /fetch|network|timeout|failed to connect/.test(detail)) {
    return "No pudimos conectar con Supabase. Revisa tu conexión e inténtalo de nuevo.";
  }
  if (/redirect.*(not allowed|invalid)|redirect_to_not_allowed/.test(`${code} ${detail}`)) {
    return "Supabase rechazó el enlace de confirmación. Agrega la URL de este sitio y /auth/callback a Authentication → URL Configuration.";
  }
  if (/user_already_exists|already registered|already been registered/.test(`${code} ${detail}`)) {
    return "Ya existe una cuenta con ese correo. Intenta iniciar sesión.";
  }
  if (/weak_password|password.*(weak|short)|length must be at least/.test(`${code} ${detail}`)) {
    return "La contraseña no cumple los requisitos de Supabase. Usa una contraseña más larga y segura.";
  }
  if (/invalid.*email|email.*invalid/.test(`${code} ${detail}`)) {
    return "Escribe una dirección de correo válida.";
  }
  if (/rate.?limit|too many requests|email.*limit/.test(`${code} ${detail}`) || status === 429) {
    return "Se hicieron demasiados intentos. Espera unos minutos antes de volver a intentarlo.";
  }
  if (/signup_disabled|signups not allowed|email_provider_disabled/.test(`${code} ${detail}`)) {
    return "El registro por correo está deshabilitado en Supabase. Activa Email en Authentication → Providers.";
  }
  if (/error sending confirmation|error_sending_email|smtp|email delivery/.test(`${code} ${detail}`)) {
    return "Supabase no pudo enviar el correo de confirmación. Revisa la configuración de correo/SMTP del proyecto.";
  }
  if (mode === "reset" && /same password|different from the old|password.*reuse/.test(detail)) {
    return "Elige una contraseña distinta a la anterior.";
  }
  if (mode === "login" && /email_not_confirmed/.test(`${code} ${detail}`)) {
    return "Confirma tu correo desde el mensaje que envió Supabase y después inicia sesión.";
  }
  if (mode === "login") return "No pudimos iniciar sesión. Revisa tu correo, contraseña y que la cuenta esté confirmada.";
  if (mode === "reset") return "No pudimos guardar la contraseña nueva. Solicita otro enlace e inténtalo de nuevo.";
  if (mode === "forgot") return "No pudimos enviar el enlace. Revisa el correo y la configuración SMTP de Supabase.";
  return "No pudimos crear la cuenta. Revisa los datos y la configuración de registro en Supabase.";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState(searchParams.get("recovery") === "1" ? "reset" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  function changeMode(nextMode) {
    setMode(nextMode);
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setAcceptPrivacy(false);
    setWebsiteTrap("");
  }

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (websiteTrap) return;
    if (mode === "signup" && !acceptPrivacy) {
      setMessage("Lee y acepta el aviso de privacidad para crear tu cuenta.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setMessage("Las contraseñas no coinciden.");
      return;
    }
    if ((mode === "signup" || mode === "reset") && password.length < 8) {
      setMessage("Usa una contraseña de al menos 8 caracteres.");
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setMessage("Falta configurar Supabase para habilitar las cuentas.");
      return;
    }

    setBusy(true);
    let result;
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === "login") {
        result = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      } else if (mode === "signup") {
        result = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
            data: { privacy_notice_accepted_at: new Date().toISOString() },
          },
        });
      } else if (mode === "forgot") {
        result = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/auth/callback?next=/login%3Frecovery%3D1`,
        });
      } else {
        result = await supabase.auth.updateUser({ password });
      }
    } catch (error) {
      console.warn("Falló una operación de autenticación", {
        mode,
        code: error?.code || "",
        status: error?.status || "",
        name: error?.name || "",
      });
      setMessage(explainAuthError(error, mode));
      setBusy(false);
      return;
    }
    setBusy(false);

    if (result.error) {
      console.warn("Supabase rechazó una operación de autenticación", {
        mode,
        code: result.error.code || "",
        status: result.error.status || "",
      });
      setMessage(explainAuthError(result.error, mode));
      return;
    }
    if (mode === "forgot") {
      setMessage("Si existe una cuenta con ese correo, recibirás un enlace para cambiar la contraseña.");
      return;
    }
    if (mode === "reset") {
      router.replace("/");
      router.refresh();
      return;
    }
    if (mode === "signup" && !result.data.session) {
      setMessage("Cuenta creada. Revisa tu correo para confirmar el registro.");
      return;
    }
    const next = searchParams.get("next");
    router.replace(
      next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
        ? next
        : "/",
    );
    router.refresh();
  }

  return (
    <section className="auth-page container">
      <div className="auth-layout">
        <aside className="auth-story">
          <span className="auth-story-kicker"><span aria-hidden="true">✳</span> SABORES DE VILLAHERMOSA</span>
          <h2>Los buenos lugares se descubren <em>juntos.</em></h2>
          <p>Guarda tus favoritos, comparte tus hallazgos y encuentra tu siguiente antojo con ayuda de la comunidad.</p>
          <div className="auth-story-note">
            <span className="auth-story-note-mark" aria-hidden="true">“</span>
            <span>Una mesa siempre sabe mejor cuando se comparte.<small>La comunidad BuenBocado</small></span>
          </div>
          <span className="auth-story-decoration" aria-hidden="true">✳</span>
        </aside>
        <div className="auth-card">
        <span className="auth-mark" aria-hidden="true">✳</span>
        <span className="eyebrow">Tu comunidad gastronómica</span>
        <h1>{mode === "login" ? "Qué bueno verte." : mode === "signup" ? "Únete a la mesa." : mode === "forgot" ? "Recupera tu acceso." : "Crea una contraseña nueva."}</h1>
        <p>{mode === "login"
          ? "Inicia sesión para guardar tus lugares y compartir recomendaciones."
          : mode === "signup"
            ? "Crea una cuenta para guardar tus favoritos y recomendar lugares."
            : mode === "forgot"
              ? "Te enviaremos un enlace seguro al correo de tu cuenta."
              : "Elige una contraseña nueva para volver a tu cuenta."}</p>
        {searchParams.get("error") === "auth" && (
          <p className="auth-message" role="alert">
            El enlace de confirmación venció o ya fue usado. Inténtalo de nuevo.
          </p>
        )}
        {!configured && (
          <p className="auth-message" role="status">
            El acceso estará disponible cuando se configuren las variables de Supabase.
          </p>
        )}
        <form className="auth-form" onSubmit={submit} aria-busy={busy}>
          <div className="honeypot" aria-hidden="true">
            <label htmlFor="auth-website">Sitio web</label>
            <input id="auth-website" name="website" tabIndex={-1} autoComplete="off" value={websiteTrap} onChange={(event) => setWebsiteTrap(event.target.value)} />
          </div>
          {mode !== "reset" && <>
            <label htmlFor="email">Correo electrónico</label>
            <input
              autoComplete="email"
              autoCapitalize="none"
              id="email"
              name="email"
              disabled={busy}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
              placeholder="tu@correo.com"
            />
          </>}
          {mode !== "forgot" && <>
            <label htmlFor="password">{mode === "reset" ? "Nueva contraseña" : "Contraseña"}</label>
            <div className="auth-password-wrap">
              <input
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                id="password"
                minLength={mode === "login" ? undefined : 8}
                name="password"
                disabled={busy}
                onChange={(event) => setPassword(event.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
                placeholder={mode === "login" ? "Tu contraseña" : "Al menos 8 caracteres"}
              />
              <button className="password-toggle" type="button" disabled={busy} onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>
            {(mode === "signup" || mode === "reset") && <>
              <label htmlFor="confirm-password">Confirma tu contraseña</label>
              <input
                autoComplete="new-password"
                id="confirm-password"
                minLength={8}
                name="confirm-password"
                disabled={busy}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                placeholder="Escríbela de nuevo"
              />
              <small className="auth-hint">Usa al menos 8 caracteres y evita compartirla.</small>
            </>}
          </>}
          {mode === "signup" && <div className="auth-privacy-check">
            <input type="checkbox" aria-label="Acepto el aviso de privacidad" checked={acceptPrivacy} onChange={(event) => setAcceptPrivacy(event.target.checked)} />
            <span>He leído y acepto el <a href="/privacidad" target="_blank" rel="noreferrer">aviso de privacidad</a>.</span>
          </div>}
          {message && <p className="auth-message" role="status" aria-live="polite">{message}</p>}
          <button className="button button-primary" type="submit" disabled={busy || !configured}>
            {busy ? "Un momento…" : mode === "login" ? "Iniciar sesión" : mode === "signup" ? "Crear cuenta" : mode === "forgot" ? "Enviar enlace" : "Guardar contraseña"}
          </button>
        </form>
        {mode === "login" && <button className="auth-forgot" onClick={() => changeMode("forgot")} type="button">¿Olvidaste tu contraseña?</button>}
        {(mode === "login" || mode === "signup") && <button
          className="auth-switch"
          onClick={() => changeMode(mode === "signup" ? "login" : "signup")}
          type="button"
        >
          {mode === "signup" ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate"}
        </button>}
        {(mode === "forgot" || mode === "reset") && <button className="auth-switch" onClick={() => changeMode("login")} type="button">Volver a iniciar sesión</button>}
        <div className="auth-secure-note"><span aria-hidden="true">✓</span> Tu cuenta y tus datos se protegen con Supabase.</div>
        </div>
      </div>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<section className="auth-page container" aria-busy="true" />}>
      <LoginForm />
    </Suspense>
  );
}
