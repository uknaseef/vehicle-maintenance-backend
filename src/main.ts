import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  app.enableShutdownHooks();
  app.use(helmet());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const corsOrigin = configService.get<string>('CORS_ORIGIN', '*');
  const isWildcardCors = corsOrigin.trim() === '*';

  if (nodeEnv === 'production' && isWildcardCors) {
    logger.warn(
      'CORS_ORIGIN is set to "*" in production; credentials are disabled. Set explicit origins for web clients.',
    );
  }

  app.enableCors({
    origin: isWildcardCors
      ? nodeEnv === 'production'
        ? '*'
        : true
      : corsOrigin.split(',').map((origin) => origin.trim()),
    credentials: !(nodeEnv === 'production' && isWildcardCors),
  });

  const swaggerEnabled =
    configService.get<boolean>('SWAGGER_ENABLED') ?? nodeEnv !== 'production';

  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Vehicle Maintenance Tracker API')
      .setDescription(
        'REST API for the Vehicle Maintenance Tracker application',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port, '0.0.0.0');
  logger.log(`Application listening on 0.0.0.0:${port} (${nodeEnv})`);
}
await bootstrap();
