import { useState, useEffect } from 'react';
import api from '../services/api';
import { Filter, X, Save, Trash2 } from 'lucide-react';

export default function SavedFilters({ filterType, currentFilters, onApplyFilter }) {
  const [savedFilters, setSavedFilters] = useState([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [filterName, setFilterName] = useState('');

  useEffect(() => {
    fetchSavedFilters();
  }, [filterType]);

  const fetchSavedFilters = async () => {
    try {
      const response = await api.get(`/saved-filters?filter_type=${filterType}`);
      setSavedFilters(response.data);
    } catch (error) {
      console.error('Error fetching saved filters:', error);
    }
  };

  const handleSaveFilter = async (e) => {
    e.preventDefault();
    if (!filterName.trim()) return;

    try {
      await api.post('/saved-filters', {
        name: filterName,
        filter_type: filterType,
        filter_data: currentFilters,
      });
      setFilterName('');
      setShowSaveModal(false);
      fetchSavedFilters();
    } catch (error) {
      console.error('Error saving filter:', error);
      alert('Failed to save filter');
    }
  };

  const handleDeleteFilter = async (filterId) => {
    try {
      await api.delete(`/saved-filters/${filterId}`);
      fetchSavedFilters();
    } catch (error) {
      console.error('Error deleting filter:', error);
    }
  };

  const handleApplyFilter = (filter) => {
    const filterData = typeof filter.filter_data === 'string' 
      ? JSON.parse(filter.filter_data) 
      : filter.filter_data;
    onApplyFilter(filterData);
  };

  return (
    <div className="relative">
      <button
        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
        onClick={() => setShowSaveModal(!showSaveModal)}
      >
        <Filter size={16} />
        Saved Filters
        {savedFilters.length > 0 && (
          <span className="bg-primary-100 text-primary-600 px-2 py-0.5 rounded-full text-xs">
            {savedFilters.length}
          </span>
        )}
      </button>

      {showSaveModal && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
          <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Saved Filters</h3>
            <button
              onClick={() => setShowSaveModal(false)}
              className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <X size={16} />
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {savedFilters.length > 0 ? (
              <div className="p-2 space-y-1">
                {savedFilters.map((filter) => (
                  <div
                    key={filter.id}
                    className="flex items-center justify-between p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded"
                  >
                    <button
                      onClick={() => handleApplyFilter(filter)}
                      className="flex-1 text-left text-sm text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400"
                    >
                      {filter.name}
                    </button>
                    <button
                      onClick={() => handleDeleteFilter(filter.id)}
                      className="text-red-600 hover:text-red-700 p-1"
                      title="Delete filter"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="p-4 text-sm text-gray-500 dark:text-gray-400 text-center">
                No saved filters
              </p>
            )}
          </div>

          <div className="p-3 border-t border-gray-200 dark:border-gray-700">
            <form onSubmit={handleSaveFilter} className="flex gap-2">
              <input
                type="text"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter name..."
                className="flex-1 px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-primary-500"
              />
              <button
                type="submit"
                className="p-1.5 bg-primary-600 text-white rounded hover:bg-primary-700"
                title="Save current filters"
              >
                <Save size={14} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

