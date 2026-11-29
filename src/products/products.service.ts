import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class ProductsService {
  private readonly products = new Map<string, Product>();
  constructor() {
    const now = new Date().toISOString();
    const seed: Omit<Product, 'createdAt' | 'updatedAt'>[] = [
      { id: 'headphones', name: 'Studio Headphones', description: 'Over-ear comfort, rich sound, and a foldable design.', category: 'Audio', price: 12900, image: 'images/headphones.svg' },
      { id: 'backpack', name: 'Everyday Backpack', description: 'A lightweight carry with a padded laptop sleeve.', category: 'Carry', price: 8500, image: 'images/backpack.svg' },
      { id: 'lamp', name: 'Arc Desk Lamp', description: 'Warm light for focused evenings and quiet reading.', category: 'Workspace', price: 6200, image: 'images/lamp.svg' },
      { id: 'bottle', name: 'Daily Steel Bottle', description: 'Reusable stainless steel for everyday adventures.', category: 'Lifestyle', price: 3400, image: 'images/bottle.svg' },
    ];
    for (const product of seed) this.products.set(product.id, { ...product, createdAt: now, updatedAt: now });
  }

  create(dto: CreateProductDto): Product {
    const now = new Date().toISOString();
    const product: Product = { id: randomUUID(), ...dto, createdAt: now, updatedAt: now };
    this.products.set(product.id, product);
    return product;
  }

  findAll(): Product[] { return [...this.products.values()]; }
  findOne(id: string): Product | undefined { return this.products.get(id); }

  update(id: string, dto: UpdateProductDto): Product {
    const current = this.products.get(id);
    if (!current) throw new Error('Product not found.');
    const updated: Product = { ...current, ...dto, updatedAt: new Date().toISOString() };
    this.products.set(id, updated);
    return updated;
  }

  remove(id: string): { id: string; deleted: boolean } {
    if (!this.products.has(id)) throw new Error('Product not found.');
    this.products.delete(id);
    return { id, deleted: true };
  }
}