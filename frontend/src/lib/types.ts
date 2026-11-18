export interface Product {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  descripcion?: string;
  categoria?: string;
  imagen?: string;
}

export interface LoginResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    role: "ADMIN" | "CLIENT";
  };
}

export interface SaleResponse {
  id: string;
  id_producto: string;
  cantidad: number;
  total: number;
  status_timbrado: string;
}
