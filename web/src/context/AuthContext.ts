// web/src/context/AuthContext.tsx
import { createContext } from 'react';
import type { Usuario } from '../features/usuarios/api/usuarios.api';

export interface AuthContextType {
    user: Usuario | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (token: string, userData: Usuario) => void;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);