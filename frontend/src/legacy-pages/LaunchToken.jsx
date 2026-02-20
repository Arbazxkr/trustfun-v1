"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';

import TokenCard from '../components/TokenCard';
import LaunchTokenBuyModal from '../components/LaunchTokenBuyModal';
import RocketLaunchAnimation from '../components/RocketLaunchAnimation';
import LoadingSpinner from '../components/LoadingSpinner';

import { useWalletStore, useTokenStore, useLoadingStore, useErrorStore, useUserStore } from '../store';
import { validateTokenForm, sanitizeText } from '../utils/sanitize.jsx';
import {
  validateImageAccessibility,
  validateAndProcessImageFile,
  uploadImageWithMimeHandling,
  createOptimizedTokenImage,
  getFileInfoWithMimeDetails
} from '../utils/imageUtils';
import api from '../services/api';
import secureStorage from '../utils/secureStorage';
import { FaChevronUp, FaChevronDown } from 'react-icons/fa';
import toast from 'react-hot-toast';

// L3 Theme Background
function LaunchTokenBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-[#050505] to-[#0a0a0a]" />
    </div>
  );
}

function FormSection({ title, children, className = "" }) {
  return (
    <div className={`bg-transparent backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-6 ${className}`}>
      <h2 className="text-xl font-semibold text-primary mb-4">{title}</h2>
      {children}
    </div>
  );
}

