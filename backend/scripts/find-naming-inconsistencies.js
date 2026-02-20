#!/usr/bin/env node

/**
 * Script to find naming inconsistencies across the TrustFun codebase
 * This script helps identify variables, functions, and files that don't follow
 * the standardized naming conventions.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG = {
  // Directories to scan
  directories: [
    '../backend',
    '../frontend/src',
    '../programs'
  ],
  
  // File extensions to scan
  extensions: ['.js', '.jsx', '.ts', '.tsx'],
  
  // Directories to ignore
  ignoreDirs: [
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
    'target'
  ],
  
  // Files to ignore
  ignoreFiles: [
    'package-lock.json',
    'yarn.lock',
    '.eslintrc.js',
    '.prettierrc'
  ]
};

// Naming patterns to check
const PATTERNS = {
  // Variables and functions should be camelCase
  camelCase: /^[a-z][a-zA-Z0-9]*$/,
  
  // Constants should be UPPER_SNAKE_CASE
  upperSnakeCase: /^[A-Z][A-Z0-9_]*$/,
  
  // Classes should be PascalCase
  pascalCase: /^[A-Z][a-zA-Z0-9]*$/,
  
  // Files should be kebab-case
  kebabCase: /^[a-z][a-z0-9-]*$/,
  
  // API endpoints should be kebab-case
  apiEndpoint: /\/api\/[a-z-]+/g,
  
  // Snake case (should be avoided)
  snakeCase: /[a-z]+_[a-z]+/g,
  
  // Mixed case (should be avoided)
  mixedCase: /[a-z]+[A-Z][a-z]*[A-Z]/g
};

// Results storage
const results = {
  snakeCaseVariables: [],
  inconsistentFunctions: [],
  inconsistentFiles: [],
  inconsistentApiEndpoints: [],
  mixedCaseVariables: [],
  nonCamelCaseVariables: [],
  nonPascalCaseClasses: [],
  nonKebabCaseFiles: []
};

/**
 * Check if a file should be ignored
 */
function shouldIgnoreFile(filePath) {
  const fileName = path.basename(filePath);
  return CONFIG.ignoreFiles.includes(fileName);
}

/**
 * Check if a directory should be ignored
 */
function shouldIgnoreDir(dirName) {
  return CONFIG.ignoreDirs.includes(dirName);
}

/**
 * Extract variable and function names from JavaScript code
 */
function extractNamesFromCode(code, filePath) {
  const names = [];
  
  // Match variable declarations
  const variablePatterns = [
    /(?:const|let|var)\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
    /function\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
    /export\s+(?:const|let|var|function)\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
    /class\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
    /export\s+class\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
    /export\s+default\s+(?:function\s+)?([a-zA-Z_][a-zA-Z0-9_]*)/g,
    /([a-zA-Z_][a-zA-Z0-9_]*)\s*[:=]\s*(?:function|\(|=>)/g,
    /\.([a-zA-Z_][a-zA-Z0-9_]*)\s*[:=]\s*(?:function|\(|=>)/g
  ];
  
  variablePatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(code)) !== null) {
      const name = match[1];
      if (name && !name.startsWith('_') && name !== 'default') {
        names.push({
          name,
          type: 'variable',
          line: code.substring(0, match.index).split('\n').length,
          file: filePath
        });
      }
    }
  });
  
  return names;
}

/**
 * Check naming consistency for a single name
 */
function checkNameConsistency(nameObj) {
  const { name, type, file } = nameObj;
  
  // Skip if it's a constant (UPPER_SNAKE_CASE)
  if (PATTERNS.upperSnakeCase.test(name)) {
    return;
  }
  
  // Check for snake_case
  if (PATTERNS.snakeCase.test(name)) {
    results.snakeCaseVariables.push(nameObj);
  }
  
  // Check for mixed case
  if (PATTERNS.mixedCase.test(name)) {
    results.mixedCaseVariables.push(nameObj);
  }
  
  // Check for non-camelCase variables and functions
  if (type === 'variable' && !PATTERNS.camelCase.test(name)) {
    results.nonCamelCaseVariables.push(nameObj);
  }
  
  // Check for non-PascalCase classes
  if (type === 'class' && !PATTERNS.pascalCase.test(name)) {
    results.nonPascalCaseClasses.push(nameObj);
  }
}

