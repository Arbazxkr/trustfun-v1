#!/usr/bin/env node

/**
 * Script to Rename Files to kebab-case
 * This script renames files from camelCase/PascalCase to kebab-case
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG = {
  // Directories to process
  directories: [
    '../backend/controllers',
    '../backend/models',
    '../backend/services',
    '../backend/utils',
    '../backend/routes',
    '../backend/middleware',
    '../backend/config'
  ],
  
  // File extensions to process
  extensions: ['.js', '.jsx', '.ts', '.tsx'],
  
  // Directories to ignore
  ignoreDirs: [
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
    'target',
    'test',
    '__tests__',
    'blockchain'
  ],
  
  // Files to ignore
  ignoreFiles: [
    'package-lock.json',
    'yarn.lock',
    '.eslintrc.js',
    '.prettierrc',
    'jest.config.js',
    'app.js',
    'index.js'
  ]
};

// Results tracking
const results = {
  filesProcessed: 0,
  filesRenamed: 0,
  errors: []
};

/**
 * Convert camelCase/PascalCase to kebab-case
 */
function toKebabCase(str) {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z])(?=[a-z])/g, '$1-$2')
    .toLowerCase();
}

/**
 * Check if a file should be ignored
 */
function shouldIgnoreFile(fileName) {
  return CONFIG.ignoreFiles.includes(fileName);
}

/**
 * Check if a directory should be ignored
 */
function shouldIgnoreDirectory(dirName) {
  return CONFIG.ignoreDirs.includes(dirName);
}

/**
 * Check if a file name needs to be renamed
 */
function needsRenaming(fileName) {
  const nameWithoutExt = path.basename(fileName, path.extname(fileName));
  const kebabName = toKebabCase(nameWithoutExt);
  return nameWithoutExt !== kebabName;
}

/**
 * Rename a file
 */
function renameFile(filePath) {
  try {
    const dir = path.dirname(filePath);
    const fileName = path.basename(filePath);
    const ext = path.extname(fileName);
    const nameWithoutExt = path.basename(fileName, ext);
    
    const kebabName = toKebabCase(nameWithoutExt);
    const newFileName = kebabName + ext;
    const newFilePath = path.join(dir, newFileName);
    
    // Skip if already in kebab-case
    if (nameWithoutExt === kebabName) {
      return;
    }
    
    // Check if target file already exists
    if (fs.existsSync(newFilePath)) {
      return;
    }
    
    // Rename the file
    fs.renameSync(filePath, newFilePath);
    results.filesRenamed++;
    
  } catch (error) {
    results.errors.push({ file: filePath, error: error.message });
    console.error(`❌ Error renaming ${filePath}:`, error.message);
  }
}

/**
 * Recursively process directories
 */
function processDirectory(dirPath) {
  try {
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!shouldIgnoreDirectory(item)) {
          processDirectory(fullPath);
        }
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (CONFIG.extensions.includes(ext) && !shouldIgnoreFile(item)) {
          results.filesProcessed++;
          if (needsRenaming(item)) {
            renameFile(fullPath);
          }
        }
      }
    }
  } catch (error) {
    console.error(`❌ Error processing directory ${dirPath}:`, error.message);
  }
}

/**
 * Main execution function
 */
function main() {
  
  // Process each directory
  CONFIG.directories.forEach(dir => {
    const fullPath = path.resolve(__dirname, dir);
    if (fs.existsSync(fullPath)) {
      processDirectory(fullPath);
    } else {
    }
  });
  
  // Print results
  
  if (results.errors.length > 0) {
    results.errors.forEach(error => {
    });
  }
  
  
}

// Run the script
main(); 