function UploadBox({ onFileSelect, currentUrl, onUrlChange, disabled }) {
  console.log('🔍 UploadBox - Component rendered');
  console.log('🔍 UploadBox - currentUrl:', currentUrl ? 'exists' : 'null');
  console.log('🔍 UploadBox - disabled:', disabled);

  const handleDrop = (e) => {
    console.log('🔍 UploadBox - handleDrop triggered');
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleFile = async (file) => {
    console.log('🔍 handleFile - Function called with file:', file);
    console.log('🔍 handleFile - File type:', file.type);
    console.log('🔍 handleFile - File size:', file.size);
    console.log('🔍 handleFile - File name:', file.name);

    try {
      // Use new MIME type handler for validation and processing
      const validation = await validateAndProcessImageFile(file);

      if (!validation.success) {
        console.log('🔍 handleFile - File validation failed:', validation.errors);
        alert(`File validation failed: ${validation.errors.join(', ')}`);
        return;
      }

      console.log('🔍 handleFile - File validation successful');
      console.log('🔍 handleFile - File info:', validation.fileInfo);
      console.log('🔍 handleFile - Image dimensions:', validation.dimensions);

      // Create optimized image for token creation
      const optimizedFile = await createOptimizedTokenImage(validation.file, {
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.8,
        format: 'image/jpeg'
      });

      console.log('🔍 handleFile - Image optimized successfully');

      // Convert to data URL for preview
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const dataUrl = e.target.result;
          console.log('🔍 handleFile - File loaded successfully');
          console.log('🔍 handleFile - Data URL length:', dataUrl.length);

          // Basic validation
          if (!dataUrl || typeof dataUrl !== 'string') {
            console.log('🔍 handleFile - CRITICAL: Data URL is not a valid string');
            alert('Error: Invalid file data. Please try again.');
            return;
          }

          if (dataUrl.length < 100) {
            console.log('🔍 handleFile - Data URL too short, likely corrupted');
            alert('Error: Invalid image data. Please try again.');
            return;
          }

          // Basic data URL format validation
          if (dataUrl.startsWith('data:image/')) {
            console.log('🔍 handleFile - Data URL format is valid');
          } else {
            console.log('🔍 handleFile - Invalid data URL format');
            alert('Error: Invalid image format. Please try a different image.');
            return;
          }

          console.log('🔍 handleFile - Calling onFileSelect with valid data URL');
          onFileSelect(dataUrl, optimizedFile); // Pass the optimized file object

          // Show success message
          const fileInfo = getFileInfoWithMimeDetails(optimizedFile);
          if (file.type === 'image/gif') {
            console.log('🎬 GIF uploaded:', fileInfo.name, 'Size:', fileInfo.formattedSize);
          } else {
            console.log('📷 Image uploaded:', fileInfo.name, 'Type:', fileInfo.type, 'Size:', fileInfo.formattedSize);
          }
        } catch (error) {
          console.error('🔍 handleFile - Error processing file:', error);
          alert('Error processing image. Please try again.');
        }
      };

      reader.onerror = (error) => {
        console.error('🔍 handleFile - FileReader error:', error);
        alert('Error reading file. Please try again.');
      };

      reader.readAsDataURL(optimizedFile);

    } catch (error) {
      console.error('🔍 handleFile - Error in file processing:', error);
      alert(`Error processing image: ${error.message}`);
    }
  };

  const handleRemove = (e) => {
    e.preventDefault();
    onUrlChange('');
  };

  return (
    <div>
      {currentUrl ? (
        <div className="flex justify-center">
          <div className="relative inline-block">
            <img
              src={currentUrl}
              alt="Token"
              className="w-32 h-32 object-cover rounded-lg"
              style={{
                imageRendering: 'auto',
                willChange: 'auto' // Optimizes for animations
              }}
              onLoad={(e) => {
                console.log('✅ UploadBox - Image loaded successfully:', currentUrl);
                console.log('✅ UploadBox - Image dimensions:', e.target.naturalWidth, 'x', e.target.naturalHeight);
                // Force re-render for GIFs to ensure animation starts
                if (currentUrl.includes('data:image/gif')) {
                  e.target.style.animation = 'none';
                  e.target.offsetHeight; // Trigger reflow
                  e.target.style.animation = null;
                }
              }}
              onError={(e) => {
                console.error('❌ UploadBox - Image failed to load:', currentUrl);
                console.error('❌ UploadBox - Error details:', e);
              }}
            />
            {currentUrl.includes('data:image/gif') && (
              <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-1 py-0.5 rounded">
                🎬 GIF
              </div>
            )}
            <button
              onClick={handleRemove}
              disabled={disabled}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors disabled:opacity-50"
            >
              ×
            </button>
          </div>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center hover:border-white/30 transition-colors cursor-pointer"
        >
          <div className="space-y-2">
            <div className="text-4xl">📷</div>
            <p className="text-gray-400">Drop an image here or click to upload</p>
            <p className="text-xs text-gray-500">Supports: JPG, PNG, GIF (animated), WebP, SVG</p>
            <p className="text-xs" style={{ color: '#fef08a' }}>📏 Maximum file size: 5MB</p>

            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                console.log('🔍 File input onChange triggered');
                console.log('🔍 File input files:', e.target.files);
                console.log('🔍 File input files length:', e.target.files.length);
                if (e.target.files[0]) {
                  console.log('🔍 File input - calling handleFile with:', e.target.files[0]);
                  handleFile(e.target.files[0]);
                } else {
                  console.log('🔍 File input - no file selected');
                }
              }}
              onClick={(e) => {
                console.log('🔍 File input onClick triggered');
              }}
              className="hidden"
              id="image-upload"
              disabled={disabled}
            />
            <label htmlFor="image-upload" className="cursor-pointer">
              <span className="underline" style={{ color: '#fef08a' }}>Choose File</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LaunchToken() {
  console.log('🔍 TEST - LaunchToken component is loading');
  console.log('🔍 TEST - Current timestamp:', new Date().toISOString());

  const router = useRouter();

  console.log('🔍 LaunchToken - Component mounted');

  // Use new stores
  const wallet = useWalletStore(state => state.wallet);
  const user = useUserStore(state => state.user);
  const addToken = useTokenStore(state => state.addToken);
  const setLoadingState = useLoadingStore(state => state.setLoadingState);
  const clearLoading = useLoadingStore(state => state.clearLoading);
  const getLoadingState = useLoadingStore(state => state.getLoadingState);
  const setError = useErrorStore(state => state.setError);
  const clearError = useErrorStore(state => state.clearError);

  // Get loading states
  const createLoadingKey = 'create-token';
  const deployLoadingKey = 'deploy-token';
  const uploadLoadingKey = 'upload-metadata';

  const createLoadingState = getLoadingState('component', createLoadingKey);
  const deployLoadingState = getLoadingState('component', deployLoadingKey);
  const uploadLoadingState = getLoadingState('component', uploadLoadingKey);

  const isCreatingToken = createLoadingState?.state === 'loading';
  const isDeployingToken = deployLoadingState?.state === 'loading';
  const isUploadingMetadata = uploadLoadingState?.state === 'loading';

  // Local state
  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
    image: '',
    description: '',
    twitterHandle: '',
    telegramHandle: '',
    website: '',
    creatorWallet: '',
    creatorName: '',
    quoteToken: 'SOL' // Default to SOL
  });

  // Store File objects in refs to avoid React state corruption
  const imageFileRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add debounced validation state
  const [validationErrors, setValidationErrors] = useState({});
  const [isValidating, setIsValidating] = useState(false);

  // Debounced validation function
  const debouncedValidation = useRef(null);

  const validateField = (fieldName, value) => {
    const errors = {};

    switch (fieldName) {
      case 'name':
        if (!value || value.trim().length === 0) {
          errors.name = 'Token name is required';
        } else if (value.length > 50) {
          errors.name = 'Token name cannot exceed 50 characters';
        } else if (!/^[a-zA-Z0-9\s\-_]+$/.test(value)) {
          errors.name = 'Token name can only contain letters, numbers, spaces, hyphens, and underscores';
        }
        break;

      case 'symbol':
        if (!value || value.trim().length === 0) {
          errors.symbol = 'Token symbol is required';
        } else if (value.length > 10) {
          errors.symbol = 'Token symbol cannot exceed 10 characters';
        } else if (!/^[A-Z0-9]+$/.test(value)) {
          errors.symbol = 'Token symbol can only contain uppercase letters and numbers';
        }
        break;

      case 'description':
        if (value && value.length > 500) {
          errors.description = 'Description cannot exceed 500 characters';
        }
        break;

      case 'twitterHandle':
        if (value && value.trim() !== '') {
          try {
            const url = new URL(value);
            if (!url.hostname.includes('twitter.com') && !url.hostname.includes('x.com')) {
              errors.twitterHandle = 'Twitter URL must be from twitter.com or x.com';
            }
          } catch (error) {
            errors.twitterHandle = 'Please enter a valid Twitter URL';
          }
        }
        break;

      case 'telegramHandle':
        if (value && value.trim() !== '') {
          try {
            const url = new URL(value);
            if (!url.hostname.includes('t.me') && !url.hostname.includes('telegram.me')) {
              errors.telegramHandle = 'Telegram URL must be from t.me or telegram.me';
            }
          } catch (error) {
            errors.telegramHandle = 'Please enter a valid Telegram URL';
          }
        }
        break;

      case 'website':
        if (value && value.trim() !== '') {
          try {
            new URL(value);
          } catch (error) {
            errors.website = 'Please enter a valid website URL';
          }
        }
        break;
    }

    return errors;
  };

  const debouncedValidateField = (fieldName, value) => {
    if (debouncedValidation.current) {
      clearTimeout(debouncedValidation.current);
    }

    debouncedValidation.current = setTimeout(() => {
      setIsValidating(true);
      const errors = validateField(fieldName, value);

      setValidationErrors(prev => ({
        ...prev,
        ...errors
      }));

      setIsValidating(false);
    }, 300); // 300ms debounce
  };

  // Update form data with debounced validation
  const updateFormData = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear validation error for this field immediately
    setValidationErrors(prev => ({
      ...prev,
      [field]: undefined
    }));

    // Debounced validation
    debouncedValidateField(field, value);
  };
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [pendingBuyAmount, setPendingBuyAmount] = useState(0);
  const [showRocketAnimation, setShowRocketAnimation] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isSocialLinksExpanded, setIsSocialLinksExpanded] = useState(false);
  const [rawFilePreviewUrl, setRawFilePreviewUrl] = useState(null);

  // Auto-populate wallet information when wallet is connected
  useEffect(() => {
    if (wallet) {
      console.log('🔍 LaunchToken - Wallet connected, updating form data');

      // Fetch username from API
      const fetchUsername = async () => {
        try {
          const response = await api.getUsername(wallet);
          const username = response?.username || response?.data?.username;

          setFormData(prev => ({
            ...prev,
            creatorWallet: wallet,
            creatorName: username || wallet.slice(0, 4) + '...' + wallet.slice(-4)
          }));

          console.log('🔍 LaunchToken - Username fetched:', username);
        } catch (error) {
          console.error('🔍 LaunchToken - Error fetching username:', error);
          // Fallback to wallet address if username fetch fails
          setFormData(prev => ({
            ...prev,
            creatorWallet: wallet,
            creatorName: wallet.slice(0, 4) + '...' + wallet.slice(-4)
          }));
        }
      };

      fetchUsername();
    } else {
      console.log('🔍 LaunchToken - No wallet connected');
      setFormData(prev => ({
        ...prev,
        creatorWallet: '',
        creatorName: ''
      }));
    }
  }, [wallet]);

  // Load saved form data on mount
  useEffect(() => {
    console.log('🔍 LaunchToken - useEffect triggered for loading saved data');
    console.log('🔍 LaunchToken - isInitialLoad:', isInitialLoad);

    const loadSavedFormData = () => {
      console.log('🔍 LaunchToken - loadSavedFormData function called');
      try {
        const saved = localStorage.getItem('launchDraft');
        console.log('🔍 loadSavedFormData - localStorage saved data:', saved ? 'exists' : 'null');

        if (saved) {
          const parsed = JSON.parse(saved);
          console.log('🔍 loadSavedFormData - Loading saved form details from localStorage');
          console.log('🔍 loadSavedFormData - Saved data:', parsed);

          // Only restore form details, not image data
          const restoredData = {
            name: parsed.name || '',
            symbol: parsed.symbol || '',
            description: parsed.description || '',
            twitterHandle: parsed.twitterHandle || '',
            telegramHandle: parsed.telegramHandle || '',
            website: parsed.website || '',
            creatorWallet: parsed.creatorWallet || '',
            creatorName: parsed.creatorName || '',
            quoteToken: parsed.quoteToken || 'SOL',
            image: '', // Always start with empty image
            imageFile: null // Always start with no File object
          };

          setFormData(restoredData);
          setHasDraft(true);
          console.log('✅ Form data loaded from localStorage/sessionStorage');
        } else {
          console.log('🔍 loadSavedFormData - No saved data found in localStorage');
        }
      } catch (error) {
        console.error('Error loading saved form data:', error);
        // Clear corrupted data if there's an error
        clearCorruptedData();
      }
    };

    loadSavedFormData();
    setIsInitialLoad(false);
  }, []);

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    if (!isInitialLoad) {
      console.log('🔍 Form data changed, saving to localStorage');
      console.log('🔍 Current form data:', formData);



      // Only save form details to localStorage, exclude all image data
      const dataToSave = {
        name: formData.name,
        symbol: formData.symbol,
        description: formData.description,
        twitterHandle: formData.twitterHandle,
        telegramHandle: formData.telegramHandle,
        website: formData.website,
        creatorWallet: formData.creatorWallet,
        creatorName: formData.creatorName,
        quoteToken: formData.quoteToken
      };

      console.log('🔍 Saving only form details to localStorage (excluding all image data)');

      try {
        localStorage.setItem('launchDraft', JSON.stringify(dataToSave));
        setHasDraft(true);
        console.log('✅ Form data saved to localStorage (image handled separately)');
      } catch (error) {
        console.error('Error saving form data:', error);
        if (error.name === 'QuotaExceededError') {
          console.log('🔍 localStorage quota exceeded, trying to save without image');
          try {
            dataToSave.image = '';
            localStorage.setItem('launchDraft', JSON.stringify(dataToSave));
            setHasDraft(true);
            console.log('✅ Form data saved to localStorage (without image due to quota)');
          } catch (retryError) {
            console.error('Failed to save even without image:', retryError);
          }
        }
      }
    }
  }, [formData, isInitialLoad]);

  // Fetch user data when wallet changes
  const fetchUser = useUserStore(state => state.fetchUser);

  useEffect(() => {
    if (wallet) {
      fetchUser(wallet).catch(error => {
        console.error('Failed to fetch user data:', error);
      });
    }
  }, [wallet, fetchUser]);

  // Automatically set creatorWallet and creatorName when wallet or user changes
  useEffect(() => {
    if (wallet && !isInitialLoad) {
      setFormData(prev => ({
        ...prev,
        creatorWallet: wallet,
        creatorName: user && user.username ? user.username : '',
      }));
    }
  }, [wallet, user, isInitialLoad]);

  // Replace handleSubmit with modal trigger
  const handleLaunchClick = (e) => {
    e.preventDefault();
    console.log('🔍 LaunchToken: Launch button clicked');

    if (!wallet) {
      console.log('🔍 LaunchToken: No wallet connected');
      alert('Please connect your wallet to launch a token.');
      return;
    }

    if (!hasRequiredFields) {
      console.log('🔍 LaunchToken: Missing required fields');
      return;
    }

    setShowBuyModal(true);
  };

  // New handler for modal confirm with loading states
  const handleBuyModalConfirm = async (amount) => {
    setShowBuyModal(false);
    setIsSubmitting(true);
    setPendingBuyAmount(amount);

    try {
      // Skip image validation for blob URLs and data URLs (they're just previews)
      if (formData.image && !formData.image.startsWith('blob:') && !formData.image.startsWith('data:image/')) {
        console.log('Validating external image accessibility...');

        try {
          const imageValidation = await Promise.race([
            validateImageAccessibility(formData.image),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Image validation timeout')), 5000))
          ]);

          if (!imageValidation.isAccessible) {
            alert(`Image Error: ${imageValidation.error}`);
            return;
          }

          console.log('Image validated successfully!');
        } catch (error) {
          console.warn('Image validation failed, proceeding anyway:', error.message);
          // Don't block token creation for image validation failures
        }
      }



      // Validate form with comprehensive validation
      const validation = validateTokenForm(formData);
      if (!validation.isValid) {
        const firstError = Object.values(validation.errors)[0];
        throw new Error(firstError);
      }

      // Start creating token
      setLoadingState('component', createLoadingKey, 'loading');

      // Validate wallet connection
      if (!wallet) {
        throw new Error('Wallet not connected. Please connect your wallet first.');
      }

      if (!formData.creatorWallet) {
        throw new Error('Creator wallet not found. Please refresh the page and try again.');
      }

      console.log('🔍 LaunchToken: Form data:', formData);
      console.log('🔍 LaunchToken: Wallet:', wallet);
      console.log('🔍 LaunchToken: User:', user);



      // Prepare payload with sanitized data
      const payload = {
        name: sanitizeText(formData.name),
        symbol: sanitizeText(formData.symbol),
        description: sanitizeText(formData.description),
        image: imageFileRef.current || formData.image, // Use File object from ref for Pinata, fallback to base64
        creatorWallet: formData.creatorWallet,
        creatorName: sanitizeText(formData.creatorName),
        totalSupply: 1_000_000_000, // 1B tokens
        twitterHandle: sanitizeText(formData.twitterHandle),
        telegramHandle: sanitizeText(formData.telegramHandle),
        website: sanitizeText(formData.website),
        initialSol: 0, // Default to 0 for free launch
        initialTokens: 0, // Default to 0 for free launch
        quoteToken: formData.quoteToken || 'SOL'
      };

      console.log('🔍 LaunchToken: Payload:', payload);

      // SINGLE TOKEN CREATION FLOW
      console.log('🔍 LaunchToken: Creating token with single flow');

      // Always create token first (status: 'draft')
      let response, result;
      try {
        response = await Promise.race([
          api.launchToken(payload),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Token creation timeout')), 30000))
        ]);
        console.log('🔍 LaunchToken: Token creation response:', response);

        // Handle response structure
        if (response && response.token) {
          result = response.token;
        } else if (response && response._id) {
          result = response;
        } else {
          throw new Error('Failed to create token - invalid response structure');
        }

        if (!result || !result._id) {
          throw new Error('Failed to create token - invalid response');
        }

        console.log('🔍 LaunchToken: Token created successfully with _id:', result._id);

        // Test image URL accessibility
        if (result.image) {
          try {
            const imgTest = new Image();
            imgTest.onload = () => console.log('✅ Image URL is accessible');
            imgTest.onerror = () => console.warn('⚠️ Image URL failed to load:', result.image);
            imgTest.src = result.image;
          } catch (imgError) {
            console.warn('⚠️ Could not test image URL:', imgError);
          }
        }

        // If user entered amount > 0, deploy to blockchain
        if (amount > 0) {
          console.log('🔍 LaunchToken: User entered amount, deploying to blockchain');
          setLoadingState('component', deployLoadingKey, 'loading');

          const tokenId = result.address || result._id;
          const slippage = 10; // 10% slippage for launch

          console.log('🔍 LaunchToken: Calling api.buyToken to deploy:', tokenId, amount, slippage);
          const buyRes = await Promise.race([
            api.buyToken(tokenId, amount, slippage),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Token deployment timeout')), 45000))
          ]);

          if (!buyRes || !buyRes.success) {
            throw new Error(buyRes?.error || 'Failed to deploy token');
          }

          console.log('🔍 LaunchToken: Token deployed successfully');

          // Show success message for launched token
          toast.success('✅ Token launched successfully!', {
            duration: 5000,
            style: {
              background: 'rgba(16, 17, 18, 0.85)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              color: '#66FF99',
              border: '1px solid rgba(102, 255, 153, 0.3)',
              borderRadius: '16px',
              fontSize: '14px',
              fontWeight: '600',
              padding: '16px 20px',
              boxShadow: '0 8px 32px rgba(102, 255, 153, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              overflow: 'hidden',
              animation: 'successGlow 2s ease-in-out infinite',
            },
            iconTheme: {
              primary: '#66FF99',
              secondary: 'rgba(16, 17, 18, 0.85)',
            },
          });

          // Show rocket animation for launched token
          setShowRocketAnimation(true);

          // Wait for animation to complete before redirecting
          setTimeout(() => {
            setShowRocketAnimation(false);
            console.log('Token created and deployed on-chain!');
            router.replace(`/trade/${result.address || result._id}`);
          }, 4000);

        } else {
          // User didn't enter amount, keep as draft
          console.log('🔍 LaunchToken: No amount entered, keeping as draft');

          // Check if background operations are still processing
          if (response.backgroundStatus === 'processing') {
            console.log('🔍 LaunchToken: Background operations are processing, monitoring status...');

            let statusCheckCount = 0;
            const maxStatusChecks = 10;
            const statusCheckInterval = 3000;

            const monitorBackgroundOperations = async () => {
              try {
                const statusResponse = await api.getTokenStatus(result._id);
                const { overallStatus } = statusResponse?.status || {};

                if (overallStatus === 'completed' || overallStatus === 'failed' || statusCheckCount >= maxStatusChecks) {
                  proceedWithDraftCreation();
                } else {
                  statusCheckCount++;
                  setTimeout(monitorBackgroundOperations, statusCheckInterval);
                }
              } catch (statusError) {
                console.warn('⚠️ Failed to check background status:', statusError);
                proceedWithDraftCreation();
              }
            };

            setTimeout(monitorBackgroundOperations, statusCheckInterval);
          } else {
            proceedWithDraftCreation();
          }

          function proceedWithDraftCreation() {
            console.log(`${formData.name} created as draft!`);
            toast.success(`✅ ${formData.name} Token Created!`, {
              duration: 5000,
              style: {
                background: 'rgba(16, 17, 18, 0.85)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                color: '#66FF99',
                border: '1px solid rgba(102, 255, 153, 0.3)',
                borderRadius: '16px',
                fontSize: '14px',
                fontWeight: '600',
                padding: '16px 20px',
                boxShadow: '0 8px 32px rgba(102, 255, 153, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
                position: 'relative',
                overflow: 'hidden',
                animation: 'successGlow 2s ease-in-out infinite',
              },
              iconTheme: {
                primary: '#66FF99',
                secondary: 'rgba(16, 17, 18, 0.85)',
              },
            });
            router.replace(`/trade/${result.address || result._id}`);
          }
        }

        // Clear form data after successful creation
        secureStorage.removeItem('launchDraft');
        setFormData({
          name: '',
          symbol: '',
          quoteToken: 'SOL',
          image: '',
          description: '',
          twitterHandle: '',
          telegramHandle: ''
        });

      } catch (apiError) {
        console.error('🔍 LaunchToken: API call failed:', apiError);
        throw new Error(`API call failed: ${apiError.message || 'Unknown error'}`);
      }

    } catch (error) {
      console.error('Token creation failed:', error);
      console.error('Error type:', typeof error);
      console.error('Error constructor:', error?.constructor?.name);

      // Check if user declined the transaction
      if (error.message.includes('Transaction declined by user')) {
        toast.error('❌ Transaction Failed', {
          duration: 5000,
          style: {
            background: 'rgba(16, 17, 18, 0.85)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            color: '#FF6B6B',
            border: '1px solid rgba(255, 107, 107, 0.3)',
            borderRadius: '16px',
            fontSize: '14px',
            fontWeight: '600',
            padding: '16px 20px',
            boxShadow: '0 8px 32px rgba(255, 107, 107, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
            position: 'relative',
            overflow: 'hidden',
            animation: 'errorGlow 2s ease-in-out infinite',
          },
          iconTheme: {
            primary: '#FF6B6B',
            secondary: 'rgba(16, 17, 18, 0.85)',
          },
        });
        return;
      }

      // Enhanced error message extraction for API responses
      let errorMessage = 'Failed to create token';
      try {
        if (error && typeof error === 'object') {
          // Handle API error response structure: { success: false, error: { message: "..." } }
          if (error.error && error.error.message) {
            errorMessage = String(error.error.message);
          } else if (error.message) {
            errorMessage = String(error.message);
          } else if (error.error) {
            errorMessage = String(error.error);
          } else {
            errorMessage = String(error);
          }
        } else if (typeof error === 'string') {
          errorMessage = error;
        } else {
          errorMessage = String(error);
        }
      } catch (stringifyError) {
        console.error('Failed to stringify error:', stringifyError);
        errorMessage = 'Failed to create token - unknown error';
      }

      console.log('Final error message:', errorMessage);

      // Show error toast notification
      toast.error(`❌ ${errorMessage}`, {
        duration: 8000,
        style: {
          background: 'rgba(16, 17, 18, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          color: '#FF6B6B',
          border: '1px solid rgba(255, 107, 107, 0.3)',
          borderRadius: '16px',
          fontSize: '14px',
          fontWeight: '600',
          padding: '16px 20px',
          boxShadow: '0 8px 32px rgba(255, 107, 107, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
          position: 'relative',
          overflow: 'hidden',
          animation: 'errorGlow 2s ease-in-out infinite',
        },
        iconTheme: {
          primary: '#FF6B6B',
          secondary: 'rgba(16, 17, 18, 0.85)',
        },
      });
    } finally {
      setIsSubmitting(false);
      clearLoading('component', createLoadingKey);
      clearLoading('component', deployLoadingKey);
      clearLoading('component', uploadLoadingKey);
    }
  };

  const handleClearDraft = () => {
    try {
      // Clear from localStorage
      localStorage.removeItem('launchDraft');
      setFormData({
        name: '',
        symbol: '',
        quoteToken: 'SOL',
        image: '',
        description: '',
        twitterHandle: '',
        telegramHandle: '',
        website: '',
        creatorWallet: '',
        creatorName: ''
      });
      setHasDraft(false);
      console.log('Form data cleared');
      console.log('🗑️ Form data cleared from localStorage');
    } catch (error) {
      console.error('Error clearing draft:', error);
      console.error('Failed to clear form data');
    }
  };

  // Function to clear corrupted localStorage data
  const clearCorruptedData = () => {
    try {
      console.log('🔍 Clearing corrupted localStorage data');
      localStorage.removeItem('launchDraft');
      sessionStorage.removeItem('launchDraftImage'); // Also clear sessionStorage
      setHasDraft(false);
      console.log('✅ Corrupted data cleared from localStorage and sessionStorage');
    } catch (error) {
      console.error('Error clearing corrupted data:', error);
    }
  };

  // Cleanup blob URL when component unmounts or file changes
  useEffect(() => {
    return () => {
      if (rawFilePreviewUrl) {
        URL.revokeObjectURL(rawFilePreviewUrl);
        console.log('🔍 Cleaned up blob URL:', rawFilePreviewUrl);
      }
    };
  }, [rawFilePreviewUrl]);

  // Validation checks
  const hasRequiredFields = formData.name && formData.symbol && formData.image;
  const hasImage = formData.image.trim();
  const hasDescription = formData.description.trim();

  // Debug: Log current form data
  console.log('🔍 Current form data:', {
    name: formData.name,
    symbol: formData.symbol,
    image: formData.image ? 'exists' : 'null',
    imageFileRef: imageFileRef.current ? 'exists' : 'null',
    hasRequiredFields,
    hasImage,
    hasDescription
  });

  // Show toast notifications for operations in progress
  useEffect(() => {
    if (isCreatingToken) {
      toast.loading('Creating Token...', {
        id: 'creating-token',
        duration: Infinity,
        style: {
          background: 'rgba(16, 17, 18, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          color: '#22D3EE',
          border: '1px solid rgba(34, 211, 238, 0.3)',
          borderRadius: '16px',
          fontSize: '14px',
          fontWeight: '600',
          padding: '16px 20px',
          boxShadow: '0 8px 32px rgba(34, 211, 238, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
          position: 'relative',
          overflow: 'hidden',
          animation: 'toastGlow 2s ease-in-out infinite',
        },
        iconTheme: {
          primary: '#22D3EE',
          secondary: 'rgba(16, 17, 18, 0.85)',
        },
      });
    } else {
      toast.dismiss('creating-token');
    }

    if (isDeployingToken) {
      toast.loading('Deploying to Blockchain...', {
        id: 'deploying-token',
        duration: Infinity,
        style: {
          background: 'rgba(16, 17, 18, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          color: '#22D3EE',
          border: '1px solid rgba(34, 211, 238, 0.3)',
          borderRadius: '16px',
          fontSize: '14px',
          fontWeight: '600',
          padding: '16px 20px',
          boxShadow: '0 8px 32px rgba(34, 211, 238, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
          position: 'relative',
          overflow: 'hidden',
          animation: 'toastGlow 2s ease-in-out infinite',
        },
        iconTheme: {
          primary: '#22D3EE',
          secondary: 'rgba(16, 17, 18, 0.85)',
        },
      });
    } else {
      toast.dismiss('deploying-token');
    }

    if (isUploadingMetadata) {
      toast.loading('Uploading Metadata...', {
        id: 'uploading-metadata',
        duration: Infinity,
        style: {
          background: 'rgba(16, 17, 18, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          color: '#22D3EE',
          border: '1px solid rgba(34, 211, 238, 0.3)',
          borderRadius: '16px',
          fontSize: '14px',
          fontWeight: '600',
          padding: '16px 20px',
          boxShadow: '0 8px 32px rgba(34, 211, 238, 0.15), 0 4px 16px rgba(0, 0, 0, 0.3)',
          position: 'relative',
          overflow: 'hidden',
          animation: 'toastGlow 2s ease-in-out infinite',
        },
        iconTheme: {
          primary: '#22D3EE',
          secondary: 'rgba(16, 17, 18, 0.85)',
        },
      });
    } else {
      toast.dismiss('uploading-metadata');
    }

    // Cleanup on unmount
    return () => {
      toast.dismiss('creating-token');
      toast.dismiss('deploying-token');
      toast.dismiss('uploading-metadata');
    };
  }, [isCreatingToken, isDeployingToken, isUploadingMetadata]);

  return (
    <>
      <div className="min-h-screen relative">
        <LaunchTokenBackground />
        <div className="container mx-auto px-4 py-8 relative z-10 bg-transparent">
          <header className="mb-8 text-center">
            <h1 className="text-4xl md:text-5xl font-extrabold text-primary drop-shadow-glow font-orbitron">
              Launch Your Token
            </h1>
            <p className="mt-3 text-lg font-orbitron" style={{ color: '#8bfff1' }}>Create and launch your token on Solana with premium features</p>
          </header>



          <form>
            <FormSection title="Token Basics">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Token Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => updateFormData('name', e.target.value)}
                    className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
                    placeholder="e.g., My Awesome Token"
                    required
                    disabled={isSubmitting}
                  />
                  {validationErrors.name && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Token Symbol *</label>
                  <input
                    type="text"
                    value={formData.symbol}
                    onChange={(e) => updateFormData('symbol', e.target.value.toUpperCase())}
                    className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
                    placeholder="e.g., MAT"
                    required
                    disabled={isSubmitting}
                    maxLength={10}
                  />
                  {validationErrors.symbol && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.symbol}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {formData.symbol.length}/10 characters
                  </p>
                </div>
              </div>

              {/* Quote Token Selector */}
              <div className="mt-4">
                <label className="block text-sm text-gray-300 mb-2">Quote Token</label>
                <div className="relative">
                  <select
                    value={formData.quoteToken || 'SOL'}
                    onChange={(e) => updateFormData('quoteToken', e.target.value)}
                    className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 pl-10 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50 appearance-none cursor-pointer"
                    disabled={isSubmitting}
                  >
                    <option value="SOL">SOL</option>
                    <option value="USD1">USD1</option>
                  </select>
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                    {formData.quoteToken === 'USD1' ? (
                      <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" alt="USD1" className="w-5 h-5 rounded-full" />
                    ) : (
                      <img src="/solana-sol-logo.svg" alt="SOL" className="w-5 h-5 rounded-full" />
                    )}
                  </div>
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none text-gray-400">
                    <FaChevronDown className="w-3 h-3" />
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Choose the currency users will use to buy your token.
                </p>
              </div>

              {/* Description field - always visible */}
              <div className="mt-4">
                <label className="block text-sm text-gray-300 mb-2">
                  Description <span className="text-gray-500">(optional)</span>
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => updateFormData('description', e.target.value)}
                  className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
                  placeholder="Describe your token..."
                  rows={3}
                  disabled={isSubmitting}
                />
                {validationErrors.description && (
                  <p className="text-red-500 text-xs mt-1">{validationErrors.description}</p>
                )}
              </div>

              {/* Add Social Links Dropdown inside Token Basics */}
              <div className="mt-6">
                <div className="flex justify-center mb-4">
                  <button
                    type="button"
                    onClick={() => setIsSocialLinksExpanded(!isSocialLinksExpanded)}
                    className="flex items-center gap-2 text-primary hover:text-accent transition-colors duration-200"
                  >
                    <span className="text-sm font-medium">Add Social Links <span className="text-gray-500">(optional)</span></span>
                    {isSocialLinksExpanded ? (
                      <FaChevronUp className="w-4 h-4" />
                    ) : (
                      <FaChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <div
                  className={`transition-all duration-300 ease-in-out ${isSocialLinksExpanded ? 'max-h-96 opacity-100 overflow-y-auto scrollbar-hide' : 'max-h-0 opacity-0 overflow-hidden'
                    }`}
                >
                  <div className="bg-transparent backdrop-blur-sm border border-white/10 rounded-xl p-6">
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Twitter/X URL <span className="text-gray-500">(optional)</span></label>
                        <input
                          type="url"
                          value={formData.twitterHandle}
                          onChange={(e) => updateFormData('twitterHandle', e.target.value)}
                          className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
                          placeholder="https://twitter.com/username or https://x.com/post/123"
                          disabled={isSubmitting}
                        />
                        {validationErrors.twitterHandle && (
                          <p className="text-red-500 text-xs mt-1">{validationErrors.twitterHandle}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Telegram URL <span className="text-gray-500">(optional)</span></label>
                        <input
                          type="url"
                          value={formData.telegramHandle}
                          onChange={(e) => updateFormData('telegramHandle', e.target.value)}
                          className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
                          placeholder="https://t.me/username or https://t.me/channel/123"
                          disabled={isSubmitting}
                        />
                        {validationErrors.telegramHandle && (
                          <p className="text-red-500 text-xs mt-1">{validationErrors.telegramHandle}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Website URL <span className="text-gray-500">(optional)</span></label>
                        <input
                          type="url"
                          value={formData.website}
                          onChange={(e) => updateFormData('website', e.target.value)}
                          className="w-full bg-black/20 border border-gray-600 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
                          placeholder="https://yourwebsite.com"
                          disabled={isSubmitting}
                        />
                        {validationErrors.website && (
                          <p className="text-red-500 text-xs mt-1">{validationErrors.website}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </FormSection>



            <FormSection title="Token Image">
              <div>
                <label className="block text-sm text-gray-300 mb-2">Token Image *</label>
                <UploadBox
                  onFileSelect={(dataUrl, file) => {
                    console.log('🔍 onFileSelect - Received data URL and file');
                    console.log('🔍 onFileSelect - Data URL length:', dataUrl.length);
                    console.log('🔍 onFileSelect - File object:', file);
                    console.log('🔍 onFileSelect - File instanceof File:', file instanceof File);
                    console.log('🔍 onFileSelect - File name:', file ? file.name : 'null');
                    console.log('🔍 onFileSelect - File size:', file ? file.size : 'null');
                    console.log('🔍 onFileSelect - File type:', file ? file.type : 'null');

                    // Store base64 data URL in form state (for preview and MongoDB backup)
                    console.log('🔍 onFileSelect - Storing base64 data URL in form state');
                    updateFormData('image', dataUrl);

                    // Store File object in ref to avoid React state corruption
                    console.log('🔍 onFileSelect - Storing File object in ref');
                    imageFileRef.current = file;

                    // Verify File object immediately after storing
                    console.log('🔍 onFileSelect - File object stored in ref:', imageFileRef.current);
                    console.log('🔍 onFileSelect - Ref file instanceof File:', imageFileRef.current instanceof File);
                    console.log('🔍 onFileSelect - Ref file name:', imageFileRef.current ? imageFileRef.current.name : 'null');
                    console.log('🔍 onFileSelect - Ref file size:', imageFileRef.current ? imageFileRef.current.size : 'null');

                    // Create blob URL for raw file preview AFTER storing File object
                    if (file) {
                      const blobUrl = URL.createObjectURL(file);
                      setRawFilePreviewUrl(blobUrl);
                      console.log('🔍 onFileSelect - Created blob URL for raw file preview:', blobUrl);

                      // Verify File object after creating blob URL
                      console.log('🔍 onFileSelect - File object after blob URL creation:', imageFileRef.current);
                      console.log('🔍 onFileSelect - File object after blob URL instanceof File:', imageFileRef.current instanceof File);
                      console.log('🔍 onFileSelect - File object after blob URL name:', imageFileRef.current ? imageFileRef.current.name : 'null');
                      console.log('🔍 onFileSelect - File object after blob URL size:', imageFileRef.current ? imageFileRef.current.size : 'null');
                    }
                  }}
                  currentUrl={formData.image}
                  onUrlChange={(url) => updateFormData('image', url)}
                  disabled={isSubmitting}
                />
              </div>


            </FormSection>

            {/* Live Token Preview */}
            {hasRequiredFields && (
              <FormSection title="Live Token Preview">
                <div className="bg-transparent backdrop-blur-sm border border-white/10 mt-2 p-4 rounded-xl">
                  <h3 className="text-primary font-semibold mb-2">How your token will appear:</h3>
                  <TokenCard
                    token={{
                      name: formData.name,
                      symbol: formData.symbol,
                      // rating removed 
                      price: '0.000',
                      address: 'Preview',
                      image: rawFilePreviewUrl || formData.image || '/default-token.PNG'
                    }}
                  />
                </div>
              </FormSection>
            )}

            <FormSection title="Finalize Launch" className="border-2 border-cyan-400/20">
              {!wallet ? (
                <div className="text-center">
                  <div className="text-yellow-400 text-lg font-semibold mb-4">
                    🔗 Wallet Connection Required
                  </div>
                  <p className="text-gray-400 mb-4">
                    Please connect your wallet to launch a token.
                  </p>
                  <button
                    type="button"
                    className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-black py-4 rounded-xl font-bold hover:shadow-glow transition-all duration-200 text-lg"
                    onClick={() => {
                      // Open login modal with Google OAuth options
                      try {
                        window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
                      } catch (e) {
                        console.error('Failed to open login modal:', e);
                      }
                    }}
                  >
                    🔐 Login
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-4 p-3 bg-cyan-900/20 border border-cyan-500/30 rounded-lg">
                    <div className="flex items-center gap-2 text-cyan-400 text-sm">
                      <span className="w-2 h-2 bg-cyan-400 rounded-full"></span>
                      Wallet Connected: {wallet.slice(0, 6)}...{wallet.slice(-4)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!hasRequiredFields || isSubmitting}
                    className="w-full bg-gradient-to-r from-cyan-400 to-cyan-600 text-white py-4 rounded-xl font-bold hover:shadow-glow transition-all duration-200 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:shadow-none text-lg"
                    onClick={handleLaunchClick}
                  >
                    {isSubmitting ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        Launching Token...
                      </div>
                    ) : (
                      '🚀 Launch Token'
                    )}
                  </button>

                  {!hasRequiredFields && (
                    <p className="text-red-500 text-xs mt-2 text-center">
                      Please fill in all required fields (marked with *)
                    </p>
                  )}
                </>
              )}
            </FormSection>
          </form>
          <LaunchTokenBuyModal
            open={showBuyModal}
            onClose={() => setShowBuyModal(false)}
            onConfirm={handleBuyModalConfirm}
            tokenName={formData.name}
            isSubmitting={isSubmitting}
          />
        </div>
      </div>

      {/* Rocket Launch Animation */}
      <RocketLaunchAnimation
        isVisible={showRocketAnimation}
        onComplete={() => {
          setShowRocketAnimation(false);
        }}
      />
    </>
  );
}
