// El cliente de Prisma ya es JavaScript: tsc no lo copia a dist/
import { cpSync } from 'node:fs';
cpSync('src/generated', 'dist/generated', { recursive: true });
