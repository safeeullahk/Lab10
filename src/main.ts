import 'reflect-metadata';
import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const expressApp = app.getHttpAdapter().getInstance();

  // Serve the original LAB9 storefront from the same origin as the API.
  expressApp.use((req: any, res: any, next: () => void) => {
    if (req.path.startsWith('/api')) return next();
    if (!['GET', 'HEAD'].includes(req.method)) return next();

    let target: string | undefined;
    if (req.path === '/' || req.path === '/index.html') target = resolve(process.cwd(), 'storefront/index.html');
    else if (/^\/[a-zA-Z0-9_-]+\.html$/.test(req.path)) target = resolve(process.cwd(), 'storefront', req.path.slice(1));
    else if (req.path === '/app.js') target = resolve(process.cwd(), 'storefront/app.js');
    else if (/^\/images\/[a-zA-Z0-9_-]+\.svg$/.test(req.path)) target = resolve(process.cwd(), 'storefront', req.path.slice(1));
    else if (req.path === '/assets/bootstrap/bootstrap.min.css') {
      // Bootstrap is an npm dependency, so LAB10 serves its own stylesheet
      // instead of relying on a sibling LAB9 directory.
      target = resolve(process.cwd(), 'node_modules', 'bootstrap', 'dist', 'css', 'bootstrap.min.css');
    }

    if (!target) return next();
    if (!existsSync(target)) return res.status(404).send('Not found');
    return res.sendFile(target);
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '127.0.0.1');
  console.log(`Form & Field storefront: http://localhost:${port}`);
  console.log(`LAB10 API: http://localhost:${port}/api`);
}

void bootstrap();