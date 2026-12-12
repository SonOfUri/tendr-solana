import type { Metadata } from 'next';
import { CloserReel } from '@/components/film/CloserReel';
import '../film.css';
import './close.css';

export const metadata: Metadata = {
  title: 'Tendr — close',
  description: 'From checkout to settlement, then the Tendr lockup.',
};

export default function ClosePage() {
  return <CloserReel />;
}
