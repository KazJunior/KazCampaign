import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const ModelViewer3D = lazy(() =>
  import('./components/ModelViewer3D.tsx').then((m) => ({ default: m.ModelViewer3D }))
)

const params = new URLSearchParams(window.location.search)
const isModelViewerRoute =
  params.has('viewer') ||
  window.location.pathname === '/viewer' ||
  window.location.hash === '#viewer'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isModelViewerRoute ? (
      <Suspense
        fallback={
          <div className="h-screen w-screen bg-[#0b0e16] text-[#cbd5e1] flex items-center justify-center text-sm font-semibold">
            Carregando Visualizador 3D...
          </div>
        }
      >
        <ModelViewer3D />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
