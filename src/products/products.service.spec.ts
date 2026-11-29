import { NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(() => { service = new ProductsService(); });

  it('creates and retrieves a product', () => {
    const product = service.create({ name: 'Mouse', price: 20 });
    expect(service.findOne(product.id)).toMatchObject({ name: 'Mouse', price: 20 });
  });

  it('updates an existing product', () => {
    const product = service.create({ name: 'Mouse', price: 20 });
    expect(service.update(product.id, { price: 25 }).price).toBe(25);
  });

  it('deletes an existing product', () => {
    const product = service.create({ name: 'Mouse', price: 20 });
    expect(service.remove(product.id)).toEqual({ id: product.id, deleted: true });
    expect(() => service.findOne(product.id)).toThrow(NotFoundException);
  });

  it('throws NotFoundException for an unknown id', () => {
    expect(() => service.findOne('unknown')).toThrow(NotFoundException);
  });
});