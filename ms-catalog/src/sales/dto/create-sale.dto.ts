import { IsInt, IsMongoId, Min } from 'class-validator';

export class CreateSaleDto {
  @IsMongoId()
  id_producto: string;

  @IsInt()
  @Min(1)
  cantidad: number;
}
