import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductResponse } from './product.types';
import { Product, ProductDocument } from './schemas/product.schema';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
  ) {}

  async create(dto: CreateProductDto): Promise<ProductResponse> {
    const product = await this.productModel.create(dto);
    return this.toResponse(product);
  }

  async findAll(): Promise<ProductResponse[]> {
    const products = await this.productModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
    return products.map((product) => this.toResponse(product));
  }

  async findOne(id: string): Promise<ProductResponse> {
    const product = await this.findDocument(id);
    return this.toResponse(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductResponse> {
    this.ensureValidId(id);
    const product = await this.productModel
      .findByIdAndUpdate(id, dto, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    return this.toResponse(product);
  }

  async remove(id: string): Promise<void> {
    this.ensureValidId(id);
    const result = await this.productModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Producto no encontrado');
    }
  }

  async decreaseStock(id: string, cantidad: number): Promise<ProductDocument> {
    this.ensureValidId(id);

    const product = await this.productModel
      .findOneAndUpdate(
        { _id: id, stock: { $gte: cantidad } },
        { $inc: { stock: -cantidad } },
        { returnDocument: 'after' },
      )
      .exec();

    if (product) {
      return product;
    }

    const exists = await this.productModel.exists({ _id: id });
    if (!exists) {
      throw new NotFoundException('Producto no encontrado');
    }
    throw new BadRequestException('Stock insuficiente');
  }

  private async findDocument(id: string): Promise<ProductDocument> {
    this.ensureValidId(id);
    const product = await this.productModel.findById(id).exec();
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    return product;
  }

  private ensureValidId(id: string): void {
    if (!isValidObjectId(id)) {
      throw new NotFoundException('Producto no encontrado');
    }
  }

  private toResponse(product: ProductDocument): ProductResponse {
    return {
      id: product._id.toString(),
      nombre: product.nombre,
      precio: product.precio,
      stock: product.stock,
      descripcion: product.descripcion,
      categoria: product.categoria,
      imagen: product.imagen,
    };
  }
}
