import { intentsStatus } from '@/lib/intents';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const depositAddress = new URL(request.url).searchParams.get('depositAddress')?.trim() ?? '';
  if (!depositAddress || depositAddress.length > 200 || /\s/.test(depositAddress)) {
    return NextResponse.json({ error: 'That deposit address is not valid.' }, { status: 400 });
  }
  try {
    return NextResponse.json(await intentsStatus(depositAddress));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'NEAR Intents could not check this payment.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
