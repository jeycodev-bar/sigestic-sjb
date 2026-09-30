// import { StrictMode } from 'react'
// import { createRoot } from 'react-dom/client'
// import './styles/globals.css';
// import App from './App.tsx'

// createRoot(document.getElementById('root')!).render(
//   <StrictMode>
//     <App />
//   </StrictMode>,
// )

// web/src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css';
import App from './App.tsx'

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontró el elemento #root en index.html, revisa la configuración del build.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