/**
 * Check file naming consistency
 */
function checkFileName(filePath) {
  const fileName = path.basename(filePath, path.extname(filePath));
  
  // Skip if it's a special file
  if (fileName.startsWith('.') || fileName === 'index') {
    return;
  }
  
  // Check if file name follows kebab-case
  if (!PATTERNS.kebabCase.test(fileName)) {
    results.inconsistentFiles.push({
      file: filePath,
      name: fileName,
      expected: fileName.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '')
    });
  }
}

/**
 * Check API endpoint naming consistency
 */
function checkApiEndpoints(code, filePath) {
  const endpointMatches = code.match(PATTERNS.apiEndpoint);
  if (endpointMatches) {
    endpointMatches.forEach(endpoint => {
      // Check if endpoint uses snake_case or camelCase instead of kebab-case
      if (endpoint.includes('_') || /[A-Z]/.test(endpoint)) {
        results.inconsistentApiEndpoints.push({
          endpoint,
          file: filePath,
          expected: endpoint.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/_/g, '-')
        });
      }
    });
  }
}

/**
 * Process a single file
 */
function processFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Extract names from code
    const names = extractNamesFromCode(content, filePath);
    
    // Check each name for consistency
    names.forEach(checkNameConsistency);
    
    // Check file name
    checkFileName(filePath);
    
    // Check API endpoints
    checkApiEndpoints(content, filePath);
    
  } catch (error) {
    console.error(`Error processing file ${filePath}:`, error.message);
  }
}

/**
 * Recursively scan directory
 */
function scanDirectory(dirPath) {
  try {
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!shouldIgnoreDir(item)) {
          scanDirectory(fullPath);
        }
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (CONFIG.extensions.includes(ext) && !shouldIgnoreFile(fullPath)) {
          processFile(fullPath);
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error.message);
  }
}

/**
 * Print results in a formatted way
 */
function printResults() {
  
  let totalIssues = 0;
  
  // Snake case variables
  if (results.snakeCaseVariables.length > 0) {
    results.snakeCaseVariables.forEach(item => {
    });
    totalIssues += results.snakeCaseVariables.length;
  }
  
  // Mixed case variables
  if (results.mixedCaseVariables.length > 0) {
    results.mixedCaseVariables.forEach(item => {
    });
    totalIssues += results.mixedCaseVariables.length;
  }
  
  // Non-camelCase variables
  if (results.nonCamelCaseVariables.length > 0) {
    results.nonCamelCaseVariables.forEach(item => {
    });
    totalIssues += results.nonCamelCaseVariables.length;
  }
  
  // Non-PascalCase classes
  if (results.nonPascalCaseClasses.length > 0) {
    results.nonPascalCaseClasses.forEach(item => {
    });
    totalIssues += results.nonPascalCaseClasses.length;
  }
  
  // Inconsistent files
  if (results.inconsistentFiles.length > 0) {
    results.inconsistentFiles.forEach(item => {
    });
    totalIssues += results.inconsistentFiles.length;
  }
  
  // Inconsistent API endpoints
  if (results.inconsistentApiEndpoints.length > 0) {
    results.inconsistentApiEndpoints.forEach(item => {
    });
    totalIssues += results.inconsistentApiEndpoints.length;
  }
  
  
  if (totalIssues === 0) {
  } else {
  }
}

/**
 * Main function
 */
function main() {
  
  // Scan each directory
  CONFIG.directories.forEach(dir => {
    const fullDirPath = path.resolve(__dirname, dir);
    if (fs.existsSync(fullDirPath)) {
      scanDirectory(fullDirPath);
    } else {
    }
  });
  
  // Print results
  printResults();
}

// Run the script
main(); 