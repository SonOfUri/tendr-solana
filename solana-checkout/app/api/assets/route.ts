import { buildDemoAssetOptions, tokensFromOneClick } from '@/lib/demo-assets';
import { fetchOneClickTokens } from '@/lib/oneclick-tokens';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const rows = await fetchOneClickTokens();
    const options = buildDemoAssetOptions(tokensFromOneClick(rows));
    return NextResponse.json({
      options,
      tokens: options.reduce((count, option) => count + option.chainVariants.length, 0),
      chains: new Set(options.flatMap((option) => option.chainVariants.map((variant) => variant.blockchain))).size,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The asset list is unavailable.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
