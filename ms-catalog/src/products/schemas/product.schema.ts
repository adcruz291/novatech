import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, min: 0 })
  precio: number;

  @Prop({
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'stock debe ser un número entero',
    },
  })
  stock: number;

  @Prop({ default: '', trim: true })
  descripcion: string;

  @Prop({ default: 'General', trim: true })
  categoria: string;

  @Prop({ default: '', trim: true })
  imagen: string;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
