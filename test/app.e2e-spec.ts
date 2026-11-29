import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('LAB10 request pipeline (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.API_KEY = 'test-key';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }));
    await app.init();
  });

  afterAll(async () => app.close());

  it('allows public health checks and attaches a request id', async () => {
    const response = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(response.headers['x-request-id']).toBeDefined();
    expect(response.body).toMatchObject({ success: true, data: { status: 'ok' } });
  });

  it('rejects protected routes without an API key', async () => {
    const response = await request(app.getHttpServer()).get('/api/products').expect(401);
    expect(response.body.success).toBe(false);
    expect(response.body.error.statusCode).toBe(401);
  });

  it('validates DTOs, creates products and wraps successful responses', async () => {
    const invalid = await request(app.getHttpServer())
      .post('/api/products').set('x-api-key', 'test-key')
      .send({ name: 'A', price: -2, unexpected: true }).expect(400);
    expect(invalid.body.success).toBe(false);

    const created = await request(app.getHttpServer())
      .post('/api/products').set('x-api-key', 'test-key')
      .send({ name: 'Keyboard', price: 49.99, stock: 10 }).expect(201);
    expect(created.body.data).toMatchObject({ name: 'Keyboard', price: 49.99 });
  });

  it('maps missing resources through the exception filter', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/products/00000000-0000-4000-8000-000000000000').set('x-api-key', 'test-key').expect(404);
    expect(response.body.error.statusCode).toBe(404);
    expect(response.body.error.path).toBe('/api/products/00000000-0000-4000-8000-000000000000');
  });
});