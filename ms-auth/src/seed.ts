import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { hash } from 'bcryptjs';
import { Repository } from 'typeorm';
import { AppModule } from './app.module';
import { User, UserRole } from './users/entities/user.entity';

const users = [
  {
    email: 'admin@novatech.com',
    password: 'Admin123!',
    role: UserRole.ADMIN,
  },
  {
    email: 'demo@example.com',
    password: 'secreto123',
    role: UserRole.CLIENT,
  },
  {
    email: 'maria.lopez@example.com',
    password: 'Maria123!',
    role: UserRole.CLIENT,
  },
  {
    email: 'carlos.ruiz@example.com',
    password: 'Carlos123!',
    role: UserRole.CLIENT,
  },
  {
    email: 'ana.torres@example.com',
    password: 'Ana12345!',
    role: UserRole.CLIENT,
  },
];

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  const usersRepository = app.get<Repository<User>>(getRepositoryToken(User));

  for (const user of users) {
    const password = await hash(user.password, 10);
    await usersRepository.upsert(
      { email: user.email, password, role: user.role },
      ['email'],
    );
  }

  console.log(
    `Seeder ms-auth: ${users.length} usuarios creados/actualizados (1 ADMIN, ${users.length - 1} CLIENT).`,
  );
  await app.close();
}

void bootstrap().catch((error: unknown) => {
  console.error('Error ejecutando el seeder de autenticación:', error);
  process.exit(1);
});
