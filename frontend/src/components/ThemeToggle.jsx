import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { storeTheme } from '../lib/theme.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from './Icon.jsx';

/**
 * A one-click light/dark switch for the chrome bars.
 *
 * It writes the same localStorage key and the same server field the settings
 * page writes, so a quick toggle here and the explicit three-way choice there
 * never disagree. Failures are swallowed: the local theme already changed, and
 * the next profile save reconciles the server.
 */
export default function ThemeToggle({ className = '' }) {
  const { user, updateUser } = useAuth();
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setTheme(root.getAttribute('data-theme') || 'dark');
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const next = theme === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${next} theme`;

  const toggle = () => {
    storeTheme(next);
    setTheme(next);
    if (user) {
      api.updateProfile({ theme: next }).then((data) => updateUser(data.user)).catch(() => {});
    }
  };

  return (
    <button
      type="button"
      className={`iconbtn theme-toggle ${className}`}
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
    </button>
  );
}
