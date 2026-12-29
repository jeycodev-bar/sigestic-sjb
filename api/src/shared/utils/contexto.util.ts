// Identificador de la petición en curso, para correlacionar los registros
import { AsyncLocalStorage } from 'node:async_hooks';

export const contextoPeticion = new AsyncLocalStorage<{ peticionId: string }>();
