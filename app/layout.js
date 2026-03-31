import { IBM_Plex_Sans, Playfair_Display } from 'next/font/google'
import './globals.css'

const ibmPlex = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans'
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-serif'
})

export const metadata = {
  title: 'Fieldwire — Sports News Intelligence',
  description: 'Rugby and Football news digest for South African media teams'
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${ibmPlex.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  )
}
