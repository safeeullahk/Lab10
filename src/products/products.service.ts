import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export interface Product {
  id: string;
  name: string;
  price: number;
  description?: string;
  stock?: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class ProductsService {
  private readonly products = new Map<string, Product>();

  create(dto: CreateProductDto): Product {
    const now = new Date().toISOString();
    const product: Product = { id: randomUUID(), ...dto, createdAt: now, updatedAt: now };
    this.products.set(product.id, product);
    return product;
  }

  findAll(): Product[] {
    return [...this.products.values()];
  }

  findOne(id: string): Product {
    const product = this.products.get(id);
    if (!product) throw new NotFoundException(`Product ${id} was not found`);
    return product;
  }

  update(id: string, dto: UpdateProductDto): Product {
    const current = this.findOne(id);
    const updated: Product = { ...current, ...dto, updatedAt: new Date().toISOString() };
    this.products.set(id, updated);
    return updated;
  }

  remove(id: string): { id: string; deleted: boolean } {
    this.findOne(id);
    this.products.delete(id);
    return { id, deleted: true };
  }
}