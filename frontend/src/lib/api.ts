import { MOCK_PRODUCTS } from "./mock-products";
import type { LoginResponse, Product, SaleResponse } from "./types";

const SERVER_CATALOG_API_URL =
  process.env.CATALOG_API_URL ??
  process.env.NEXT_PUBLIC_CATALOG_API_URL ??
  "http://localhost:3002";

const PUBLIC_CATALOG_API_URL =
  process.env.NEXT_PUBLIC_CATALOG_API_URL ?? "http://localhost:3002";

const PUBLIC_AUTH_API_URL =
  process.env.NEXT_PUBLIC_AUTH_API_URL ?? "http://localhost:3001";

export interface CatalogResult {
  products: Product[];
  usingFallback: boolean;
}

async function readError(response: Response): Promise<string> {
  const data = (await response.json().catch(() => null)) as {
    message?: string | string[];
  } | null;

  if (Array.isArray(data?.message)) {
    return data.message.join(". ");
  }
  return data?.message ?? `La API respondió ${response.status}`;
}

export async function getProducts(): Promise<CatalogResult> {
  try {
    const response = await fetch(`${SERVER_CATALOG_API_URL}/products`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`ms-catalog respondió ${response.status}`);
    }

    const products = (await response.json()) as Product[];
    return { products, usingFallback: false };
  } catch (error) {
    console.error("No se pudo consultar ms-catalog:", error);
    return { products: MOCK_PRODUCTS, usingFallback: true };
  }
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await fetch(`${PUBLIC_AUTH_API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as LoginResponse;
}

export async function createSale(
  idProducto: string,
  cantidad: number,
  token: string,
): Promise<SaleResponse> {
  const response = await fetch(`${PUBLIC_CATALOG_API_URL}/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ id_producto: idProducto, cantidad }),
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as SaleResponse;
}
