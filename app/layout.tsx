import type { Metadata } from 'next'
import '../styles/main.scss'
import { ToastProvider } from '@/lib/contexts/ToastContext'

export const metadata: Metadata = {
  title: 'Kniha vozidel',
  description: 'Aplikace pro správu vozidel a servisních záznamů',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
  themeColor: '#3b82f6',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="cs">
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}
