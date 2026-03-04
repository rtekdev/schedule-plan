import type { BadgeUnlockDto, GamificationProfileDto } from "@schedule/shared";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type Props = {
  profile: GamificationProfileDto;
  badges: BadgeUnlockDto[];
};

export function ProfileLevelCard({ profile, badges }: Props) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-violet-500" />
          Poziom i odznaki
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-xl border border-border/70 bg-card/70 p-3">
          <p className="text-xs uppercase text-foreground/60">Poziom</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{profile.level}</p>
          <p className="mt-1 text-xs text-foreground/70">
            XP: {profile.currentLevelXp} / 100 (łącznie {profile.totalXp})
          </p>
          <Progress className="mt-2" value={Math.max(0, Math.min(100, profile.levelProgressPct))} />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase text-foreground/60">Odznaki</p>
          <div className="flex flex-wrap gap-2">
            {badges.length === 0 ? (
              <Badge variant="default">Brak odznak</Badge>
            ) : (
              badges.slice(0, 8).map((badge) => (
                <Badge key={badge.badgeCode} variant="accent" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {badge.title}
                </Badge>
              ))
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
