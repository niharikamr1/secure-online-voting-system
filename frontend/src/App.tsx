import { Toaster } from 'react-hot-toast'
import AppRouter from '@/routes/AppRouter'

/**
 * Root component. Mounts the router and the global toast notification layer.
 * No providers are needed here — Zustand is accessed directly without a
 * React context wrapper.
 */
export default function App() {
  return (
    <>
      <AppRouter />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { fontSize: '0.875rem' },
        }}
      />
    </>
  )
}
