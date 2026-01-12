import React, { useState, useEffect, KeyboardEvent } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  className?: string;
  apiEndpoint?: string; // Optional API endpoint for fetching frequent tags
}

const TagInput: React.FC<TagInputProps> = ({ 
  tags, 
  onChange, 
  placeholder = "Add tags...",
  className = "",
  apiEndpoint = "/api/addresses/frequent-tags"
}) => {
  const { token } = useAuth();
  const [inputValue, setInputValue] = useState('');
  const [frequentTags, setFrequentTags] = useState<string[]>([]);
  const [loadingTags, setLoadingTags] = useState(false);

  // Fetch user's most frequently used tags
  useEffect(() => {
    const fetchFrequentTags = async () => {
      if (!token) return;
      
      setLoadingTags(true);
      try {
        const response = await fetch(apiEndpoint, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          setFrequentTags(data.tags || []);
        }
      } catch (error) {
        console.error('Error fetching frequent tags:', error);
      } finally {
        setLoadingTags(false);
      }
    };

    fetchFrequentTags();
  }, [token]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'Backspace' && inputValue === '' && tags.length > 0) {
      // Remove last tag if backspace is pressed on empty input
      removeTag(tags.length - 1);
    }
  };

  const addTag = () => {
    const trimmedValue = inputValue.trim();
    if (trimmedValue && !tags.includes(trimmedValue)) {
      onChange([...tags, trimmedValue]);
      setInputValue('');
    }
  };

  const removeTag = (indexToRemove: number) => {
    onChange(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleInputBlur = () => {
    if (inputValue.trim()) {
      addTag();
    }
  };

  const addFrequentTag = (tag: string) => {
    if (!tags.includes(tag)) {
      onChange([...tags, tag]);
    }
  };

  return (
    <div className={className}>
      {/* Frequent Tags */}
      {(loadingTags || frequentTags.length > 0) && (
        <div className="mb-3">
          <div className="text-xs text-gray-500 mb-2">
            {loadingTags ? 'Loading your frequent tags...' : 'Your Frequent Tags:'}
          </div>
          <div className="flex flex-wrap gap-1">
            {loadingTags ? (
              <div className="text-xs text-gray-400">Loading...</div>
            ) : (
              frequentTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addFrequentTag(tag)}
                  disabled={tags.includes(tag)}
                  className={`px-2 py-1 text-xs rounded-full border transition-colors ${
                    tags.includes(tag)
                      ? 'bg-blue-100 text-blue-800 border-blue-300 cursor-not-allowed opacity-50'
                      : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300'
                  }`}
                >
                  {tag}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tag Input */}
      <div className="border border-gray-300 rounded-md p-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
        <div className="flex flex-wrap gap-1 mb-1">
        {tags.map((tag, index) => (
          <span
            key={index}
            className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(index)}
              className="ml-1 text-blue-600 hover:text-blue-800 focus:outline-none"
            >
              <XMarkIcon className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleInputBlur}
        placeholder={tags.length === 0 ? placeholder : ""}
        className="w-full border-none outline-none text-sm bg-transparent"
      />
        <div className="text-xs text-gray-500 mt-1">
          Press Enter or comma to add tags
        </div>
      </div>
    </div>
  );
};

export default TagInput;
