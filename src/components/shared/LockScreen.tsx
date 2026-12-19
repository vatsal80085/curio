import { useState } from 'react';
import { Lock } from 'lucide-react';
import { loginWithPassphrase } from '@/db/cloudSync';
import { CurioLogoMark } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface LockScreenProps {
  onUnlocked: () => void;
}

export function LockScreen({ onUnlocked }: LockScreenProps) {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) return;
    setLoading(true);
    setError(null);
    try {
      await loginWithPassphrase(passphrase);
      onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect passphrase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="editorial-card w-full max-w-sm rounded-2xl p-7 space-y-6 animate-curio-in">
        <div className="flex flex-col items-center text-center space-y-3">
          <CurioLogoMark className="h-10 w-10" />
          <div className="space-y-1">
            <h1 className="font-serif text-3xl font-normal text-ink">Curio</h1>
            <p className="text-xs text-ink-secondary">
              Enter your passphrase to unlock your personal archive.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Passphrase"
              autoFocus
              required
              className="h-10 text-center"
            />
            {error && <p className="text-center text-xs text-danger">{error}</p>}
          </div>

          <Button type="submit" className="w-full h-10" disabled={loading || !passphrase}>
            <Lock className="h-3.5 w-3.5" />
            {loading ? 'Unlocking...' : 'Unlock archive'}
          </Button>
        </form>
      </div>
    </div>
  );
}
