/**
 * Store Selector Utilities
 * Provides optimized selectors for state management
 */

import { useMemo, useCallback } from 'react';

/**
 * Create a memoized selector
 */
export const createStoreSelector = (selectorFn, dependencies = []) => {
  return useCallback(selectorFn, dependencies);
};

/**
 * Create a memoized selector with equality check
 */
export const createStoreSelectorWithEquality = (selectorFn, equalityFn, dependencies = []) => {
  return useCallback(selectorFn, dependencies);
};

/**
 * Create a selector that returns a specific field
 */
export const createFieldSelector = (field) => {
  return (state) => state[field];
};

/**
 * Create a selector that returns multiple fields
 */
export const createFieldsSelector = (fields) => {
  return (state) => {
    const result = {};
    fields.forEach(field => {
      result[field] = state[field];
    });
    return result;
  };
};

/**
 * Create a selector that filters an array
 */
export const createFilterSelector = (arrayField, filterFn) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(filterFn);
  };
};

/**
 * Create a selector that maps an array
 */
export const createMapSelector = (arrayField, mapFn) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.map(mapFn);
  };
};

/**
 * Create a selector that reduces an array
 */
export const createReduceSelector = (arrayField, reduceFn, initialValue) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.reduce(reduceFn, initialValue);
  };
};

/**
 * Create a selector that finds an item in an array
 */
export const createFindSelector = (arrayField, findFn) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.find(findFn);
  };
};

/**
 * Create a selector that counts items in an array
 */
export const createCountSelector = (arrayField, countFn = () => true) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(countFn).length;
  };
};

/**
 * Create a selector that groups items in an array
 */
export const createGroupSelector = (arrayField, groupByFn) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.reduce((groups, item) => {
      const key = groupByFn(item);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(item);
      return groups;
    }, {});
  };
};

/**
 * Create a selector that sorts an array
 */
export const createSortSelector = (arrayField, sortFn) => {
  return (state) => {
    const array = state[arrayField] || [];
    return [...array].sort(sortFn);
  };
};

/**
 * Create a selector that limits an array
 */
export const createLimitSelector = (arrayField, limit) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.slice(0, limit);
  };
};

/**
 * Create a selector that paginates an array
 */
export const createPaginateSelector = (arrayField, page, pageSize) => {
  return (state) => {
    const array = state[arrayField] || [];
    const start = page * pageSize;
    const end = start + pageSize;
    return array.slice(start, end);
  };
};

/**
 * Create a selector that searches in an array
 */
export const createSearchSelector = (arrayField, searchField, searchTerm) => {
  return (state) => {
    const array = state[arrayField] || [];
    if (!searchTerm) return array;
    
    const term = searchTerm.toLowerCase();
    return array.filter(item => {
      const fieldValue = item[searchField];
      return fieldValue && fieldValue.toLowerCase().includes(term);
    });
  };
};

/**
 * Create a selector that combines multiple selectors
 */
export const createCombinedSelector = (...selectors) => {
  return (state) => {
    return selectors.map(selector => selector(state));
  };
};

/**
 * Create a selector that transforms the result
 */
export const createTransformSelector = (selector, transformFn) => {
  return (state) => {
    const result = selector(state);
    return transformFn(result);
  };
};

/**
 * Create a selector that provides a default value
 */
export const createDefaultSelector = (selector, defaultValue) => {
  return (state) => {
    const result = selector(state);
    return result !== undefined && result !== null ? result : defaultValue;
  };
};

/**
 * Create a selector that checks if a condition is met
 */
export const createConditionSelector = (selector, conditionFn) => {
  return (state) => {
    const result = selector(state);
    return conditionFn(result);
  };
};

/**
 * Create a selector that returns the first item
 */
export const createFirstSelector = (arrayField) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array[0];
  };
};

/**
 * Create a selector that returns the last item
 */
export const createLastSelector = (arrayField) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array[array.length - 1];
  };
};

/**
 * Create a selector that returns unique values
 */
export const createUniqueSelector = (arrayField, valueFn = (item) => item) => {
  return (state) => {
    const array = state[arrayField] || [];
    const values = array.map(valueFn);
    return [...new Set(values)];
  };
};

/**
 * Create a selector that returns statistics
 */
