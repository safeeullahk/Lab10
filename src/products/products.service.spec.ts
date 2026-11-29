import { ProductsService } from './products.service';

describe('ProductsService (LAB9 store service)', () => {
  let service: ProductsService;
  beforeEach(() => { service = new ProductsService(':memory:'); });

  it('seeds the four LAB9 catalogue products', () => {
    expect(service.findAll().map(product => product.id)).toEqual(['headphones', 'backpack', 'lamp', 'bottle']);
  });

  it('creates and retrieves a product', () => {
    const product = service.create({ name: 'Mouse', description: 'Wireless mouse', category: 'Tech', price: 2000, image: 'images/bottle.svg' });
    expect(service.findOne(product.id)).toMatchObject({ name: 'Mouse', price: 2000 });
  });

  it('updates an existing product', () => {
    const product = service.create({ name: 'Mouse', description: 'Wireless mouse', category: 'Tech', price: 2000, image: 'images/bottle.svg' });
    expect(service.update(product.id, { price: 2500 }).price).toBe(2500);
  });

  it('deletes an existing product', () => {
    const product = service.create({ name: 'Mouse', description: 'Wireless mouse', category: 'Tech', price: 2000, image: 'images/bottle.svg' });
    expect(service.remove(product.id)).toEqual({ message: 'Product deleted.' });
    expect(service.findOne(product.id)).toBeNull();
  });
});