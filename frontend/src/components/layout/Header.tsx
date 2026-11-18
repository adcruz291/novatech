"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { StorefrontIcon, UserIcon } from "@/components/icons";
import { buttonStyles } from "@/components/ui/Button";
import { useSession } from "@/lib/session";

const links = [
  { href: "/#catalogo", label: "Catálogo" },
  { href: "/#beneficios", label: "Beneficios" },
  { href: "/#contacto", label: "Contacto" },
];

export function Header() {
  const { session, ready, logout } = useSession();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-white"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-cyan-400 text-slate-950">
            <StorefrontIcon className="size-5" />
          </span>
          NovaTech
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {ready && session ? (
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {session.user.role === "ADMIN" ? "Administrador" : "Cliente"}
              </p>
              <p className="max-w-[150px] truncate text-sm font-medium text-white">
                {session.user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Salir
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            <UserIcon className="size-4" />
            Iniciar sesión
          </Link>
        )}
      </div>
    </header>
  );
}
