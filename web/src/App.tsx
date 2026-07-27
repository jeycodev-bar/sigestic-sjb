// web/src/App.tsx
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext'; // <-- 1. Importa el ThemeProvider
import { AppRouter } from './routes/AppRouter';

// Importamos el cliente centralizado que creamos antes
import { queryClient } from './config/query';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeProvider> {/* <-- 2. Agrega el ThemeProvider aquí */}
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;