import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Product } from '../../products/schemas/product.schema';

export type SaleDocument = HydratedDocument<Sale>;

export const TIMBRADO_EXITOSO = 'timbrado exitoso';

@Schema({ timestamps: true })
export class Sale {
  @Prop({ type: Types.ObjectId, ref: Product.name, required: true })
  id_producto: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  cantidad: number;

  @Prop({ required: true, min: 0 })
  total: number;

  @Prop({
    required: true,
    enum: [TIMBRADO_EXITOSO],
    default: TIMBRADO_EXITOSO,
  })
  status_timbrado: string;
}

export const SaleSchema = SchemaFactory.createForClass(Sale);
