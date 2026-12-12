import type { Metadata } from 'next';
import { PriceReel } from '@/components/film/PriceReel';
import '../film.css';
import '../capabilities/capabilities.css';
import './price.css';

export const metadata: Metadata = {
  title: 'Tendr — price',
  description: 'CoinGecko prices the order, then the customer picks from every supported asset and chain.',
};

export default function PricePage() {
  return <PriceReel />;
}
