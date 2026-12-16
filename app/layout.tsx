import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'DITORA | Eat Well · Feel Great',
  description: 'Personal nutrition care, thoughtful plans, and online consultations in Old Damietta.',
  keywords: ['DITORA', 'nutrition doctor', 'Old Damietta', 'online nutrition consultation'],
  openGraph: {
    title: 'DITORA | Eat Well · Feel Great',
    description: 'A kinder way to build healthier routines.',
    images: [{ url: 'https://images.pexels.com/photos/5966140/pexels-photo-5966140.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DITORA | Eat Well · Feel Great',
    description: 'Personal nutrition care in Old Damietta.',
    images: ['https://images.pexels.com/photos/5966140/pexels-photo-5966140.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
