import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Camera,
  Upload,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Check,
  RotateCcw,
  Sparkles,
  SwitchCamera,
  ShieldAlert,
} from 'lucide-react';
import type { TranslationSchema } from '@/i18n';
import { publicApplicationService } from '@/services/publicApplicationService';
import { processAndCompressImage } from '@/utils/imageProcessor';

interface PhotoCaptureUploadProps {
  token: string;
  currentPhotoPath: string | null;
  onPhotoUploaded: (path: string) => void;
  onPhotoRemoved: () => void;
  uploadFn: (file: File) => Promise<{ profile_photo_path: string; filename?: string; message?: string }>;
  labels: TranslationSchema['step1']['fields']['profile_photo'];
  errors: TranslationSchema['step1']['errors'];
  fieldError?: string;
  disabled?: boolean;
}

interface CameraErrorInfo {
  type: 'permission' | 'insecure' | 'busy' | 'notFound' | 'generic';
  title: string;
  message: string;
}

export const PhotoCaptureUpload: React.FC<PhotoCaptureUploadProps> = ({
  token,
  currentPhotoPath,
  onPhotoUploaded,
  onPhotoRemoved,
  uploadFn,
  labels,
  errors,
  fieldError,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Big separate camera modal state
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<CameraErrorInfo | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);

  // Multi-device and orientation state
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [isFrontFacing, setIsFrontFacing] = useState<boolean>(true);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);

  // Sync existing photo path from backend via secure token-authenticated endpoint
  useEffect(() => {
    if (currentPhotoPath && token) {
      setPreviewUrl(publicApplicationService.getPhotoUrl(token, currentPhotoPath));
    } else if (!currentPhotoPath) {
      setPreviewUrl(null);
    }
  }, [currentPhotoPath, token]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  // Stop camera tracks helper
  const stopTracks = useCallback(() => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      setCameraStream(null);
    }
    setIsVideoPlaying(false);
  }, [cameraStream]);

  // Fully stop camera and close modal
  const stopCamera = useCallback(() => {
    stopTracks();
    setCapturedBlob(null);
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
      setCapturedPreview(null);
    }
    setCameraError(null);
    setIsStartingCamera(false);
    setIsCameraModalOpen(false);
  }, [stopTracks, capturedPreview]);

  // Attach stream to video element whenever both are available
  const attachStreamToVideo = useCallback(
    (stream: MediaStream) => {
      const video = videoRef.current;
      if (!video) return;

      try {
        if (video.srcObject !== stream) {
          video.srcObject = stream;
        }
        video.muted = true;
        video.playsInline = true;
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsVideoPlaying(true);
            })
            .catch((err) => {
              console.warn('Video auto-play deferred:', err);
            });
        }
      } catch (err) {
        console.warn('Failed to attach stream to video element:', err);
      }
    },
    []
  );

  // Core start camera function with robust 3-stage fallback ladder for all platforms
  const startCamera = useCallback(
    async (preferredDeviceId?: string) => {
      setUploadError(null);
      setCameraError(null);
      setCapturedBlob(null);
      if (capturedPreview) {
        URL.revokeObjectURL(capturedPreview);
        setCapturedPreview(null);
      }
      setIsStartingCamera(true);
      setIsVideoPlaying(false);

      // Stop existing tracks before acquiring new ones
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
      }

      // Check context security
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1');
      const isSecure =
        typeof window !== 'undefined' &&
        (window.isSecureContext || isLocalhost || window.location.protocol === 'https:');

      if (!isSecure && !isLocalhost) {
        setIsStartingCamera(false);
        setCameraError({
          type: 'insecure',
          title: 'HTTPS Connection Required for Camera',
          message:
            'Modern desktop and mobile browsers restrict live camera access to secure HTTPS connections. Please open this portal via https://onboarding.hktpl.com, or click "Upload from Computer" below to select your photo.',
        });
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsStartingCamera(false);
        setCameraError({
          type: 'insecure',
          title: 'Camera API Unavailable',
          message:
            'Your browser does not expose the camera API on this connection. Please access via https://onboarding.hktpl.com or upload a photo directly.',
        });
        return;
      }

      let stream: MediaStream | null = null;

      try {
        if (preferredDeviceId) {
          // If specific device was requested by user (e.g. Switch Camera)
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {
                deviceId: { exact: preferredDeviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { deviceId: { exact: preferredDeviceId } },
              audio: false,
            });
          }
        } else {
          // STAGE 1: Ideal 720p 16:9 front-facing (standard for laptops and mobile selfie cameras)
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {
                facingMode: 'user',
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            });
          } catch (err1: any) {
            if (
              err1.name === 'NotAllowedError' ||
              err1.name === 'PermissionDeniedError'
            ) {
              throw err1; // User clicked "Block", stop immediately
            }

            // STAGE 2: facingMode: 'user' without resolution constraints
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user' },
                audio: false,
              });
            } catch (err2: any) {
              if (
                err2.name === 'NotAllowedError' ||
                err2.name === 'PermissionDeniedError'
              ) {
                throw err2;
              }

              // STAGE 3: Universal unconstrained { video: true } (Universal fallback for Windows, Mac, external USB webcams)
              stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false,
              });
            }
          }
        }

        if (stream) {
          setCameraStream(stream);

          // Inspect track settings to determine front vs rear orientation
          const track = stream.getVideoTracks()[0];
          if (track) {
            const settings = track.getSettings ? track.getSettings() : ({} as any);
            const isFront = settings.facingMode ? settings.facingMode === 'user' : true;
            setIsFrontFacing(isFront);
            if (settings.deviceId) {
              setActiveDeviceId(settings.deviceId);
            }
          }

          // Enumerate connected cameras for device switcher
          if (navigator.mediaDevices.enumerateDevices) {
            try {
              const devices = await navigator.mediaDevices.enumerateDevices();
              const vInputs = devices.filter((d) => d.kind === 'videoinput');
              setVideoDevices(vInputs);
            } catch {
              // ignore enumeration failures
            }
          }

          attachStreamToVideo(stream);
          setIsStartingCamera(false);
        }
      } catch (err: any) {
        setIsStartingCamera(false);

        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraError({
            type: 'permission',
            title: 'Camera Access Blocked',
            message:
              'Camera permission was denied in your browser. To fix this: Click the lock icon 🔒 or camera icon in your browser address bar (top left), set Camera to "Allow", then click "Retry Camera" below.',
          });
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setCameraError({
            type: 'busy',
            title: 'Camera Is In Use by Another Application',
            message:
              'Your webcam is currently being used by another application (like Zoom, Microsoft Teams, FaceTime, Skype, or another open tab). Please close other camera applications and click "Retry Camera".',
          });
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setCameraError({
            type: 'notFound',
            title: 'No Camera Detected',
            message:
              'No webcam or camera device was found on this computer. Please connect a webcam or upload a photo directly.',
          });
        } else {
          setCameraError({
            type: 'generic',
            title: 'Could Not Open Camera',
            message: `${err.message || 'Unable to access video stream'}. You can click "Retry Camera" or upload a photo directly.`,
          });
        }
      }
    },
    [attachStreamToVideo, cameraStream, capturedPreview]
  );

  // Open camera modal and trigger camera initiation
  const openCameraModal = async () => {
    // If running on a mobile device without HTTPS (where getUserMedia is prohibited by mobile OS policy),
    // trigger the native mobile selfie camera directly!
    const isLocalhost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');
    const isSecure =
      typeof window !== 'undefined' &&
      Boolean(window.isSecureContext || isLocalhost || window.location.protocol === 'https:');
    const isMobileDevice =
      typeof navigator !== 'undefined' &&
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    if (!isSecure && isMobileDevice && cameraInputRef.current) {
      cameraInputRef.current.click();
      return;
    }

    setIsCameraModalOpen(true);
    await startCamera();
  };

  // Switch to next camera (useful for phones with front/rear or laptops with built-in/USB webcam)
  const handleSwitchCamera = async () => {
    if (videoDevices.length <= 1) return;
    const currentIndex = videoDevices.findIndex((d) => d.deviceId === activeDeviceId);
    const nextIndex = (currentIndex + 1) % videoDevices.length;
    const nextDevice = videoDevices[nextIndex];
    if (nextDevice) {
      await startCamera(nextDevice.deviceId);
    }
  };

  // Re-attach video stream if modal re-renders or stream changes
  useEffect(() => {
    if (isCameraModalOpen && cameraStream && videoRef.current && !capturedPreview) {
      attachStreamToVideo(cameraStream);
    }
  }, [isCameraModalOpen, cameraStream, capturedPreview, attachStreamToVideo]);

  // Snap photo in camera viewfinder
  const snapPhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw mirrored if front-facing selfie
    if (isFrontFacing) {
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    } else {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setCapturedBlob(blob);
        const url = URL.createObjectURL(blob);
        setCapturedPreview(url);
      },
      'image/jpeg',
      0.92
    );
  };

  // Retake photo inside the modal
  const handleRetakeSnapshot = () => {
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
    }
    setCapturedBlob(null);
    setCapturedPreview(null);
    if (cameraStream) {
      attachStreamToVideo(cameraStream);
    } else {
      startCamera();
    }
  };

  // Confirm and attach photo from the modal
  const handleConfirmCapturedPhoto = async () => {
    if (!capturedBlob) return;
    const file = new File([capturedBlob], `selfie_${Date.now()}.jpg`, {
      type: 'image/jpeg',
    });
    stopCamera();
    await handleUpload(file);
  };

  // Handle file picker selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      // Reset input value immediately so re-selecting the same file works
      e.target.value = '';
      if (!file) return;
      await handleUpload(file);
    } catch (err: any) {
      console.error('File selection error:', err);
      const msg = typeof err === 'string' ? err : (err?.message || 'Failed to select image.');
      setUploadError(String(msg));
    }
  };

  // Core upload handler with safe client-side downscaling & compression
  const handleUpload = async (file: File) => {
    setUploadError(null);
    setIsProcessing(true);

    try {
      // 1. Convert HEIC/HEIF if needed, scale down, and compress to safe JPEG (~200KB-400KB)
      const processed = await processAndCompressImage(file);

      // 2. Set safe, lightweight local preview
      if (previewUrl && previewUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(previewUrl);
        } catch {
          // ignore
        }
      }
      setPreviewUrl(processed.previewUrl);

      // 3. Upload to backend
      setIsUploading(true);
      const res = await uploadFn(processed.file);
      if (res && res.profile_photo_path) {
        onPhotoUploaded(res.profile_photo_path);
      } else {
        throw new Error('Server did not return a valid photo path.');
      }
    } catch (err: any) {
      console.error('Photo processing or upload error:', err);
      let msg = 'Failed to process or upload photo. Please try again.';

      if (typeof err === 'string') {
        msg = err;
      } else if (err?.message) {
        msg = err.message;
      } else if (typeof err?.response?.data?.detail === 'string') {
        msg = err.response.data.detail;
      } else if (err?.response?.data?.detail?.message) {
        msg = err.response.data.detail.message;
      } else if (errors?.network_error) {
        msg = errors.network_error;
      }

      setUploadError(String(msg));
      setPreviewUrl(null);
    } finally {
      setIsProcessing(false);
      setIsUploading(false);
    }
  };

  // Remove photo handler
  const handleRemove = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(previewUrl);
      } catch {
        // ignore
      }
    }
    setPreviewUrl(null);
    setUploadError(null);
    stopCamera();
    onPhotoRemoved();
  };

  // Trigger file picker from modal when camera is not desired or blocked
  const handleTriggerUploadFromModal = () => {
    stopCamera();
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3" aria-labelledby="photo-field-label">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
        <label id="photo-field-label" className="text-sm font-semibold text-slate-800">
          {labels.label} <span className="text-rose-500">*</span>
        </label>
        <span className="text-xs text-slate-500">{labels.help}</span>
      </div>

      {/* Guidelines Box */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{labels.instruction_clear_face}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 ml-1 shrink-0" />
          <span>{labels.instruction_lighting}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 ml-1 shrink-0" />
          <span>{labels.instruction_no_accessories}</span>
        </div>
      </div>

      {/* Hidden file & native camera inputs */}
      <input
        ref={fileInputRef}
        type="file"
        id="profile-photo-upload-input"
        accept="image/*,.heic,.HEIC,.jpg,.jpeg,.png,.webp"
        className="hidden"
        disabled={disabled || isUploading || isProcessing}
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        id="profile-photo-camera-input"
        accept="image/*,.heic,.HEIC,.jpg,.jpeg,.png,.webp"
        capture="user"
        className="hidden"
        disabled={disabled || isUploading || isProcessing}
        onChange={handleFileChange}
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* COMPREHENSIVE CAMERA MODAL (CROSS-PLATFORM: LAPTOPS, MAC, IOS, ANDROID) */}
      {isCameraModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Capture Profile Photo"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950/95 backdrop-blur-md p-3 sm:p-6 text-white animate-in fade-in duration-200"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between max-w-xl w-full mx-auto pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Take Profile Photo / Selfie
                </h3>
                <p className="text-[11px] text-slate-400">
                  {capturedPreview
                    ? 'Review your photo before attaching'
                    : cameraError
                    ? 'Camera Notice'
                    : 'Align your face in the center'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Camera Switcher Button (if multiple cameras available) */}
              {videoDevices.length > 1 && !capturedPreview && !cameraError && (
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  title="Switch Camera (Front / Rear / USB)"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/30 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Switch</span>
                </button>
              )}

              <button
                type="button"
                onClick={stopCamera}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/30 text-white text-xs font-semibold transition cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Modal Viewfinder / Preview / Error Center Window */}
          <div className="relative flex-1 flex items-center justify-center py-2 max-w-xl w-full mx-auto overflow-hidden">
            <div className="relative w-full max-h-[62vh] aspect-3/4 sm:aspect-4/3 rounded-3xl overflow-hidden border-2 border-white/20 bg-slate-900 shadow-2xl flex items-center justify-center">
              {/* State A: Starting Camera Loader */}
              {isStartingCamera && (
                <div className="flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
                  <p className="text-sm font-bold text-white">Starting camera...</p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Please allow browser camera permissions if prompted in your URL bar.
                  </p>
                </div>
              )}

              {/* State B: Camera Error with Friendly Guidance & Direct Upload Fallback */}
              {!isStartingCamera && cameraError && (
                <div className="flex flex-col items-center justify-center text-center p-6 sm:p-8 space-y-4 max-w-md">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-base font-bold text-white">{cameraError.title}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {cameraError.message}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full pt-2">
                    <button
                      type="button"
                      onClick={() => startCamera()}
                      className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-bold transition shadow-md cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry Camera</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTriggerUploadFromModal}
                      className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/30 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo File</span>
                    </button>
                  </div>
                </div>
              )}

              {/* State C: Live Video Stream */}
              {!isStartingCamera && !cameraError && !capturedPreview && (
                <div className="relative w-full h-full bg-black flex items-center justify-center">
                  <video
                    ref={(el) => {
                      (videoRef as any).current = el;
                      if (el && cameraStream && el.srcObject !== cameraStream) {
                        attachStreamToVideo(cameraStream);
                      }
                    }}
                    playsInline
                    autoPlay
                    muted
                    onLoadedMetadata={() => {
                      videoRef.current?.play().catch(() => {});
                      setIsVideoPlaying(true);
                    }}
                    className={`w-full h-full object-cover ${
                      isFrontFacing ? '-scale-x-100' : ''
                    }`}
                  />

                  {/* Face Guide Oval Overlay */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-48 h-60 sm:w-56 sm:h-72 rounded-[50%] border-2 border-dashed border-white/40 shadow-inner flex flex-col items-center justify-between p-3">
                      <span className="text-[10px] font-semibold text-white/70 bg-black/40 px-2 py-0.5 rounded-full mt-2">
                        Head Top
                      </span>
                      <span className="text-[10px] font-semibold text-white/70 bg-black/40 px-2 py-0.5 rounded-full mb-2">
                        Chin
                      </span>
                    </div>
                  </div>

                  {/* Live Status Badge */}
                  <div className="absolute top-3 left-3 bg-emerald-600/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    <span>{isVideoPlaying ? 'Live Camera' : 'Initializing...'}</span>
                  </div>

                  {/* Device Name Tip */}
                  <div className="absolute bottom-3 inset-x-0 text-center pointer-events-none">
                    <span className="text-[11px] text-white/80 bg-black/50 backdrop-blur-xs px-3 py-1 rounded-full font-medium">
                      Look directly at the camera
                    </span>
                  </div>
                </div>
              )}

              {/* State D: Captured Freeze-Frame Preview */}
              {!isStartingCamera && capturedPreview && (
                <div className="relative w-full h-full bg-black flex items-center justify-center">
                  <img
                    src={capturedPreview}
                    alt="Captured selfie preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-emerald-600/90 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Photo Captured</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Modal Bottom Controls */}
          <div className="max-w-xl w-full mx-auto pt-2 pb-3 flex flex-col items-center">
            {!cameraError && !capturedPreview && (
              <div className="flex flex-col items-center gap-2">
                {/* Large shutter capture button */}
                <button
                  type="button"
                  id="capture-live-photo-btn"
                  onClick={snapPhoto}
                  disabled={isStartingCamera}
                  title="Capture Photo"
                  className="group relative flex items-center justify-center w-20 h-20 rounded-full border-4 border-white p-1 hover:scale-105 active:scale-95 transition-all shadow-xl cursor-pointer disabled:opacity-50"
                >
                  <div className="w-full h-full rounded-full bg-white group-hover:bg-blue-100 group-active:bg-slate-300 transition-colors flex items-center justify-center">
                    <Camera className="w-7 h-7 text-blue-600" />
                  </div>
                </button>
                <span className="text-xs font-medium text-slate-300">
                  Click to capture selfie
                </span>
              </div>
            )}

            {capturedPreview && (
              <div className="w-full flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRetakeSnapshot}
                  className="flex-1 max-w-[160px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/30 text-white font-semibold text-sm transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake</span>
                </button>

                <button
                  type="button"
                  id="attach-captured-photo-btn"
                  onClick={handleConfirmCapturedPhoto}
                  className="flex-1 max-w-[200px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold text-sm shadow-lg transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Attach Photo</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Photo Preview Card inside form (when photo attached) */}
      {previewUrl && (
        <div className="relative flex items-center gap-4 p-3.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
            <img
              src={previewUrl}
              alt="Candidate Profile"
              className="w-full h-full object-cover"
            />
            {(isUploading || isProcessing) && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white text-xs gap-1">
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>{isProcessing ? 'Optimizing photo...' : labels.uploading}</span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full w-fit">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
              <span>Photo Attached</span>
            </div>
            <p className="text-xs text-slate-500">
              Your profile selfie is ready. You can retake or change if needed.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                id="photo-retake-btn"
                disabled={disabled || isUploading || isProcessing}
                onClick={openCameraModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition disabled:opacity-50 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-slate-600" />
                <span>Retake Photo</span>
              </button>
              <button
                type="button"
                id="photo-remove-btn"
                disabled={disabled || isUploading || isProcessing}
                onClick={handleRemove}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>{labels.remove}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optimizing Progress Indicator (when processing without preview) */}
      {isProcessing && !previewUrl && (
        <div className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold animate-pulse">
          <RefreshCw className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
          <span>Optimizing photo for fast upload... Please wait.</span>
        </div>
      )}

      {/* Initial Action Buttons (when no photo attached) */}
      {!previewUrl && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            id="open-camera-btn"
            disabled={disabled || isUploading || isProcessing}
            onClick={openCameraModal}
            className="flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold text-sm transition-all focus:outline-hidden focus:ring-4 focus:ring-blue-500/20 disabled:opacity-50 shadow-md shadow-blue-500/20 active:scale-[0.98] cursor-pointer min-h-[48px]"
          >
            <Camera className="w-4 h-4 text-white" />
            <span>{labels.take_photo}</span>
          </button>

          <button
            type="button"
            id="open-file-upload-btn"
            disabled={disabled || isUploading || isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-700 font-bold text-sm transition-all focus:outline-hidden focus:ring-4 focus:ring-slate-400/20 disabled:opacity-50 shadow-2xs active:scale-[0.98] cursor-pointer min-h-[48px]"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            <span>{labels.upload_file}</span>
          </button>
        </div>
      )}

      {/* Error Messages */}
      {(uploadError || fieldError) && (
        <div
          className="flex items-center gap-1.5 text-xs font-medium text-rose-600 mt-1"
          role="alert"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{String(uploadError || fieldError)}</span>
        </div>
      )}
    </div>
  );
};
