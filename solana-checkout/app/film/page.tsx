import type { Metadata } from 'next';
import { SubmissionFilm } from '@/components/film/SubmissionFilm';
import './film.css';

export const metadata: Metadata = {
  title: 'Tendr — submission film',
  description: 'The Tendr submission film, from the open through checkout to the end card.',
};

export default function FilmPage() {
  return <SubmissionFilm />;
}
