import type { Flag } from '../data/types';
import { flagColor, flagLabel } from '../design/tokens';

export function FlagPill({ flag, small = false }: { flag: Flag; small?: boolean }) {
  const color = flagColor[flag];
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full border font-medium',
        small ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]',
      ].join(' ')}
      style={{
        color,
        borderColor: `${color}55`,
        backgroundColor: `${color}14`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {flagLabel[flag]}
    </span>
  );
}

export function FlagPills({ flags }: { flags: Flag[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {flags.map((f) => (
        <FlagPill key={f} flag={f} />
      ))}
    </span>
  );
}
