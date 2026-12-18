import { Suspense, lazy } from 'react'

const VaultWebGLScene = lazy(() => import('./VaultWebGLScene.tsx'))

export function LazyVaultBackdrop() {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-br from-[#e7f3f0] via-[#f1f5f4] to-[#fbeee9] no-print"
        />
      }
    >
      <VaultWebGLScene />
    </Suspense>
  )
}
