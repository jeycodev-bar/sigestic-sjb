// web/src/types/react-router-augment.d.ts
// React Router v7: useNavigate() tipa su retorno como void | Promise<void>
// porque la implementación difiere entre modo declarativo (<BrowserRouter>
// + <Routes>) y modo Data/Framework (<RouterProvider>). Este proyecto usa
// exclusivamente <Routes>/<Route> (ver AppRouter.tsx) — navigate() nunca
// devuelve una promesa real aquí. Sin este augment, TODA llamada a
// navigate() del proyecto dispara un falso positivo de no-floating-promises.
// Fix documentado oficialmente:
// https://reactrouter.com/api/hooks/useNavigate#return-type-augmentation
import type { To, NavigateOptions } from 'react-router-dom';

declare module 'react-router-dom' {
    interface NavigateFunction {
        (to: To, options?: NavigateOptions): void;
        (delta: number): void;
    }
}