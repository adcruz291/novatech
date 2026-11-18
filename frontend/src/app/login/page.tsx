import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircleIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@/components/icons";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Iniciar sesión — NovaTech",
  description: "Accede a tu cuenta NovaTech para comprar y seguir tus pedidos.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const requestedNext = typeof params.next === "string" ? params.next : "/";
  const nextPath =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/";

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
      <div className="max-w-lg">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
          <SparklesIcon className="size-4" />
          Tu cuenta NovaTech
        </span>

        <h1 className="mt-6 text-4xl font-black tracking-tight text-white sm:text-5xl">
          Bienvenido de vuelta
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-400">
          Inicia sesión para comprar más rápido, guardar tus equipos favoritos
          y consultar el estado de tus pedidos.
        </p>

        <ul className="mt-8 space-y-4 text-sm text-slate-300">
          <li className="flex items-center gap-3">
            <CheckCircleIcon className="size-5 text-emerald-400" />
            Compra protegida en cada pedido
          </li>
          <li className="flex items-center gap-3">
            <ShieldCheckIcon className="size-5 text-emerald-400" />
            Tus datos se mantienen seguros
          </li>
        </ul>

        <p className="mt-10 text-sm text-slate-500">
          ¿Solo quieres mirar?{" "}
          <Link
            href="/"
            className="font-medium text-indigo-300 transition-colors hover:text-indigo-200"
          >
            Volver al catálogo
          </Link>
        </p>
      </div>

      <LoginForm nextPath={nextPath} />
    </section>
  );
}
