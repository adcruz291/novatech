import type { Product } from "./types";

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "mock-1",
    nombre: "Laptop NovaBook Pro 14",
    precio: 24999,
    stock: 8,
    categoria: "Computación",
    descripcion:
      "Ultrabook de aluminio con pantalla OLED, 32 GB de RAM y 1 TB SSD.",
    imagen: "/products/laptop-novabook.jpg",
  },
  {
    id: "mock-2",
    nombre: "Audífonos Pulse ANC",
    precio: 3499,
    stock: 24,
    categoria: "Audio",
    descripcion:
      "Cancelación activa de ruido, 40 horas de batería y audio espacial.",
    imagen: "/products/audifonos.jpg",
  },
  {
    id: "mock-3",
    nombre: 'Monitor UltraWide 34"',
    precio: 12799,
    stock: 6,
    categoria: "Monitores",
    descripcion:
      "Panel curvo QHD+ ideal para productividad y edición de contenido.",
    imagen: "/products/monitor-ultrawide.jpg",
  },
  {
    id: "mock-4",
    nombre: "Teclado mecánico KX-75",
    precio: 1899,
    stock: 32,
    categoria: "Periféricos",
    descripcion:
      "Formato compacto 75 %, switches hot-swap e iluminación RGB.",
    imagen: "/products/teclado.jpg",
  },
  {
    id: "mock-5",
    nombre: "Mouse inalámbrico Glide",
    precio: 899,
    stock: 41,
    categoria: "Periféricos",
    descripcion:
      "Sensor de 26 000 DPI, batería de 70 horas y conexión ultrabaja latencia.",
    imagen: "/products/mouse.jpg",
  },
  {
    id: "mock-6",
    nombre: "Smartwatch Orbit S2",
    precio: 4299,
    stock: 12,
    categoria: "Wearables",
    descripcion:
      "GPS integrado, monitor de sueño y más de 100 modos deportivos.",
    imagen: "/products/smartwatch.jpg",
  },
  {
    id: "mock-7",
    nombre: "Bocina portátil Wave Mini",
    precio: 1299,
    stock: 19,
    categoria: "Audio",
    descripcion:
      "Sonido 360°, resistencia al agua IPX7 y 12 horas de reproducción.",
    imagen: "/products/bocina.jpg",
  },
  {
    id: "mock-8",
    nombre: "Cámara HomeEye 2K",
    precio: 1599,
    stock: 0,
    categoria: "Smart Home",
    descripcion:
      "Visión nocturna, detección de movimiento y audio bidireccional.",
    imagen: "/products/camara.jpg",
  },
];
