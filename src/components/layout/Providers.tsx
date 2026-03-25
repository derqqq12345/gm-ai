'use client'

import { ThemeProvider } from './ThemeProvider'
import { AuthInitializer } from '../auth/AuthInitializer'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <AuthInitializer />
      {children}
    </ThemeProvider>
  )
}

