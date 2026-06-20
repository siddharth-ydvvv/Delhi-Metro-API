import React, { useState, useMemo } from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';
import SelectInput from 'ink-select-input';
import { theme } from '../theme.js';

interface Item {
  label: string;
  value: string;
}

interface Props {
  items: Item[];
  onSelect: (item: Item) => void;
  placeholder?: string;
}

export function SearchableSelect({ items, onSelect, placeholder = 'Search station...' }: Props) {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    if (!query) return items;
    const lowerQuery = query.toLowerCase();
    return items.filter(item => item.label.toLowerCase().includes(lowerQuery));
  }, [items, query]);

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color={theme.colors.muted}>🔍 </Text>
        <TextInput 
          value={query} 
          onChange={setQuery} 
          placeholder={placeholder}
        />
      </Box>
      <Box>
        {filteredItems.length > 0 ? (
          <SelectInput 
            items={filteredItems} 
            limit={6}
            onSelect={onSelect} 
          />
        ) : (
          <Text color={theme.colors.muted}>No stations found matching "{query}"</Text>
        )}
      </Box>
    </Box>
  );
}
