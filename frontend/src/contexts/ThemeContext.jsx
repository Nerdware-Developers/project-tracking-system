import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    applyTheme(savedTheme);

    // Try to fetch user settings if token exists
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserSettings();
    }
  }, []);

  const fetchUserSettings = async () => {
    try {
      const response = await api.get('/settings');
      if (response.data && response.data.theme) {
        setTheme(response.data.theme);
        applyTheme(response.data.theme);
        localStorage.setItem('theme', response.data.theme);
      }
    } catch (error) {
      // Silently fail if not authenticated
      console.error('Error fetching settings:', error);
    }
  };

  const applyTheme = (newTheme) => {
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    applyTheme(newTheme);
    localStorage.setItem('theme', newTheme);

    // Save to backend if token exists
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await api.put('/settings', { theme: newTheme });
      } catch (error) {
        console.error('Error saving theme:', error);
      }
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

