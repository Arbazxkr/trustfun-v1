import React, { useState, useEffect } from 'react';
import { useMigratedLoading, useSimpleLoading, useCriticalLoading, useFormLoading, useApiLoading } from '../utils/loadingMigration.jsx';
import DefaultLoadingSpinner from './LoadingSpinner';

/**
 * Loading State Migration Component
 * 
 * This component helps migrate all components from local useState loading states
 * to the unified loading system with our default spinner.
 */
const LoadingStateMigration = () => {
  const [migrationStatus, setMigrationStatus] = useState('idle');
  const [migratedComponents, setMigratedComponents] = useState([]);
  const [failedMigrations, setFailedMigrations] = useState([]);

  // Example migrations for different component types
  const pageLoading = useMigratedLoading('pageLoading');
  const formLoading = useFormLoading('formSubmission');
  const apiLoading = useApiLoading('dataFetch', 'FETCH_USER_DATA');
  const criticalLoading = useCriticalLoading('criticalOperation', {
    showToast: true,
    autoRetry: true
  });

  // Simulate migration process
  const startMigration = async () => {
    try {
      pageLoading.startLoading({ operation: 'migration', context: 'Starting component migration' });
      
      // Simulate migrating components
      const componentsToMigrate = [
        'Hype Index',
        'Profile',
        'Leaderboard',
        'Explorer',
        'FAQ',
        'CreatorDashboard',

        'ReputationProtectionDashboard',
        'RugChecker',
        'SignatureTest',
        'AdvancedAnalytics',
        'TokenCard'
      ];

      setMigrationStatus('migrating');
      
      for (const component of componentsToMigrate) {
        try {
          // Simulate migration process
          await new Promise(resolve => setTimeout(resolve, 100));
          
          setMigratedComponents(prev => [...prev, component]);
          
          // Update progress
          const progress = ((migratedComponents.length + 1) / componentsToMigrate.length) * 100;
          pageLoading.startLoading({ 
            operation: 'migration', 
            context: `Migrating ${component}... (${progress.toFixed(1)}%)` 
          });
          
        } catch (error) {
          setFailedMigrations(prev => [...prev, { component, error: error.message }]);
        }
      }
      
      pageLoading.stopLoading(true);
      setMigrationStatus('completed');
      
    } catch (error) {
      pageLoading.setLoadingError(error.message);
      setMigrationStatus('failed');
    }
  };

  // Test different loading patterns
  const testFormSubmission = async () => {
    try {
      await formLoading.withSubmission(async () => {
        await new Promise(resolve => setTimeout(resolve, 2000));
        return { success: true, message: 'Form submitted successfully!' };
      }, { formType: 'userRegistration' });
    } catch (error) {
      console.error('Form submission failed:', error);
    }
  };

  const testApiCall = async () => {
    try {
      await apiLoading.withApiCall(async () => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        return { data: 'API data fetched successfully!' };
      }, { endpoint: '/api/users' });
    } catch (error) {
      console.error('API call failed:', error);
    }
  };

  const testCriticalOperation = async () => {
    try {
      await criticalLoading.retryOperation(async () => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        // Simulate occasional failure
        if (Math.random() < 0.3) {
          throw new Error('Simulated critical operation failure');
        }
        return { success: true, message: 'Critical operation completed!' };
      }, { operationType: 'walletConnection' });
    } catch (error) {
      console.error('Critical operation failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-black bg-[radial-gradient(#1f1f1f_1px,transparent_1px)] [background-size:20px_20px] p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-[#101112] border border-accent/20 rounded-2xl p-8">
          <h1 className="text-3xl font-bold text-accent mb-8 text-center">
            Loading State Migration Dashboard
          </h1>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Migration Status */}
            <div className="bg-[#1a1b1c] border border-accent/10 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-accent mb-4">Migration Status</h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Status:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    migrationStatus === 'completed' ? 'bg-green-500/20 text-green-400' :
                    migrationStatus === 'failed' ? 'bg-red-500/20 text-red-400' :
                    migrationStatus === 'migrating' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {migrationStatus.toUpperCase()}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Migrated Components:</span>
                  <span className="text-accent font-semibold">{migratedComponents.length}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Failed Migrations:</span>
                  <span className="text-red-400 font-semibold">{failedMigrations.length}</span>
                </div>
                
                {pageLoading.isLoading && (
                  <div className="flex items-center gap-3">
                    <DefaultLoadingSpinner size="sm" />
                    <span className="text-sm text-gray-400">
                      {pageLoading.loadingState?.context || 'Migrating...'}
                    </span>
                  </div>
                )}
                
                <button
                  onClick={startMigration}
                  disabled={pageLoading.isLoading}
                  className="w-full bg-accent hover:bg-accent/80 disabled:bg-accent/50 text-black font-semibold py-3 px-4 rounded-lg transition-colors"
                >
                  {pageLoading.isLoading ? 'Migrating...' : 'Start Migration'}
                </button>
              </div>
            </div>

            {/* Migration Progress */}
            <div className="bg-[#1a1b1c] border border-accent/10 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-accent mb-4">Migration Progress</h2>
              
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {migratedComponents.map((component, index) => (
                  <div key={component} className="flex items-center gap-3 p-2 bg-green-500/10 rounded-lg">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <span className="text-sm text-green-400">{component}</span>
                    <span className="text-xs text-gray-500 ml-auto">#{index + 1}</span>
                  </div>
                ))}
                
                {failedMigrations.map(({ component, error }) => (
                  <div key={component} className="flex items-center gap-3 p-2 bg-red-500/10 rounded-lg">
                    <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                    <div className="flex-1">
                      <span className="text-sm text-red-400">{component}</span>
                      <p className="text-xs text-red-300">{error}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Loading Pattern Tests */}
          <div className="mt-8 bg-[#1a1b1c] border border-accent/10 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-accent mb-4">Loading Pattern Tests</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Form Loading Test */}
              <div className="bg-[#0f1011] border border-accent/5 rounded-lg p-4">
                <h3 className="text-lg font-medium text-accent mb-3">Form Loading</h3>
                <p className="text-sm text-gray-400 mb-4">Test form submission with loading state</p>
                <button
                  onClick={testFormSubmission}
                  disabled={formLoading.isSubmitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-500/50 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  {formLoading.isSubmitting ? (
                    <div className="flex items-center justify-center gap-2">
                      <DefaultLoadingSpinner size="sm" />
                      <span>Submitting...</span>
                    </div>
                  ) : (
                    'Test Form Submission'
                  )}
                </button>
              </div>

              {/* API Loading Test */}
              <div className="bg-[#0f1011] border border-accent/5 rounded-lg p-4">
                <h3 className="text-lg font-medium text-accent mb-3">API Loading</h3>
                <p className="text-sm text-gray-400 mb-4">Test API call with loading state</p>
                <button
                  onClick={testApiCall}
                  disabled={apiLoading.isLoading}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-500/50 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  {apiLoading.isLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <DefaultLoadingSpinner size="sm" />
                      <span>Fetching...</span>
                    </div>
                  ) : (
                    'Test API Call'
                  )}
                </button>
              </div>

              {/* Critical Loading Test */}
              <div className="bg-[#0f1011] border border-accent/5 rounded-lg p-4">
                <h3 className="text-lg font-medium text-accent mb-3">Critical Loading</h3>
                <p className="text-sm text-gray-400 mb-4">Test critical operation with retry logic</p>
                <button
                  onClick={testCriticalOperation}
                  disabled={criticalLoading.isLoading}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-500/50 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  {criticalLoading.isLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <DefaultLoadingSpinner size="sm" />
                      <span>{criticalLoading.isRetrying ? 'Retrying...' : 'Processing...'}</span>
                    </div>
                  ) : (
                    'Test Critical Operation'
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Migration Instructions */}
          <div className="mt-8 bg-[#1a1b1c] border border-accent/10 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-accent mb-4">Migration Instructions</h2>
            
            <div className="space-y-4 text-sm text-gray-300">
              <div>
                <h3 className="text-lg font-medium text-accent mb-2">1. Replace Local useState</h3>
                <div className="bg-[#0f1011] p-4 rounded-lg font-mono text-xs">
                  <p className="text-red-400">// Before (❌)</p>
                  <p>const [loading, setLoading] = useState(false);</p>
                  <p>const [error, setError] = useState(null);</p>
                  <br />
                  <p className="text-green-400">// After (✅)</p>
                  <p>const {`{ isLoading, hasError, error, startLoading, stopLoading }`} = useSimpleLoading('componentKey');</p>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-medium text-accent mb-2">2. Replace Loading Spinners</h3>
                <div className="bg-[#0f1011] p-4 rounded-lg font-mono text-xs">
                  <p className="text-red-400">// Before (❌)</p>
                  <p>{`{loading && <div className="animate-spin...">Loading...</div>}`}</p>
                  <br />
                  <p className="text-green-400">// After (✅)</p>
                  <p>{`{isLoading && <DefaultLoadingSpinner size="md" />}`}</p>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-medium text-accent mb-2">3. Use withLoading Pattern</h3>
                <div className="bg-[#0f1011] p-4 rounded-lg font-mono text-xs">
                  <p className="text-green-400">// Recommended Pattern (✅)</p>
                  <p>const {`{ withLoading, isLoading }`} = useSimpleLoading('componentKey');</p>
                  <br />
                  <p>const handleOperation = async () => {`{`}</p>
                  <p className="ml-4">try {`{`}</p>
                  <p className="ml-8">await withLoading(async () => {`{`}</p>
                  <p className="ml-12">// Your async operation here</p>
                  <p className="ml-8">{`}`});</p>
                  <p className="ml-4">{`}`} catch (error) {`{`}</p>
                  <p className="ml-8">// Error handled automatically</p>
                  <p className="ml-4">{`}`}</p>
                  <p>{`}`}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Default Spinner Showcase */}
          <div className="mt-8 bg-[#1a1b1c] border border-accent/10 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-accent mb-4">Default Loading Spinner</h2>
            <p className="text-sm text-gray-400 mb-4">Our unified loading spinner with accent border</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <DefaultLoadingSpinner size="sm" />
                <p className="text-sm text-gray-400 mt-2">Small</p>
              </div>
              <div className="text-center">
                <DefaultLoadingSpinner size="md" />
                <p className="text-sm text-gray-400 mt-2">Medium</p>
              </div>
              <div className="text-center">
                <DefaultLoadingSpinner size="lg" />
                <p className="text-sm text-gray-400 mt-2">Large</p>
              </div>
              <div className="text-center">
                <DefaultLoadingSpinner size="xl" />
                <p className="text-sm text-gray-400 mt-2">Extra Large</p>
              </div>
            </div>
            
            <div className="mt-4 p-4 bg-[#0f1011] rounded-lg">
              <p className="text-xs text-gray-400 font-mono">
                className="animate-spin rounded-full border-b-2 border-accent"
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingStateMigration; 