import { useEffect } from 'react';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';
import { useStore } from '../store';

const ThemeSwitcher = () => {
  const { darkMode, setDarkMode } = useStore();

  useEffect(() => {
    // Respect the inline script in index.html, which also honours the OS preference
    setDarkMode(document.documentElement.classList.contains('dark'));
  }, [setDarkMode]);

  useEffect(() => {
    if (darkMode === undefined) return;
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Save a preference only when the visitor picks one; until then index.html follows the OS
  const toggle = () => {
    const next = !darkMode;
    localStorage.setItem('darkMode', next.toString());
    setDarkMode(next);
  };

  const Icon = darkMode ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      aria-pressed={!!darkMode}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
      className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-ink transition-colors hover:bg-ink hover:text-paper"
    >
      <Icon className="h-5 w-5" strokeWidth={2} />
      <span className="sr-only">Dark mode</span>
    </button>
  );
};

export default ThemeSwitcher;
