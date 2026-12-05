import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'DataLens — Dataset Quality Studio', description: 'Inspect, audit and clean CSV datasets directly in your browser.' };
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
