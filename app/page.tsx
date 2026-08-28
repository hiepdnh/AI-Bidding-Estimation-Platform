import { Button } from '@/components/ui/button';
import { getDbHealthStatus } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { databaseUrl, connected, rowCount } = await getDbHealthStatus();
  const aiProvider = process.env.AI_PROVIDER ?? 'mock';

  return (
    <main style={{ padding: 32 }}>
      <h1>AI Bidding Estimation Platform</h1>
      <p>AI provider: {aiProvider}</p>
      <p>Database: {databaseUrl}</p>
      <p>DB status: {connected ? `connected (${rowCount} health rows)` : 'not ready'}</p>
      <Button>shadcn Button</Button>
    </main>
  );
}
