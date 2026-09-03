    //web/src/context/AuthProvider.tsx
    import { useState, useEffect, useCallback } from 'react';
    import type { ReactNode } from 'react';
    import { jwtDecode } from 'jwt-decode';
    import { Loader2 } from 'lucide-react';
    import { api } from '../config/axios';
    import type { Usuario, RolUsuario, ApiResponse } from '../types';
    import { AuthContext } from './AuthContext';

    interface DecodedToken {
        id: string;
        rol: RolUsuario;
        exp: number;
    }

    export const AuthProvider = ({ children }: { children: ReactNode }) => {
        const [user, setUser] = useState<Usuario | null>(null);
        const [token, setToken] = useState<string | null>(localStorage.getItem('token'));

        // Inicia en true para bloquear la UI inmediatamente
        const [isLoading, setIsLoading] = useState(true);

        // Usamos useCallback para que la referencia a la función sea estable
        const logout = useCallback(() => {
            localStorage.removeItem('token');
            setToken(null);
            setUser(null);
        }, []);

        const login = useCallback((newToken: string, userData: Usuario) => {
            localStorage.setItem('token', newToken);
            setToken(newToken);
            setUser(userData);
        }, []);

        useEffect(() => {
            const initializeAuth = async () => {
                const storedToken = localStorage.getItem('token');

                // Si no hay token, no hay usuario, quitamos la pantalla de carga y salimos
                if (!storedToken) {
                    setIsLoading(false);
                    return;
                }

                try {
                    const decoded: DecodedToken = jwtDecode(storedToken);

                    if (decoded.exp * 1000 > Date.now()) {
                        setToken(storedToken);
                        const response = await api.get<ApiResponse<Usuario>>('/auth/me');

                        if (response.data.data) {
                            setUser(response.data.data);
                        } else {
                            logout();
                        }
                    } else {
                        logout(); // Token expirado
                    }
                } catch {
                    logout(); // Token inválido o error de red
                } finally {
                    // El finally garantiza que la UI se desbloqueará sin importar lo que pase
                    setIsLoading(false);
                }
            };

            initializeAuth();
        }, [logout]); // Ahora 'logout' es estable y el linter estará feliz sin usar "disable-next-line"

        // 🔴 Aquí está la magia arquitectónica: 
        // Mientras validamos, no se renderiza la app. Cero condiciones de carrera.
        if (isLoading) {
            return (
                <div className="flex h-screen items-center justify-center bg-gray-50">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
            );
        }

        return (
            <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, isLoading, login, logout }}>
                {children}
            </AuthContext.Provider>
        );
    };