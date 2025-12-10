import './globals.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = {
  title: 'Arena Scheduler - Aluguel de Campos Society',
  description: 'Sistema completo para aluguel de campos society em Campo Grande - MS',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
