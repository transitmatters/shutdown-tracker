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
    localStorage.setItem('darkMode', darkMode.toString());
  }, [darkMode]);

  const Icon = darkMode ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      aria-pressed={!!darkMode}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setDarkMode(!darkMode)}
      className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-ink transition-colors hover:bg-ink hover:text-paper"
    >
      <Icon className="h-5 w-5" strokeWidth={2} />
      <span className="sr-only">Dark mode</span>
    </button>
  );
};

export default ThemeSwitcher;
