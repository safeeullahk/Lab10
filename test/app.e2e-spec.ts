import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AppModule } from '../src/app.module';

describe('LAB10 request pipeline with the LAB9 product catalogue', () => {
  let app: INestApplication;
  const previousApiKey = process.env.API_KEY;
  const previousDbPath = process.env.DB_PATH;
  const previousAuthDbPath = process.env.AUTH_DB_PATH;
  const authDbPath = join(tmpdir(), `lab10-auth-${randomUUID()}.json`);

  beforeAll(async () => {
    process.env.API_KEY = 'test-key';
    process.env.DB_PATH = ':memory:';
    process.env.AUTH_DB_PATH = authDbPath;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true, forbidNonWhitelisted: true, transform: true,
      transformOptions: { enableImplicitConversion: true },
    }));
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
    if (previousApiKey === undefined) delete process.env.API_KEY; else process.env.API_KEY = previousApiKey;
    if (previousDbPath === undefined) delete process.env.DB_PATH; else process.env.DB_PATH = previousDbPath;
    if (previousAuthDbPath === undefined) delete process.env.AUTH_DB_PATH; else process.env.AUTH_DB_PATH = previousAuthDbPath;
    rmSync(authDbPath, { force: true });
  });

  it('allows public health and catalogue requests with request IDs', async () => {
    const health = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(health.headers['x-request-id']).toBeDefined();
    expect(health.body).toMatchObject({ success: true, data: { status: 'ok' } });
    const products = await request(app.getHttpServer()).get('/api/products').expect(200);
    expect(products.body.success).toBe(true);
    expect(products.body.data).toHaveLength(4);
    expect(products.body.data.map((product: { id: string }) => product.id)).toEqual(['headphones', 'backpack', 'lamp', 'bottle']);
  });

  it('supports signup, persistent cookie sessions, login, and logout', async () => {
    const client = request.agent(app.getHttpServer());
    const email = `student-${randomUUID()}@example.test`;

    const signup = await client.post('/api/auth/signup')
      .send({ name: 'Lab Student', email, password: 'secure-pass-123' })
      .expect(201);
    expect(signup.body).toMatchObject({
      success: true,
      data: { account: { name: 'Lab Student', email } },
    });
    expect(signup.body.data.account.password).toBeUndefined();
    expect(signup.headers['set-cookie'][0]).toContain('HttpOnly');

    const current = await client.get('/api/auth/me').expect(200);
    expect(current.body.data.account.email).toBe(email);

    await client.post('/api/auth/logout').expect(201);
    await client.get('/api/auth/me').expect(401);

    const login = await client.post('/api/auth/login')
      .send({ email, password: 'secure-pass-123' })
      .expect(201);
    expect(login.body.data.account.email).toBe(email);
    await client.get('/api/auth/me').expect(200);

    await client.post('/api/auth/login')
      .send({ email, password: 'incorrect-pass' })
      .expect(401);
    await client.post('/api/auth/signup')
      .send({ name: 'Duplicate', email, password: 'secure-pass-123' })
      .expect(409);
  });

  it('protects the pipeline inspection route with the API key', async () => {
    const denied = await request(app.getHttpServer()).get('/api/pipeline').expect(401);
    expect(denied.body.error.statusCode).toBe(401);
    const allowed = await request(app.getHttpServer()).get('/api/pipeline').set('x-api-key', 'test-key').expect(200);
    expect(allowed.body.success).toBe(true);
    expect(allowed.body.data.stages).toContain('request-context middleware');
    expect(allowed.body.data.user).toEqual({ apiKey: 'test-key' });
  });

  it('validates product DTOs and preserves slug product identifiers', async () => {
    await request(app.getHttpServer()).post('/api/products').set('Content-Type', 'application/json')
      .send({ name: '', price: -2, unknown: true }).expect(400);
    const product = await request(app.getHttpServer()).get('/api/products/headphones').expect(200);
    expect(product.body.data).toMatchObject({ id: 'headphones', name: 'Studio Headphones' });
    const created = await request(app.getHttpServer()).post('/api/products')
      .send({ name: 'Desk Mat', description: 'A useful mat', category: 'Workspace', price: 1800, image: 'images/lamp.svg' })
      .expect(201);
    expect(created.body.data.name).toBe('Desk Mat');
  });
});