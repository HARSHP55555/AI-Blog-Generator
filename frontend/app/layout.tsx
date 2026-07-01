import type { Metadata } from 'next'
import { Outfit } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: 'ASMBlog AI - Generate SEO-Optimized Blog Posts',
  description: 'Generate high-quality, SEO-optimized blog posts powered by AI and CrewAI multi-agent system with real-time streaming',
  keywords: ['AI blog generator', 'SEO optimization', 'content creation', 'AI writing', 'CrewAI'],
  generator: 'v0.app',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-white" suppressHydrationWarning>
      <body className="font-sans antialiased bg-white" suppressHydrationWarning>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
