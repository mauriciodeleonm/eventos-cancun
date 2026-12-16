import { CalendarPlus } from 'lucide-react';
import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { formatWeekRangeLabel } from '@/features/events/utils/formatWeekRangeLabel';

const EVENT_SUBMISSION_FORM_URL = 'https://forms.gle/D2n4aMLbiqZGDAk4A';

export function RootLayout() {
  const { pathname } = useLocation();

  // react-router en modo declarativo (BrowserRouter) no resetea el scroll al navegar —
  // <ScrollRestoration> solo existe para data routers (createBrowserRouter), que este
  // proyecto no usa (ver "Decisiones descartadas" en CLAUDE.md).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header className="mx-auto flex max-w-5xl items-end justify-between gap-4 px-5 pt-5 pb-3">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-7 shrink-0" />
          <span className="flex flex-col gap-0.5">
            <span className="text-[19px] leading-[1.2] font-medium tracking-[-0.015em]">
              Eventos Cancún
            </span>
            <span className="text-xs text-neutral-500">{formatWeekRangeLabel()}</span>
          </span>
        </Link>
        <span className="mb-2 h-0.5 w-7 shrink-0 rounded-full bg-primary" />
      </header>
      <main>
        <Outlet />
      </main>
      <a
        href={EVENT_SUBMISSION_FORM_URL}
        target="_blank"
        rel="noreferrer"
        className="fixed right-5 bottom-5 z-20 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-medium text-primary-foreground shadow-lg shadow-black/40 transition-transform duration-200 hover:scale-105 hover:bg-primary/80"
      >
        <CalendarPlus size={16} aria-hidden="true" />
        Publica tu evento
      </a>
    </>
  );
}
