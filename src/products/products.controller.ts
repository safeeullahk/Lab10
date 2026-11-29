import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Public()
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll() { return this.productsService.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const product = this.productsService.findOne(id);
    if (!product) throw new NotFoundException('Product not found.');
    return product;
  }

  @Post()
  create(@Body() dto: CreateProductDto) { return this.productsService.create(dto); }

  @Put(':id')
  replace(@Param('id') id: string, @Body() dto: CreateProductDto) {
    this.ensureProduct(id);
    return this.productsService.update(id, dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    this.ensureProduct(id);
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    this.ensureProduct(id);
    return this.productsService.remove(id);
  }

  private ensureProduct(id: string) {
    if (!this.productsService.findOne(id)) throw new NotFoundException('Product not found.');
  }
}