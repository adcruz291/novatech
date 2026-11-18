import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProductsModule } from './products/products.module';
import { SalesModule } from './sales/sales.module';

function buildMongoUri(config: ConfigService): string {
  const explicitUri = config.get<string>('MONGO_URI');
  if (explicitUri) {
    return explicitUri;
  }

  const host = config.get<string>('MONGO_HOST', 'localhost');
  const port = config.get<string>('MONGO_PORT', '27017');
  const database = config.getOrThrow<string>('MONGO_DB');
  const user = config.get<string>('MONGO_USER');
  const password = config.get<string>('MONGO_PASSWORD');

  if (!user || !password) {
    return `mongodb://${host}:${port}/${database}`;
  }

  const credentials = `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;
  return `mongodb://${credentials}@${host}:${port}/${database}?authSource=admin`;
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: buildMongoUri(config),
        maxPoolSize: Number(config.get<string>('MONGO_POOL_MAX', '20')),
        minPoolSize: Number(config.get<string>('MONGO_POOL_MIN', '0')),
        serverSelectionTimeoutMS: Number(
          config.get<string>('MONGO_SERVER_SELECTION_TIMEOUT_MS', '5000'),
        ),
        connectTimeoutMS: Number(
          config.get<string>('MONGO_CONNECT_TIMEOUT_MS', '10000'),
        ),
        waitQueueTimeoutMS: Number(
          config.get<string>('MONGO_WAIT_QUEUE_TIMEOUT_MS', '10000'),
        ),
      }),
    }),
    ProductsModule,
    SalesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
