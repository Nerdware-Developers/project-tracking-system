import { useEffect, useState } from 'react';
import api from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, Bell, Mail, Shield, Download, Send, CheckCircle, XCircle } from 'lucide-react';

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const [settings, setSettings] = useState({
    theme: 'light',
    email_notifications: true,
  });
  const [loading, setLoading] = useState(true);
  const [emailStatus, setEmailStatus] = useState(null);
  const [testEmail, setTestEmail] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailConfig, setEmailConfig] = useState(null);

  useEffect(() => {
    fetchSettings();
    fetchEmailStatus();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      setSettings(response.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (updates) => {
    try {
      const response = await api.put('/settings', updates);
      setSettings(response.data);
    } catch (error) {
      console.error('Error updating settings:', error);
      alert('Failed to update settings');
    }
  };

  const fetchEmailStatus = async () => {
    try {
      const response = await api.get('/email/status');
      setEmailConfig(response.data);
    } catch (error) {
      console.error('Error fetching email status:', error);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      alert('Please enter an email address');
      return;
    }

    setTestingEmail(true);
    try {
      const response = await api.post('/email/test', { email: testEmail });
      setEmailStatus({ success: true, message: 'Test email sent successfully! Check your inbox.' });
      setTestEmail('');
    } catch (error) {
      setEmailStatus({
        success: false,
        message: error.response?.data?.message || 'Failed to send test email. Check your email configuration in backend/.env',
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/export/tasks/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'tasks.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export tasks');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your preferences</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
          Appearance
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-900 dark:text-white">Theme</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Switch between light and dark mode
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Bell size={20} />
          Notifications
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Email Notifications</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Receive email notifications for important events
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.email_notifications}
                onChange={(e) =>
                  updateSettings({ email_notifications: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
            </label>
          </div>

          {/* Email Configuration Status */}
          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Mail size={18} className="text-gray-600 dark:text-gray-400" />
                <p className="font-medium text-gray-900 dark:text-white">Email Configuration</p>
              </div>
              {emailConfig && (
                <div className="flex items-center gap-2">
                  {emailConfig.configured ? (
                    <>
                      <CheckCircle size={18} className="text-green-500" />
                      <span className="text-sm text-green-600 dark:text-green-400">Configured</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={18} className="text-red-500" />
                      <span className="text-sm text-red-600 dark:text-red-400">Not Configured</span>
                    </>
                  )}
                </div>
              )}
            </div>
            {emailConfig && !emailConfig.configured && (
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                <p className="mb-2">To enable email notifications, add these to your <code className="bg-gray-200 dark:bg-gray-600 px-1 rounded">backend/.env</code> file:</p>
                <pre className="bg-gray-200 dark:bg-gray-600 p-2 rounded text-xs overflow-x-auto">
{`SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password`}
                </pre>
                <p className="mt-2 text-xs">For Gmail, you'll need to generate an App Password in your Google Account settings.</p>
              </div>
            )}
            
            {emailConfig && emailConfig.configured && (
              <div className="space-y-3">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  <p>SMTP Server: {emailConfig.host}:{emailConfig.port}</p>
                  <p>Email: {emailConfig.user}</p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Enter email to test"
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    onClick={handleTestEmail}
                    disabled={testingEmail || !testEmail}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <Send size={16} />
                    {testingEmail ? 'Sending...' : 'Test'}
                  </button>
                </div>
                {emailStatus && (
                  <div
                    className={`p-3 rounded-lg flex items-center gap-2 ${
                      emailStatus.success
                        ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                        : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
                    }`}
                  >
                    {emailStatus.success ? (
                      <CheckCircle size={18} />
                    ) : (
                      <XCircle size={18} />
                    )}
                    <p className="text-sm">{emailStatus.message}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Download size={20} />
          Data Export
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-900 dark:text-white">Export Tasks</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Download all your tasks as a CSV file
            </p>
          </div>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}

