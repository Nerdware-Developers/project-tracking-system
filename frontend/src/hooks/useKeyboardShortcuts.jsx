import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export const useKeyboardShortcuts = (setCommandPaletteOpen) => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Command palette: Ctrl/Cmd + K
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      // Don't trigger shortcuts when typing in inputs
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.isContentEditable
      ) {
        return;
      }

      // G + D: Go to Dashboard
      if (e.key === 'g' || e.key === 'G') {
        const handleGD = (e2) => {
          if (e2.key === 'd' || e2.key === 'D') {
            e2.preventDefault();
            navigate('/');
            document.removeEventListener('keydown', handleGD);
          } else if (e2.key !== 'g' && e2.key !== 'G') {
            document.removeEventListener('keydown', handleGD);
          }
        };
        document.addEventListener('keydown', handleGD);
        setTimeout(() => document.removeEventListener('keydown', handleGD), 1000);
      }

      // G + P: Go to Projects
      if (e.key === 'g' || e.key === 'G') {
        const handleGP = (e2) => {
          if (e2.key === 'p' || e2.key === 'P') {
            e2.preventDefault();
            navigate('/projects');
            document.removeEventListener('keydown', handleGP);
          } else if (e2.key !== 'g' && e2.key !== 'G') {
            document.removeEventListener('keydown', handleGP);
          }
        };
        document.addEventListener('keydown', handleGP);
        setTimeout(() => document.removeEventListener('keydown', handleGP), 1000);
      }

      // G + T: Go to Tasks
      if (e.key === 'g' || e.key === 'G') {
        const handleGT = (e2) => {
          if (e2.key === 't' || e2.key === 'T') {
            e2.preventDefault();
            navigate('/tasks');
            document.removeEventListener('keydown', handleGT);
          } else if (e2.key !== 'g' && e2.key !== 'G') {
            document.removeEventListener('keydown', handleGT);
          }
        };
        document.addEventListener('keydown', handleGT);
        setTimeout(() => document.removeEventListener('keydown', handleGT), 1000);
      }

      // G + C: Go to Calendar
      if (e.key === 'g' || e.key === 'G') {
        const handleGC = (e2) => {
          if (e2.key === 'c' || e2.key === 'C') {
            e2.preventDefault();
            navigate('/calendar');
            document.removeEventListener('keydown', handleGC);
          } else if (e2.key !== 'g' && e2.key !== 'G') {
            document.removeEventListener('keydown', handleGC);
          }
        };
        document.addEventListener('keydown', handleGC);
        setTimeout(() => document.removeEventListener('keydown', handleGC), 1000);
      }

      // ?: Show help
      if (e.key === '?') {
        e.preventDefault();
        // Could open a help modal
        console.log('Keyboard shortcuts help');
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [navigate, setCommandPaletteOpen]);
};

