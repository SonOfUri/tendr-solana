import type { Metadata } from 'next';
import { CapabilitiesReel } from '@/components/film/CapabilitiesReel';
import '../film.css';
import './capabilities.css';

export const metadata: Metadata = {
  title: 'Tendr — capabilities',
  description: 'Checkout, payment links, invoices, and the assets and chains Tendr supports.',
};

export default function CapabilitiesPage() {
  return <CapabilitiesReel />;
}
