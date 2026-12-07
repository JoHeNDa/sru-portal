import type { Metadata } from 'next';
import { Source_Serif_4, Inter } from 'next/font/google';
import './globals.css';
import GoogleOneTap from '@/components/GoogleOneTap';
import TopBar from '@/components/TopBar';
import Footer from '@/components/Footer';
import PublicMotionScope from '@/components/PublicMotionScope';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const sourceSerif = Source_Serif_4({ subsets: ['latin'], variable: '--font-source-serif', display: 'swap', weight: ['400', '500', '600', '700'] });

export const metadata: Metadata = {
  title: 'Society of Radiography of Uganda',
  description: 'Advancing radiography practice in Uganda through professional development, standards, and a stronger professional community.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sourceSerif.variable}`}>
      <body>
        <PublicMotionScope />
        <GoogleOneTap />
        <TopBar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