export const createStatsSelector = (arrayField, valueFn = (item) => item) => {
  return (state) => {
    const array = state[arrayField] || [];
    const values = array.map(valueFn).filter(v => typeof v === 'number');
    
    if (values.length === 0) {
      return {
        count: 0,
        sum: 0,
        average: 0,
        min: 0,
        max: 0
      };
    }
    
    const sum = values.reduce((acc, val) => acc + val, 0);
    const average = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    return {
      count: values.length,
      sum,
      average,
      min,
      max
    };
  };
};

/**
 * Create a selector that returns recent items
 */
export const createRecentSelector = (arrayField, timestampField, hours = 24) => {
  return (state) => {
    const array = state[arrayField] || [];
    const cutoff = Date.now() - (hours * 60 * 60 * 1000);
    
    return array.filter(item => {
      const timestamp = item[timestampField];
      return timestamp && timestamp > cutoff;
    });
  };
};

/**
 * Create a selector that returns items by date range
 */
export const createDateRangeSelector = (arrayField, timestampField, startDate, endDate) => {
  return (state) => {
    const array = state[arrayField] || [];
    const start = startDate ? new Date(startDate).getTime() : 0;
    const end = endDate ? new Date(endDate).getTime() : Date.now();
    
    return array.filter(item => {
      const timestamp = item[timestampField];
      return timestamp && timestamp >= start && timestamp <= end;
    });
  };
};

/**
 * Create a selector that returns items by status
 */
export const createStatusSelector = (arrayField, statusField, status) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => item[statusField] === status);
  };
};

/**
 * Create a selector that returns items by multiple statuses
 */
export const createMultiStatusSelector = (arrayField, statusField, statuses) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => statuses.includes(item[statusField]));
  };
};

/**
 * Create a selector that returns items by owner
 */
export const createOwnerSelector = (arrayField, ownerField, owner) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => item[ownerField] === owner);
  };
};

/**
 * Create a selector that returns items by chain
 */
export const createChainSelector = (arrayField, chainField, chain) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => item[chainField] === chain);
  };
};

/**
 * Create a selector that returns items by creator
 */
export const createCreatorSelector = (arrayField, creatorField, creator) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => item[creatorField] === creator);
  };
};

/**
 * Create a selector that returns items by symbol
 */
export const createSymbolSelector = (arrayField, symbolField, symbol) => {
  return (state) => {
    const array = state[arrayField] || [];
    const searchSymbol = symbol.toUpperCase();
    return array.filter(item => item[symbolField]?.toUpperCase() === searchSymbol);
  };
};

/**
 * Create a selector that returns items by address
 */
export const createAddressSelector = (arrayField, addressField, address) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => item[addressField] === address);
  };
};

/**
 * Create a selector that returns items by ID
 */
export const createIdSelector = (arrayField, idField, id) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.find(item => item[idField] === id);
  };
};

/**
 * Create a selector that returns items by multiple IDs
 */
export const createMultiIdSelector = (arrayField, idField, ids) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => ids.includes(item[idField]));
  };
};

/**
 * Create a selector that returns items by tag
 */
export const createTagSelector = (arrayField, tagField, tag) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => {
      const tags = item[tagField];
      return Array.isArray(tags) && tags.includes(tag);
    });
  };
};

/**
 * Create a selector that returns items by multiple tags
 */
export const createMultiTagSelector = (arrayField, tagField, tags) => {
  return (state) => {
    const array = state[arrayField] || [];
    return array.filter(item => {
      const itemTags = item[tagField];
      return Array.isArray(itemTags) && tags.some(tag => itemTags.includes(tag));
    });
  };
};

export default {
  createStoreSelector,
  createStoreSelectorWithEquality,
  createFieldSelector,
  createFieldsSelector,
  createFilterSelector,
  createMapSelector,
  createReduceSelector,
  createFindSelector,
  createCountSelector,
  createGroupSelector,
  createSortSelector,
  createLimitSelector,
  createPaginateSelector,
  createSearchSelector,
  createCombinedSelector,
  createTransformSelector,
  createDefaultSelector,
  createConditionSelector,
  createFirstSelector,
  createLastSelector,
  createUniqueSelector,
  createStatsSelector,
  createRecentSelector,
  createDateRangeSelector,
  createStatusSelector,
  createMultiStatusSelector,
  createOwnerSelector,
  createChainSelector,
  createCreatorSelector,
  createSymbolSelector,
  createAddressSelector,
  createIdSelector,
  createMultiIdSelector,
  createTagSelector,
  createMultiTagSelector
}; 