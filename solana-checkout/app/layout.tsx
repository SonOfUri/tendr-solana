import type { Metadata } from 'next';
import { Sora } from 'next/font/google';
import './globals.css';
import './tendr-demo.css';
import './checkout.css';

const sora = Sora({ subsets: ['latin'], variable: '--font-sora' });

export const metadata: Metadata = {
  title: 'Tendr — Pay with any token',
  description: 'Pay a Tendr demo in any token. CoinGecko prices the order. NEAR Intents settles USDC on Solana.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={sora.variable}>{children}</body>
    </html>
  );
}
