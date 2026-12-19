import { useEffect, useState } from 'react';
import { Trophy, Lock, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { AchievementItem } from '../types';
import { Card, LoadingSpinner } from '../components/UI';

export function ChallengesPage() {
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ achievements: AchievementItem[]; unlockedCount: number }>('/achievements')
      .then((res) => {
        setAchievements(res.achievements);
        setUnlockedCount(res.unlockedCount);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl uppercase">Challenges & Badges</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Build healthy, sustainable financial habits—never extreme restriction.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-[#2563FF]/10 text-[#2563FF] font-semibold text-sm">
          {unlockedCount} / {achievements.length} Unlocked
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {achievements.map((a) => (
          <Card
            key={a.code}
            className={a.unlocked ? 'border-[#2563FF]/50' : 'opacity-70'}
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className={`p-2.5 rounded-xl ${
                  a.unlocked
                    ? 'bg-[#2563FF]/10 text-[#2563FF]'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                }`}
              >
                {a.unlocked ? <Trophy className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </div>
              {a.unlocked && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
            </div>
            <h3 className="font-semibold text-base mb-1">{a.title}</h3>
            <p className="text-xs text-[var(--text-secondary)]">{a.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
