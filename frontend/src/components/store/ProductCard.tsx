"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  PackageIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { createSale } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const gradients = [
  "from-indigo-500/30 via-slate-800/40 to-transparent",
  "from-cyan-400/25 via-slate-800/40 to-transparent",
  "from-violet-500/30 via-slate-800/40 to-transparent",
  "from-emerald-400/25 via-slate-800/40 to-transparent",
];

const priceFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

type PurchaseStatus = "idle" | "loading" | "success" | "error";

export function ProductCard({
  product,
  index,
}: {
  product: Product;
  index: number;
}) {
  const router = useRouter();
  const { session } = useSession();
  const [stock, setStock] = useState(product.stock);
  const [status, setStatus] = useState<PurchaseStatus>("idle");
  const [message, setMessage] = useState("");

  const inStock = stock > 0;

  async function handleBuy() {
    if (!session) {
      router.push("/login?next=%2F%23catalogo");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const sale = await createSale(product.id, 1, session.access_token);
      setStock((current) => Math.max(0, current - 1));
      setStatus("success");
      setMessage(
        `Compra confirmada · ${sale.status_timbrado} · ${priceFormatter.format(sale.total)}`,
      );
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "No se pudo completar la compra",
      );
    }
  }

  return (
    <Card className="group flex flex-col overflow-hidden transition-colors hover:border-indigo-400/40">
      <div
        className={cn(
          "relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-linear-to-br",
          gradients[index % gradients.length],
        )}
      >
        {product.imagen ? (
          <Image
            src={product.imagen}
            alt={product.nombre}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <PackageIcon className="size-16 text-slate-200/70" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-200 backdrop-blur">
          {product.categoria ?? "General"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold leading-snug text-white">
            {product.nombre}
          </h3>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide",
              inStock
                ? "bg-emerald-500/10 text-emerald-300"
                : "bg-rose-500/10 text-rose-300",
            )}
          >
            {inStock ? "Disponible" : "Agotado"}
          </span>
        </div>

        {product.descripcion ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {product.descripcion}
          </p>
        ) : null}

        <p className="mt-2 text-xs text-slate-500">
          {inStock ? `${stock} unidades en stock` : "Sin existencias"}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <p className="text-lg font-bold text-white">
            {priceFormatter.format(product.precio)}
          </p>

          {inStock ? (
            <Button
              size="sm"
              onClick={handleBuy}
              disabled={status === "loading"}
            >
              {status === "loading" ? "Comprando..." : "Comprar"}
            </Button>
          ) : (
            <span className="text-xs text-slate-600">No disponible</span>
          )}
        </div>

        {status === "success" ? (
          <p
            role="status"
            className="mt-3 flex items-start gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-emerald-200"
          >
            <CheckCircleIcon className="mt-0.5 size-3.5 shrink-0" />
            {message}
          </p>
        ) : null}

        {status === "error" ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-1.5 rounded-lg border border-rose-400/20 bg-rose-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-rose-200"
          >
            <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
            {message}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
