import Link from "next/link";
import { StorefrontIcon } from "@/components/icons";

export function Footer() {
  return (
    <footer id="contacto" className="border-t border-white/10 bg-slate-950/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 text-slate-300">
          <StorefrontIcon className="size-5 text-indigo-400" />
          <span className="font-semibold text-white">NovaTech</span>
          <span className="text-sm text-slate-500">
            © {new Date().getFullYear()}
          </span>
        </div>

        <div className="flex flex-wrap gap-6 text-sm text-slate-400">
          <Link href="/#catalogo" className="transition-colors hover:text-white">
            Catálogo
          </Link>
          <Link href="/login" className="transition-colors hover:text-white">
            Mi cuenta
          </Link>
          <a
            href="mailto:hola@novatech.example"
            className="transition-colors hover:text-white"
          >
            hola@novatech.example
          </a>
        </div>
      </div>
    </footer>
  );
}
