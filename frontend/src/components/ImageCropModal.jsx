// Image Crop Modal Component
// This will be inserted into LaunchTokenApp.jsx
// Standalone component for cropping uploaded images

import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { X, Check } from 'lucide-react';

export function ImageCropModal({ imageSrc, onCropComplete, onCancel }) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1); // Re-enable zoom for crop area resizing
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

    const onCropChange = useCallback((crop) => {
        setCrop(crop);
    }, []);

    const onZoomChange = useCallback((zoom) => {
        setZoom(zoom);
    }, []);

    const onCropAreaChange = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleSave = useCallback(() => {
        onCropComplete(croppedAreaPixels, 0); // rotation always 0
    }, [croppedAreaPixels, onCropComplete]);

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4" style={{ margin: 0 }}>
            <div className="relative w-full max-w-2xl bg-[#111] border border-white/10 rounded-3xl overflow-hidden shadow-2xl" style={{ maxHeight: '90vh' }}>
                {/* Header */}
                <div className="relative z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent border-b border-white/5">
                    <h3 className="text-lg font-bold text-white">Crop Image</h3>
                    <button
                        type="button"
                        onClick={onCancel}
                        className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Cropper Area */}
                <div className="relative w-full" style={{ height: '60vh', minHeight: '400px', maxHeight: '600px' }}>
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        rotation={0}
                        aspect={1}
                        onCropChange={onCropChange}
                        onZoomChange={onZoomChange}
                        onCropComplete={onCropAreaChange}
                        cropShape="rect"
                        showGrid={true}
                        restrictPosition={false}
                        style={{
                            containerStyle: {
                                backgroundColor: '#000',
                            },
                        }}
                    />
                </div>

                {/* Controls */}
                <div className="relative z-10 p-6 bg-gradient-to-t from-black/90 to-transparent border-t border-white/5">
                    <p className="text-sm text-zinc-400 mb-4 text-center">Drag the image or use scroll/pinch to resize the crop area</p>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="flex-1 px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            className="flex-1 px-6 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold transition-colors flex items-center justify-center gap-2"
                        >
                            <Check className="w-5 h-5" />
                            Apply Crop
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
