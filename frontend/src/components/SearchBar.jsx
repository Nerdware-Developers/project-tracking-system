import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Search, X } from 'lucide-react';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length > 0) {
      const timeoutId = setTimeout(() => {
        performSearch();
      }, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setResults(null);
    }
  }, [query]);

  const performSearch = async () => {
    try {
      const response = await api.get(`/search?q=${encodeURIComponent(query)}`);
      setResults(response.data);
      setShowResults(true);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const handleResultClick = (type, id) => {
    setShowResults(false);
    setQuery('');
    if (type === 'project') {
      navigate(`/projects/${id}`);
    } else if (type === 'task') {
      navigate(`/tasks/${id}`);
    }
  };

  return (
    <div className="relative w-full max-w-md" ref={searchRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim().length > 0 && setShowResults(true)}
          placeholder="Search projects, tasks, users..."
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setResults(null);
              setShowResults(false);
            }}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {showResults && results && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-lg shadow-lg border border-gray-200 max-h-96 overflow-y-auto">
          {results.projects && results.projects.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Projects</div>
              {results.projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleResultClick('project', project.id)}
                  className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded"
                >
                  <div className="font-medium text-gray-900">{project.name}</div>
                  {project.description && (
                    <div className="text-sm text-gray-600 truncate">{project.description}</div>
                  )}
                </button>
              ))}
            </div>
          )}

          {results.tasks && results.tasks.length > 0 && (
            <div className="p-2 border-t border-gray-200">
              <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Tasks</div>
              {results.tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => handleResultClick('task', task.id)}
                  className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded"
                >
                  <div className="font-medium text-gray-900">{task.title}</div>
                  <div className="text-sm text-gray-600">{task.project_name}</div>
                </button>
              ))}
            </div>
          )}

          {results.users && results.users.length > 0 && (
            <div className="p-2 border-t border-gray-200">
              <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Users</div>
              {results.users.map((user) => (
                <div key={user.id} className="px-3 py-2">
                  <div className="font-medium text-gray-900">{user.name}</div>
                  <div className="text-sm text-gray-600">{user.email}</div>
                </div>
              ))}
            </div>
          )}

          {(!results.projects || results.projects.length === 0) &&
            (!results.tasks || results.tasks.length === 0) &&
            (!results.users || results.users.length === 0) && (
              <div className="p-4 text-center text-gray-500">No results found</div>
            )}
        </div>
      )}
    </div>
  );
}

