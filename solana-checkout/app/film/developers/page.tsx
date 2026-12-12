import type { Metadata } from 'next';
import { DevelopersReel } from '@/components/film/DevelopersReel';
import '../film.css';
import './developers.css';

export const metadata: Metadata = {
  title: 'Tendr — developers',
  description: 'Checkout widget, API, SDK, WooCommerce, and Shopify coming soon.',
};

export default function DevelopersPage() {
  return <DevelopersReel />;
}
