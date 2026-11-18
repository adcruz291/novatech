import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppModule } from './app.module';
import { Product } from './products/schemas/product.schema';
import { Sale } from './sales/schemas/sale.schema';

const products = [
  {
    nombre: 'Laptop NovaBook Pro 14',
    precio: 24999,
    stock: 8,
    categoria: 'Computación',
    descripcion:
      'Ultrabook de aluminio con pantalla OLED, 32 GB de RAM y 1 TB SSD.',
    imagen: '/products/laptop-novabook.jpg',
  },
  {
    nombre: 'Laptop Gamer Titan 16',
    precio: 38999,
    stock: 4,
    categoria: 'Computación',
    descripcion:
      'Equipo de alto rendimiento con GPU dedicada y refrigeración avanzada.',
    imagen: '/products/laptop-titan.jpg',
  },
  {
    nombre: 'Monitor UltraWide 34"',
    precio: 12799,
    stock: 6,
    categoria: 'Monitores',
    descripcion:
      'Panel curvo QHD+ ideal para productividad y edición de contenido.',
    imagen: '/products/monitor-ultrawide.jpg',
  },
  {
    nombre: 'Monitor Gaming 27" 165Hz',
    precio: 8999,
    stock: 10,
    categoria: 'Monitores',
    descripcion:
      'Resolución QHD, 165 Hz y 1 ms de respuesta para juego competitivo.',
    imagen: '/products/monitor-gaming.jpg',
  },
  {
    nombre: 'Teclado mecánico KX-75',
    precio: 1899,
    stock: 32,
    categoria: 'Periféricos',
    descripcion:
      'Formato compacto 75 %, switches hot-swap e iluminación RGB.',
    imagen: '/products/teclado.jpg',
  },
  {
    nombre: 'Mouse inalámbrico Glide',
    precio: 899,
    stock: 41,
    categoria: 'Periféricos',
    descripcion:
      'Sensor de 26 000 DPI, batería de 70 horas y conexión ultrabaja latencia.',
    imagen: '/products/mouse.jpg',
  },
  {
    nombre: 'Audífonos Pulse ANC',
    precio: 3499,
    stock: 24,
    categoria: 'Audio',
    descripcion:
      'Cancelación activa de ruido, 40 horas de batería y audio espacial.',
    imagen: '/products/audifonos.jpg',
  },
  {
    nombre: 'Bocina portátil Wave Mini',
    precio: 1299,
    stock: 19,
    categoria: 'Audio',
    descripcion:
      'Sonido 360°, resistencia al agua IPX7 y 12 horas de reproducción.',
    imagen: '/products/bocina.jpg',
  },
  {
    nombre: 'Smartwatch Orbit S2',
    precio: 4299,
    stock: 12,
    categoria: 'Wearables',
    descripcion:
      'GPS integrado, monitor de sueño y más de 100 modos deportivos.',
    imagen: '/products/smartwatch.jpg',
  },
  {
    nombre: 'Cámara HomeEye 2K',
    precio: 1599,
    stock: 15,
    categoria: 'Smart Home',
    descripcion:
      'Visión nocturna, detección de movimiento y audio bidireccional.',
    imagen: '/products/camara.jpg',
  },
  {
    nombre: 'Hub inteligente HomeLink',
    precio: 699,
    stock: 50,
    categoria: 'Smart Home',
    descripcion:
      'Centraliza dispositivos Wi-Fi, Zigbee y Bluetooth en una sola app.',
    imagen: '/products/hub.jpg',
  },
  {
    nombre: 'SSD externo Velocity 1TB',
    precio: 2199,
    stock: 18,
    categoria: 'Almacenamiento',
    descripcion:
      'Transferencias de hasta 1 050 MB/s, USB-C y carcasa resistente.',
    imagen: '/products/ssd.jpg',
  },
];

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  const productModel = app.get<Model<Product>>(getModelToken(Product.name));
  const saleModel = app.get<Model<Sale>>(getModelToken(Sale.name));

  await saleModel.deleteMany({});
  await productModel.deleteMany({});
  const created = await productModel.insertMany(products);

  console.log(
    `Seeder ms-catalog: ${created.length} productos insertados y ventas reiniciadas.`,
  );
  await app.close();
}

void bootstrap().catch((error: unknown) => {
  console.error('Error ejecutando el seeder de catálogo:', error);
  process.exit(1);
});
