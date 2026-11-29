import { Type } from 'class-transformer';
import { IsInt, IsString, Min, MinLength, Matches } from 'class-validator';

export class CreateProductDto {
  @IsString() @MinLength(1) name!: string;
  @IsString() @MinLength(1) description!: string;
  @IsString() @MinLength(1) category!: string;
  @Type(() => Number) @IsInt() @Min(1) price!: number;
  @IsString() @Matches(/^images\/[a-zA-Z0-9_-]+\.svg$/) image!: string;
}