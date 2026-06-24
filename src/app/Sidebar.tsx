import { NavLink } from 'react-router-dom';
import { navItems } from './nav';

const groupLabels: Record<string, string> = {
  core: 'Operate',
  analysis: 'Insight',
  system: 'Foundation',
};

export default function Sidebar() {
  const groups: ('core' | 'analysis' | 'system')[] = ['core', 'analysis', 'system'];
  return (
    <nav
      aria-label="Primary"
      className="hidden w-60 shrink-0 flex-col gap-5 overflow-y-auto bg-teal px-3 py-5 text-ice md:flex"
    >
      {groups.map((g) => (
        <div key={g}>
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ice/55">
            {groupLabels[g]}
          </div>
          <ul className="space-y-0.5">
            {navItems
              .filter((n) => n.group === g)
              .map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        [
                          'focus-ring group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                          isActive
                            ? 'bg-white/12 text-white ring-1 ring-white/10'
                            : 'text-ice/85 hover:bg-white/8 hover:text-white',
                        ].join(' ')
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={[
                              'h-[18px] w-[18px] transition',
                              isActive ? 'text-gold' : 'text-ice/70 group-hover:text-ice',
                            ].join(' ')}
                            aria-hidden
                          />
                          <span>{item.label}</span>
                          {item.to === '/imagery' && (
                            <span className="ml-auto rounded-full bg-gold/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-gold">
                              Adv
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}

      <div className="mt-auto rounded-lg bg-white/5 p-3 text-[11px] leading-relaxed text-ice/70 ring-1 ring-white/8">
        An intelligence layer on top of PITB, the Urban Unit, Board of Revenue and NADRA. It consumes
        their data — it does not replace them.
      </div>
    </nav>
  );
}
