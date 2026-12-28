import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { ClassProvider } from './classes/ClassProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ClassProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ClassProvider>
    </AuthProvider>
  </StrictMode>,
)
