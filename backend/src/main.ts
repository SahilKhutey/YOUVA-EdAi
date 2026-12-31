import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiPrefix, swaggerEnabled } from './security/http-config';
import { configureApp } from './security/configure-app';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  configureApp(app);

  if (swaggerEnabled(process.env.NODE_ENV, process.env.ENABLE_SWAGGER)) {
    const config = new DocumentBuilder()
      .setTitle('Youva EdAi API')
      .setDescription('The Youva EdAi Learning Platform API description')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    // Served at /docs so it never collides with an API prefix of "api".
    SwaggerModule.setup('docs', app, document);
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  const prefix = apiPrefix(process.env.API_PREFIX);
  logger.log(
    `Listening on port ${port} (prefix: ${prefix ? `/${prefix}` : '/'}, questionSource: ${(process.env.QUESTION_SOURCE || 'BANK').toUpperCase()}, aiEnabled: ${(process.env.ENABLE_AI_FEATURES ?? 'false').toLowerCase() === 'true'})`,
  );
}
void bootstrap();
