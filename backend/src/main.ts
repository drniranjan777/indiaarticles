import 'reflect-metadata';
import { isAbsolute, join } from 'path';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { correlationMiddleware } from './common/middleware/correlation.middleware';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Flush Prisma/Redis connections cleanly on SIGTERM (container stop).
  app.enableShutdownHooks();

  const apiPrefix = config.get<string>('apiPrefix') ?? 'api/v1';
  app.setGlobalPrefix(apiPrefix);

  // Serve locally-stored media uploads at /uploads/ (outside the API prefix).
  const uploadsDir = config.get<string>('media.uploadsDir') ?? 'uploads';
  const uploadsPath = isAbsolute(uploadsDir) ? uploadsDir : join(process.cwd(), uploadsDir);
  app.useStaticAssets(uploadsPath, { prefix: '/uploads/' });

  // Security headers (CSP disabled so Swagger UI at /api/docs keeps working).
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(correlationMiddleware);

  app.enableCors({
    origin: config.get<string>('corsOrigin') ?? 'http://localhost:3000',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('India Articles API')
    .setDescription('REST API for the India Articles platform.')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = config.get<number>('port') ?? 4000;
  await app.listen(port);
  Logger.log(`API listening on http://localhost:${port}/${apiPrefix}`, 'Bootstrap');
  Logger.log(`Swagger docs at http://localhost:${port}/api/docs`, 'Bootstrap');
}

void bootstrap();
