// // web/src/App.tsx
// import { BrowserRouter } from 'react-router-dom';
// import { QueryClientProvider } from '@tanstack/react-query';
// import { AuthProvider } from './context/AuthProvider';
// import { ThemeProvider } from './context/ThemeContext';
// import { SocketProvider } from './context/SocketProvider';
// import { AppRouter } from './routes/AppRouter';
// import { queryClient } from './config/query';
// import { TooltipProvider } from './components/ui/Tooltip';

// function App() {
//   return (
//     <QueryClientProvider client={queryClient}>
//       <BrowserRouter>
//         <ThemeProvider>
//           <AuthProvider>
//             <SocketProvider> {/* Ya no pide token, lo toma internamente */}

//               <TooltipProvider delayDuration={200}>

//                 <AppRouter />

//               </TooltipProvider>

//             </SocketProvider>
//           </AuthProvider>
//         </ThemeProvider>
//       </BrowserRouter>
//     </QueryClientProvider>
//   );
// }

// export default App;



// web/src/App.tsx
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthProvider';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketProvider';
import { AppRouter } from './routes/AppRouter';
import { queryClient } from './config/query';
import { TooltipProvider } from './components/ui/Tooltip';

import { Toaster } from 'sonner';
import { useTheme } from './context/ThemeContext';

// const AppToaster = () => {
//   const { esDark } = useTheme();
//   return (
//     <Toaster
//       theme={esDark ? 'dark' : 'light'}
//       position="bottom-right"
//       richColors
//       // closeButton
//       toastOptions={{
//         classNames: {
//           toast: 'bg-surface-main! border-ui-border! text-text-main! shadow-elegant!',
//           title: 'text-text-main! font-semibold!',
//           description: 'text-text-muted!',
//           actionButton: 'bg-brand-primary! text-white!',
//           cancelButton: 'bg-surface-muted! text-text-muted!',
//           closeButton: 'bg-surface-main! border-ui-border! text-text-muted!',
//         },
//       }}
//     />
//   );
// };
const AppToaster = () => {
  const { esDark } = useTheme();
  return (
    <Toaster
      theme={esDark ? 'dark' : 'light'}
      position="bottom-right"
      richColors
      // closeButton
      toastOptions={{
        classNames: {
          toast: 'shadow-elegant!',
          title: 'font-semibold!',
          description: 'text-text-muted!',
          actionButton: 'bg-brand-primary! text-white!',
          cancelButton: 'bg-surface-muted! text-text-muted!',
          closeButton: 'bg-surface-main! border-ui-border! text-text-muted!',
        },
      }}
    />
  );
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <SocketProvider> {/* Ya no pide token, lo toma internamente */}

              <TooltipProvider delayDuration={200}>
                <AppRouter />
                <AppToaster />
              </TooltipProvider>

            </SocketProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
export default App;