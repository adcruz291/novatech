"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { login } from "@/lib/api";
import { saveSession } from "@/lib/session";
import type { LoginResponse } from "@/lib/types";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<LoginResponse | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await login(email, password);
      saveSession(response);
      setSession(response);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "No se pudo iniciar sesión",
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (session) {
    return (
      <Card className="mx-auto w-full max-w-md p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <CheckCircleIcon className="size-8" />
        </span>
        <h2 className="mt-5 text-2xl font-bold text-white">
          Sesión iniciada
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Bienvenido,{" "}
          <span className="font-medium text-slate-200">
            {session.user.email}
          </span>
          . Tu rol es{" "}
          <span className="font-medium text-indigo-300">
            {session.user.role}
          </span>
          .
        </p>
        <Button
          size="lg"
          className="mt-6 w-full"
          onClick={() => {
            router.push(nextPath);
            router.refresh();
          }}
        >
          Continuar
          <ArrowRightIcon className="size-5" />
        </Button>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      <h2 className="text-2xl font-bold text-white">Inicia sesión</h2>
      <p className="mt-1 text-sm text-slate-400">
        Usa tu correo y contraseña para continuar.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <Input
          label="Correo electrónico"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <Input
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Mínimo 6 caracteres"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
          {isLoading ? "Verificando..." : "Entrar"}
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs leading-relaxed text-slate-400">
        <p>
          Cliente:{" "}
          <span className="font-medium text-slate-200">demo@example.com</span> /{" "}
          <span className="font-medium text-slate-200">secreto123</span>
        </p>
        <p className="mt-1">
          Admin:{" "}
          <span className="font-medium text-slate-200">
            admin@novatech.com
          </span>{" "}
          / <span className="font-medium text-slate-200">Admin123!</span>
        </p>
      </div>
    </Card>
  );
}
