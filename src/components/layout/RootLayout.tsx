import { CalendarPlus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { SVGProps } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router';

const EVENT_SUBMISSION_FORM_URL = 'https://forms.gle/D2n4aMLbiqZGDAk4A';
const GITHUB_URL = 'https://github.com/mauriciodeleonm';
const LINKEDIN_URL = 'https://www.linkedin.com/in/mauricio-de-leon';

// lucide-react no trae logos de marca — estos son los trazos oficiales de
// GitHub y LinkedIn (viewBox 24x24), incrustados a mano en vez de agregar
// una librería de íconos nueva solo para dos links del footer.
function GithubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.303 3.438 9.8 8.205 11.387.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.237 1.838 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.417-1.305.76-1.604-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23A11.5 11.5 0 0 1 12 5.803c1.02.004 2.045.138 3.003.404 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.303 24 12c0-6.63-5.37-12-12-12" />
    </svg>
  );
}

function LinkedinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

export function RootLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const lastPathnameRef = useRef(pathname);

  // react-router en modo declarativo (BrowserRouter) no gestiona el scroll al navegar —
  // <ScrollRestoration> solo existe para data routers (createBrowserRouter), que este
  // proyecto no usa. Pero el navegador SÍ lo hace solo con "atrás"/"adelante"
  // (`history.scrollRestoration === 'auto'`, el valor por defecto, que `BrowserRouter` no
  // toca) — recuerda la posición real de cada entrada del historial mejor de lo que podríamos
  // reimplementarlo a mano. Lo único que falta es la otra mitad: cuando se entra a una página
  // **nueva** (push/replace), el navegador no tiene nada que restaurar ahí, así que hereda el
  // scroll de la página anterior en vez de empezar arriba — para eso sí forzamos
  // `scrollTo(0, 0)`, pero solo si de verdad cambió la ruta (no reacciona a cambios de
  // `search params`/filtros, que usan `replace` sobre la misma página).
  useEffect(() => {
    if (pathname === lastPathnameRef.current) return;
    lastPathnameRef.current = pathname;

    if (navigationType !== 'POP') {
      window.scrollTo(0, 0);
    }
  }, [pathname, navigationType]);

  return (
    <>
      <header className="mx-auto flex max-w-5xl items-end justify-between gap-4 px-5 pt-5 pb-3">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-7 shrink-0" />
          <span className="text-[19px] leading-[1.2] font-medium tracking-[-0.015em]">
            Eventos Cancún
          </span>
        </Link>
        <span className="mb-2 h-0.5 w-7 shrink-0 rounded-full bg-primary" />
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="mx-auto flex max-w-5xl justify-center gap-4 px-5 py-6">
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub"
          className="text-neutral-500 hover:text-neutral-300"
        >
          <GithubIcon className="size-4.5" />
        </a>
        <a
          href={LINKEDIN_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="LinkedIn"
          className="text-neutral-500 hover:text-neutral-300"
        >
          <LinkedinIcon className="size-4.5" />
        </a>
      </footer>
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
