import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ProductsService } from '../products/products.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleResponse } from './sale.types';
import { Sale, SaleDocument, TIMBRADO_EXITOSO } from './schemas/sale.schema';

@Injectable()
export class SalesService {
  constructor(
    @InjectModel(Sale.name)
    private readonly saleModel: Model<Sale>,
    private readonly productsService: ProductsService,
  ) {}

  async create(dto: CreateSaleDto): Promise<SaleResponse> {
    const product = await this.productsService.decreaseStock(
      dto.id_producto,
      dto.cantidad,
    );

    const sale = await this.saleModel.create({
      id_producto: product._id,
      cantidad: dto.cantidad,
      total: product.precio * dto.cantidad,
      status_timbrado: TIMBRADO_EXITOSO,
    });

    return this.toResponse(sale);
  }

  private toResponse(sale: SaleDocument): SaleResponse {
    return {
      id: sale._id.toString(),
      id_producto: sale.id_producto.toString(),
      cantidad: sale.cantidad,
      total: sale.total,
      status_timbrado: sale.status_timbrado,
    };
  }
}
