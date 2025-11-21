import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Delivery Automation Agent',
  description: 'AI agent that automatically sends orders to delivery companies',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}
