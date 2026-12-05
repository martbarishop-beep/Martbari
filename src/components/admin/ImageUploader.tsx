import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Loader2,
  RotateCcw,
  Star,
  UploadCloud,
  X,
} from 'lucide-react';
import { uploadToStorage } from '../../lib/imageCompression';
import { isTransientImageUrl } from '../../lib/imageUrls';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../lib/utils';
import { ProductImage } from '../ProductImage';

export interface ImageUploaderProps {
  value?: string | string[];
  images?: string[];
  onChange: (urls: any) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  multiple?: boolean;
  maxImages?: number;
  bucket?: 'product-images' | 'site-assets' | 'category-images' | string;
  label?: string;
  helperText?: string;
  compact?: boolean;
  className?: string;
}

interface UploadQueueItem {
  id: string;
  file: File;
  name: string;
  previewUrl: string;
  stage: 'pending' | 'compressing' | 'uploading' | 'done' | 'error';
  percent: number;
  error?: string;
}

function resolveBucket(name?: string): 'product-images' | 'site-assets' | 'category-images' {
  if (!name) return 'product-images';
  if (name === 'product-images' || name === 'products') return 'product-images';
  if (name === 'category-images' || name === 'categories') return 'category-images';
  return 'site-assets';
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  value,
  images,
  onChange,
  onUploadingChange,
  multiple,
  maxImages,
  bucket = 'product-images',
  label,
  helperText,
  compact = false,
  className,
}) => {
  const { at } = useAdminLanguage();
  const { showToast } = useToast();
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [dragThumbIdx, setDragThumbIdx] = useState<number | null>(null);
  const [dragOverThumbIdx, setDragOverThumbIdx] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const isMultiple = multiple ?? (maxImages !== undefined ? maxImages > 1 : false);
  const effectiveMax = maxImages ?? (isMultiple ? 20 : 1);
  const targetBucket = resolveBucket(bucket);

  const rawImages = images ?? value;
  const imagesList = Array.isArray(rawImages) ? rawImages : rawImages ? [rawImages] : [];

  // Keep latest imagesList ref so concurrent/sequential batch uploads never overwrite earlier items
  const latestImagesRef = useRef<string[]>(imagesList);
  useEffect(() => {
    latestImagesRef.current = imagesList;
  }, [imagesList]);

  // Revoke object URLs on unmount
  const previewUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // Ignore cleanup errors
        }
      });
      urls.clear();
    };
  }, []);

  const [imageSizes, setImageSizes] = useState<Record<string, { originalSize: number; compressedSize: number }>>({});

  function formatBytes(bytes: number): string {
    if (!bytes || bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  const uploadSingleQueueItem = async (item: UploadQueueItem): Promise<boolean> => {
    setQueue((prev) =>
      prev.map((q) =>
        q.id === item.id ? { ...q, stage: 'compressing', percent: 15, error: undefined } : q,
      ),
    );

    try {
      const res = await uploadToStorage(item.file, targetBucket, undefined, (info) => {
        const mappedStage =
          info.stage === 'validating' || info.stage === 'compressing'
            ? 'compressing'
            : info.stage === 'uploading'
            ? 'uploading'
            : 'done';
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, stage: mappedStage, percent: info.percent } : q,
          ),
        );
      });

      const url = res.url?.trim() ?? '';
      if (!url || isTransientImageUrl(url) || !/^https?:\/\//i.test(url)) {
        throw new Error('Storage upload did not return a permanent public URL.');
      }
      setImageSizes((prev) => ({
        ...prev,
        [url]: { originalSize: res.originalSize, compressedSize: res.compressedSize },
      }));

      if (isMultiple) {
        const current = latestImagesRef.current;
        if (!effectiveMax || current.length < effectiveMax) {
          const next = [...current, url];
          latestImagesRef.current = next;
          onChange(next);
        }
      } else {
        latestImagesRef.current = [url];
        onChange(url);
      }

      // Remove finished item cleanly from active queue
      setQueue((prev) => prev.filter((q) => q.id !== item.id));
      try {
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current.delete(item.previewUrl);
      } catch {
        // Ignore cleanup errors
      }
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, stage: 'error', percent: 0, error: msg } : q)),
      );
      showToast({
        type: 'error',
        title: 'ছবি আপলোড ব্যর্থ হয়েছে',
        description: msg,
      });
      return false;
    }
  };

  const processFiles = async (incomingFiles: File[]) => {
    if (incomingFiles.length === 0) return;
    setGlobalError(null);

    let filesToQueue = incomingFiles;
    if (!isMultiple) {
      filesToQueue = [incomingFiles[0]];
    } else if (effectiveMax) {
      const remainingSlots = Math.max(0, effectiveMax - latestImagesRef.current.length);
      if (remainingSlots <= 0) {
        setGlobalError(at('uploader.maxLimitReached', { max: effectiveMax }));
        return;
      }
      if (filesToQueue.length > remainingSlots) {
        setGlobalError(at('uploader.maxLimitReached', { max: effectiveMax }));
        filesToQueue = filesToQueue.slice(0, remainingSlots);
      }
    }

    const newItems: UploadQueueItem[] = filesToQueue.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        previewUrl,
        stage: 'pending',
        percent: 5,
      };
    });

    setQueue((prev) => [...prev, ...newItems]);

    // Upload sequentially in a clean batch so order matches selection & errors isolate per item
    for (const item of newItems) {
      await uploadSingleQueueItem(item);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (fileInputRef.current) fileInputRef.current.value = '';
    await processFiles(files);
  };

  // Dropzone Drag & Drop handlers (strictly ignore internal thumbnail drag)
  const isExternalFileDrag = (e: React.DragEvent): boolean => {
    if (dragThumbIdx !== null) return false;
    return Array.from(e.dataTransfer?.types ?? []).includes('Files');
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDraggingFiles(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDraggingFiles) setIsDraggingFiles(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFiles(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingFiles(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    await processFiles(files);
  };

  const handleRemove = (idxToRemove: number) => {
    if (isMultiple) {
      onChange(imagesList.filter((_, idx) => idx !== idxToRemove));
    } else {
      onChange('');
    }
  };

  const handleSetMain = (idxToPromote: number) => {
    if (!isMultiple || idxToPromote <= 0 || idxToPromote >= imagesList.length) return;
    const next = [...imagesList];
    const [picked] = next.splice(idxToPromote, 1);
    next.unshift(picked);
    onChange(next);
  };

  const handleMoveImage = (fromIdx: number, toIdx: number) => {
    if (
      !isMultiple ||
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= imagesList.length ||
      toIdx >= imagesList.length
    ) {
      return;
    }
    const next = [...imagesList];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  };

  const dismissFailedItem = (item: UploadQueueItem) => {
    setQueue((prev) => prev.filter((q) => q.id !== item.id));
    try {
      URL.revokeObjectURL(item.previewUrl);
      previewUrlsRef.current.delete(item.previewUrl);
    } catch {
      // Ignore
    }
  };

  const activeUploads = queue.filter((q) => q.stage !== 'error');
  const hasActiveUploads = activeUploads.length > 0;
  const doneInBatch = activeUploads.filter((q) => q.stage === 'done').length;

  useEffect(() => {
    onUploadingChange?.(hasActiveUploads);
  }, [hasActiveUploads, onUploadingChange]);

  useEffect(() => {
    return () => {
      onUploadingChange?.(false);
    };
  }, [onUploadingChange]);

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-200">
            {label}
          </label>
          {isMultiple && imagesList.length > 0 && (
            <span className="text-[11px] font-semibold text-[#5B6577] dark:text-slate-400 tabular-nums">
              {at('uploader.countLabel', { count: imagesList.length })}
              {effectiveMax ? ` / ${effectiveMax}` : ''}
            </span>
          )}
        </div>
      )}

      {/* Drag & Drop / Click Select Area */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={(e) => void handleDrop(e)}
        className={cn(
          'flex flex-col items-center justify-center rounded-[12px] border-2 border-dashed text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]',
          compact ? 'p-4' : 'p-6',
          isDraggingFiles
            ? 'border-[#F47125] bg-[#F47125]/10 ring-4 ring-[#F47125]/15 dark:bg-[#F47125]/15'
            : 'border-[#17263E]/20 bg-[#F5F7FA] hover:border-[#F47125] hover:bg-[#F47125]/5 dark:border-[#23334F] dark:bg-[#0E1729] dark:hover:border-[#F47125] dark:hover:bg-[#F47125]/10',
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/avif"
          multiple={isMultiple}
          onChange={handleFileSelect}
          className="hidden"
        />

        {hasActiveUploads ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-[#F47125]" />
            <p className="text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
              {activeUploads.length > 1
                ? at('uploader.uploadingCount', {
                    done: doneInBatch + 1,
                    total: activeUploads.length,
                  })
                : at('uploader.compressing')}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={cn(
                'inline-flex items-center justify-center rounded-full shadow-sm transition-transform',
                compact ? 'h-8 w-8' : 'h-10 w-10',
                isDraggingFiles
                  ? 'scale-110 bg-[#F47125] text-white'
                  : 'bg-white text-[#F47125] dark:bg-[#131E33]',
              )}
            >
              <UploadCloud className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
            </div>
            <p className="text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
              {isDraggingFiles ? at('uploader.dropHere') : at('uploader.clickOrDrag')}
            </p>
          </div>
        )}
      </div>

      {globalError && (
        <p className="mt-1.5 text-xs font-semibold text-[#DC2626] dark:text-rose-400">{globalError}</p>
      )}

      {/* Active Queue & Per-File Errors / Progress */}
      {queue.length > 0 && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {queue.map((item) => {
            const isFailed = item.stage === 'error';
            return (
              <div
                key={item.id}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-2.5 text-xs',
                  isFailed
                    ? 'border-[#DC2626]/40 bg-red-50/60 dark:border-rose-500/40 dark:bg-rose-950/25'
                    : 'border-[#E1E4EA] bg-white dark:border-[#23334F] dark:bg-[#0E1729]',
                )}
              >
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="h-11 w-11 shrink-0 rounded-lg object-cover border border-[#17263E]/10"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate font-semibold text-[#0F1A2C] dark:text-slate-100">
                    {item.name}
                  </p>
                  {isFailed ? (
                    <div className="space-y-1.5">
                      <p className="flex items-start gap-1 text-[11px] font-medium text-[#DC2626] dark:text-rose-400 break-words leading-tight">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span className="break-words leading-snug">{item.error || at('uploader.failedLabel')}</span>
                      </p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => void uploadSingleQueueItem(item)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          {at('uploader.retry')}
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissFailedItem(item)}
                          className="text-[11px] font-semibold text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {at('uploader.dismiss')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#5B6577] dark:text-slate-400">
                        <span>
                          {item.stage === 'uploading'
                            ? at('uploader.stageUploading')
                            : at('uploader.stageCompressing')}
                        </span>
                        <span className="font-mono tabular-nums">{item.percent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-[#1E2E4A]">
                        <div
                          className="h-full rounded-full bg-[#F47125] transition-all duration-200"
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Uploaded Image Thumbnails Grid */}
      {imagesList.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
            {imagesList.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                draggable={isMultiple && imagesList.length > 1}
                onDragStart={() => {
                  if (!isMultiple) return;
                  setDragThumbIdx(idx);
                }}
                onDragOver={(e) => {
                  if (dragThumbIdx === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverThumbIdx !== idx) setDragOverThumbIdx(idx);
                }}
                onDragLeave={() => {
                  if (dragOverThumbIdx === idx) setDragOverThumbIdx(null);
                }}
                onDrop={(e) => {
                  if (dragThumbIdx === null) return;
                  e.preventDefault();
                  e.stopPropagation();
                  handleMoveImage(dragThumbIdx, idx);
                  setDragThumbIdx(null);
                  setDragOverThumbIdx(null);
                }}
                onDragEnd={() => {
                  setDragThumbIdx(null);
                  setDragOverThumbIdx(null);
                }}
                className={cn(
                  'group relative flex flex-col overflow-hidden rounded-[10px] border bg-white shadow-sm transition-all dark:bg-[#0E1729]',
                  idx === 0 && isMultiple
                    ? 'border-[#F47125] ring-2 ring-[#F47125]/25'
                    : 'border-[#17263E]/15 dark:border-[#23334F]',
                  dragThumbIdx === idx && 'opacity-45 scale-95',
                  dragOverThumbIdx === idx &&
                    dragThumbIdx !== idx &&
                    'ring-2 ring-[#17263E] dark:ring-slate-300',
                )}
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#F5F7FA] dark:bg-[#131E33]">
                  <ProductImage src={url} alt={`Upload ${idx + 1}`} aspectClassName="aspect-square" />

                  {/* Top-left Main Badge or Drag Handle */}
                  {idx === 0 && isMultiple ? (
                    <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-[#F47125] px-1.5 py-0.5 text-[9px] font-bold text-white uppercase shadow-xs">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      {at('uploader.main')}
                    </span>
                  ) : (
                    isMultiple &&
                    imagesList.length > 1 && (
                      <span
                        title={at('uploader.dragReorderHint')}
                        className="absolute left-1 top-1 hidden sm:inline-flex h-5 w-5 items-center justify-center rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
                      >
                        <GripVertical className="h-3 w-3" />
                      </span>
                    )
                  )}

                  {/* Top-right Delete Button */}
                  <button
                    type="button"
                    aria-label={at('uploader.removeImage')}
                    title={at('uploader.removeImage')}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemove(idx);
                    }}
                    className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#DC2626] shadow-sm hover:bg-[#DC2626] hover:text-white dark:bg-[#131E33]/95 dark:text-rose-400 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {imageSizes[url] && (
                  <div className="px-1 py-0.5 text-center bg-emerald-50 dark:bg-emerald-950/30 border-t border-emerald-100 dark:border-emerald-900/40">
                    <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {at('uploader.sizeBadge', {
                        orig: formatBytes(imageSizes[url].originalSize),
                        comp: formatBytes(imageSizes[url].compressedSize),
                      })}
                    </span>
                  </div>
                )}

                {/* Bottom Action Strip: Mobile-friendly Reorder + Set as Main */}
                {isMultiple && imagesList.length > 1 && (
                  <div className="flex items-center justify-between gap-0.5 border-t border-[#17263E]/10 bg-[#F8FAFC] px-1 py-1 dark:border-[#23334F] dark:bg-[#131E33]">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={at('uploader.moveEarlier')}
                      title={at('uploader.moveEarlier')}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveImage(idx, idx - 1);
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-[#5B6577] hover:bg-white hover:text-[#0F1A2C] disabled:opacity-30 dark:text-slate-300 dark:hover:bg-[#1E2E4A] cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>

                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetMain(idx);
                        }}
                        title={at('uploader.makeMain')}
                        className="flex-1 truncate rounded px-1 py-1 text-[10px] font-bold text-[#F47125] hover:bg-[#F47125]/10 cursor-pointer"
                      >
                        {at('uploader.makeMain')}
                      </button>
                    ) : (
                      <span className="flex-1 text-center text-[10px] font-bold text-[#16A34A] dark:text-emerald-400">
                        #{idx + 1}
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={idx === imagesList.length - 1}
                      aria-label={at('uploader.moveLater')}
                      title={at('uploader.moveLater')}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveImage(idx, idx + 1);
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-[#5B6577] hover:bg-white hover:text-[#0F1A2C] disabled:opacity-30 dark:text-slate-300 dark:hover:bg-[#1E2E4A] cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
