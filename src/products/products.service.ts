import { Injectable } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

interface ProductStore {
  getAllProducts(): Product[];
  getProductById(id: string): Product | null;
  createProduct(payload: Record<string, unknown>): Product;
  updateProduct(id: string, payload: Record<string, unknown>): Product;
  deleteProduct(id: string): { message: string };
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image: string;
}

const { createProductStore } = require('../../services/productService') as {
  createProductStore: (dataFile?: string) => ProductStore;
};

@Injectable()
export class ProductsService {
  private readonly store: ProductStore;
  constructor(dataFile?: string) {
    this.store = createProductStore(dataFile);
  }

  create(dto: CreateProductDto): Product {
    return this.store.createProduct(dto as unknown as Record<string, unknown>);
  }

  findAll(): Product[] {
    return this.store.getAllProducts();
  }

  findOne(id: string): Product | null {
    return this.store.getProductById(id);
  }

  update(id: string, dto: UpdateProductDto): Product {
    return this.store.updateProduct(id, dto as unknown as Record<string, unknown>);
  }

  remove(id: string): { message: string } {
    return this.store.deleteProduct(id);
  }
}