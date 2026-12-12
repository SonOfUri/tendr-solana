import { Playground } from '@/components/demo/Playground';
import { Providers } from './providers';

export default function Page() {
  const endpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL?.trim() || 'https://api.mainnet-beta.solana.com';
  return (
    <Providers endpoint={endpoint}>
      <Playground />
    </Providers>
  );
}
