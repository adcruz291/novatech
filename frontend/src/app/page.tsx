import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckCircleIcon,
  HeadphonesIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TruckIcon,
} from "@/components/icons";
import { ProductCard } from "@/components/store/ProductCard";
import { buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getProducts } from "@/lib/api";

export const dynamic = "force-dynamic";

const features = [
  {
    icon: TruckIcon,
    title: "Envío express",
    description: "Entregas en 24-48 h en zonas urbanas principales.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Compra protegida",
    description: "Pagos cifrados y garantía directa de 12 meses.",
  },
  {
    icon: HeadphonesIcon,
    title: "Soporte real",
    description: "Asesoría técnica todos los días de 9:00 a 20:00.",
  },
];

export default async function Home() {
  const { products, usingFallback } = await getProducts();

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 right-0 size-[32rem] rounded-full bg-indigo-500/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 left-0 size-[28rem] rounded-full bg-cyan-400/10 blur-3xl"
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <SparklesIcon className="size-4" />
              Nueva colección 2026
            </span>

            <h1 className="mt-6 text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Tecnología que
              <span className="bg-linear-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">
                {" "}
                impulsa tu día
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Computación, audio y accesorios seleccionados para trabajar,
              crear y disfrutar. Calidad real, precios claros y soporte que
              responde.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="#catalogo"
                className={buttonStyles({ size: "lg" })}
              >
                Explorar catálogo
                <ArrowRightIcon className="size-5" />
              </Link>
              <Link
                href="/login"
                className={buttonStyles({ variant: "secondary", size: "lg" })}
              >
                Iniciar sesión
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Envío
                </dt>
                <dd className="mt-1 text-sm font-semibold text-white">
                  24-48 h
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Garantía
                </dt>
                <dd className="mt-1 text-sm font-semibold text-white">
                  12 meses
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  Soporte
                </dt>
                <dd className="mt-1 text-sm font-semibold text-white">
                  7 días
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <Card className="relative overflow-hidden border-white/15 bg-linear-to-br from-slate-800/90 via-slate-900 to-slate-950 p-6 shadow-2xl shadow-indigo-950/40 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
                  Destacado
                </span>
                <BoltIcon className="size-5 text-cyan-300" />
              </div>

              <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-slate-800">
                <Image
                  src="/products/laptop-novabook.jpg"
                  alt="Laptop NovaBook Pro 14"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-slate-950/70 via-transparent to-transparent" />
              </div>

              <div className="mt-6 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    NovaBook Pro 14
                  </h2>
                  <p className="text-sm text-slate-400">
                    Rendimiento portátil sin ruido
                  </p>
                </div>
                <p className="whitespace-nowrap text-xl font-bold text-white">
                  $24,999
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-300">
                {["32 GB RAM", "1 TB SSD", "Pantalla OLED"].map((spec) => (
                  <span
                    key={spec}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </Card>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 shadow-lg backdrop-blur sm:flex">
              <CheckCircleIcon className="size-5" />
              Stock disponible
            </div>
          </div>
        </div>
      </section>

      <section id="beneficios" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="p-6">
              <span className="flex size-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <feature.icon className="size-6" />
              </span>
              <h2 className="mt-4 text-base font-semibold text-white">
                {feature.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section
        id="catalogo"
        className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pb-20 sm:px-6"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
              Catálogo
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Equipos listos para ti
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            {products.length} {products.length === 1 ? "producto" : "productos"}
          </p>
        </div>

        {usingFallback ? (
          <p
            role="status"
            className="mt-6 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
          >
            No se pudo conectar con ms-catalog. Mostrando el catálogo de
            demostración.
          </p>
        ) : null}

        {products.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <Card className="mt-8 p-10 text-center text-slate-400">
            Todavía no hay productos publicados.
          </Card>
        )}
      </section>
    </>
  );
}
