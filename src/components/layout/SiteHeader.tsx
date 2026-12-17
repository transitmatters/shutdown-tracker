import classNames from 'classnames';
import { Link } from '@tanstack/react-router';
import { CalendarSubscribeButton } from '../CalendarSubscribeButton';
import ThemeSwitcher from '../ThemeSwitcher';

interface SiteHeaderProps {
  active: 'now' | 'timeline';
}

const navLink = (isActive: boolean) =>
  classNames(
    // Same 40px height as the buttons beside it, so all four share one centre line; the active
    // page is a thick underline, which doesn't shift the text the way a bottom border did
    'inline-flex h-10 items-center font-bold text-meta md:text-body transition-colors',
    'decoration-[3px] underline-offset-[9px]',
    isActive ? 'text-ink underline' : 'text-mute hover:text-ink'
  );

export const SiteHeader = ({ active }: SiteHeaderProps) => (
  <header className="border-b-[3px] border-masthead-rule">
    <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-x-8 gap-y-4 px-5 pb-4 pt-5 md:px-14 md:pt-7">
      <div className="min-w-0">
        <Link to="/" className="block">
          <h1 className="text-display font-extrabold">MBTA Shutdown Tracker</h1>
        </Link>
        <p className="mt-2 flex items-center gap-1.5 text-label text-mute">
          by
          <a href="https://transitmatters.org" className="block">
            <img
              src="/Logo_wordmark.png"
              alt="TransitMatters"
              width={160}
              height={15}
              className="h-[15px] w-auto dark:hidden"
            />
            <img
              src="/TMLogo.png"
              alt="TransitMatters"
              width={160}
              height={15}
              className="hidden h-[15px] w-auto dark:block"
            />
          </a>
        </p>
      </div>
      <div className="flex w-full items-center justify-between gap-6 md:w-auto">
        <nav aria-label="Main" className="flex gap-6">
          <Link
            to="/"
            aria-current={active === 'now' ? 'page' : undefined}
            className={navLink(active === 'now')}
          >
            Now
          </Link>
          <Link
            to="/$line"
            params={{ line: 'red' }}
            aria-current={active === 'timeline' ? 'page' : undefined}
            className={navLink(active === 'timeline')}
          >
            Timeline
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <CalendarSubscribeButton />
          <ThemeSwitcher />
        </div>
      </div>
    </div>
  </header>
);
