import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // env() would throw here and break `prisma generate` in builds without a database.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
