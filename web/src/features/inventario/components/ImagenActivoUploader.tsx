// web/src/features/inventario/components/ImagenActivoUploader.tsx
import { useRef, useState, useCallback, useEffect } from 'react';
import { Camera, Loader2, Trash2, ImageOff, ZoomIn, Upload, AlertCircle } from 'lucide-react';
import { useActivoImagen } from '../hooks/useActivoImagen';
import { Lightbox } from '../../../components/ui/Lightbox';
import { toast } from 'sonner';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const CONFIG_ARCHIVO = {
    LIMITE_MB: 5,
    LIMITE_BYTES: 5 * 1024 * 1024,
    TIPOS_ACEPTADOS: ['image/jpeg', 'image/png', 'image/webp'] as const,
};

type TipoImagenAceptado = (typeof CONFIG_ARCHIVO.TIPOS_ACEPTADOS)[number];

const esTipoAceptado = (tipo: string): tipo is TipoImagenAceptado =>
    CONFIG_ARCHIVO.TIPOS_ACEPTADOS.some((t) => t === tipo);

const validarArchivo = (file: File): string | null => {
    if (file.size > CONFIG_ARCHIVO.LIMITE_BYTES) {
        return `La imagen no puede superar los ${CONFIG_ARCHIVO.LIMITE_MB} MB.`;
    }
    if (!esTipoAceptado(file.type)) {
        return 'Solo se permiten imágenes JPG, PNG o WebP.';
    }
    return null;
};

interface Props {
    activoId: string;
    imagenUrl: string | null;
    soloLectura?: boolean;
}

export const ImagenActivoUploader = ({ activoId, imagenUrl, soloLectura = false }: Props) => {
    const { subir, eliminar, isPending } = useActivoImagen(activoId);

    const inputRef = useRef<HTMLInputElement>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    const previewRef = useRef<string | null>(null); // trackea el blob URL vivo para poder revocarlo

    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);

    const imagenMostrar = preview ?? (imagenUrl ? `${API_BASE}${imagenUrl}` : null);

    // Revoca cualquier blob URL viva cuando el componente se desmonta —
    // evita fuga de memoria si el usuario navega fuera con un preview activo.
    useEffect(() => {
        return () => {
            if (previewRef.current) URL.revokeObjectURL(previewRef.current);
        };
    }, []);

    const setPreviewSeguro = useCallback((url: string | null) => {
        if (previewRef.current) URL.revokeObjectURL(previewRef.current); // libera el anterior antes de reemplazarlo
        previewRef.current = url;
        setPreview(url);
    }, []);

    const procesarArchivo = useCallback((file: File) => {
        const errorValidacion = validarArchivo(file);
        if (errorValidacion) {
            setError(errorValidacion);
            return;
        }

        setError(null);
        setPreviewSeguro(URL.createObjectURL(file));

        subir.mutate(file, {
            onSuccess: () => {
                setPreviewSeguro(null);
                toast.success('Imagen actualizada');
            },
            onError: (e) => { setError(e.message); },
        });
    }, [subir, setPreviewSeguro]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) procesarArchivo(file);
        e.target.value = '';
    };

    const handleEliminar = (e: React.MouseEvent) => {
        e.stopPropagation();
        setError(null);
        eliminar.mutate(undefined, {
            onSuccess: () => {
                setPreviewSeguro(null);
                toast.success('Imagen eliminada');
            },
            onError: (err) => { setError(err.message); },
        });
    };

    const abrirSelector = useCallback(() => {
        if (!soloLectura) inputRef.current?.click();
    }, [soloLectura]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if ((e.key === 'Enter' || e.key === ' ') && !soloLectura && !imagenMostrar) {
            e.preventDefault();
            abrirSelector();
        }
    };

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!soloLectura) setIsDragging(true);
    }, [soloLectura]);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!dropZoneRef.current?.contains(e.relatedTarget as Node)) setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (soloLectura) return;
        if (e.dataTransfer.files.length === 0) return;
        procesarArchivo(e.dataTransfer.files[0]);
    }, [soloLectura, procesarArchivo]);

    return (
        <>
            <div className="space-y-2">
                <div
                    ref={dropZoneRef}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => { if (!imagenMostrar) abrirSelector(); }}
                    onKeyDown={handleKeyDown}
                    tabIndex={!soloLectura && !imagenMostrar ? 0 : undefined}
                    role={!soloLectura && !imagenMostrar ? 'button' : undefined}
                    aria-label={!soloLectura && !imagenMostrar ? 'Subir imagen del equipo' : undefined}
                    className={`
                        relative w-full rounded-xl overflow-hidden border-2 transition-all duration-300 ease-out
                        focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2
                        ${imagenMostrar ? 'border-ui-border aspect-video bg-surface-muted'
                            : isDragging ? 'border-brand-primary bg-brand-primary/5 border-dashed aspect-video shadow-inner'
                                : 'border-dashed border-ui-border bg-surface-muted aspect-video hover:bg-surface-hover'}
                        ${!soloLectura && !imagenMostrar ? 'cursor-pointer group' : ''}
                    `}
                >
                    {isPending && (
                        <div className="absolute inset-0 z-20 bg-surface-main/80 flex items-center justify-center backdrop-blur-sm animate-fadeIn">
                            <div className="flex flex-col items-center gap-2">
                                <Loader2 className="h-7 w-7 text-brand-primary animate-spin" />
                                <p className="text-sm text-text-muted font-medium tracking-tight">
                                    {subir.isPending ? 'Subiendo imagen...' : 'Eliminando...'}
                                </p>
                            </div>
                        </div>
                    )}

                    {imagenMostrar ? (
                        <>
                            <img src={imagenMostrar} alt="Imagen del activo" className="w-full h-full object-contain" draggable={false} />

                            <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4">
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setIsLightboxOpen(true); }}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-lg text-xs font-medium text-white transition-all duration-200 hover:scale-105"
                                    >
                                        <ZoomIn className="h-4 w-4" /> Ampliar
                                    </button>
                                </div>

                                {!soloLectura && (
                                    <div className="flex items-center justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); abrirSelector(); }}
                                            disabled={isPending}
                                            className="flex items-center gap-1.5 px-4 py-2.5 bg-white/90 hover:bg-white text-gray-900 rounded-lg text-sm font-semibold shadow-lg disabled:opacity-50 transition-all duration-200 hover:scale-105"
                                        >
                                            <Camera className="h-4 w-4" /> Cambiar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleEliminar}
                                            disabled={isPending}
                                            className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded-lg text-sm font-semibold shadow-lg disabled:opacity-50 transition-all duration-200 hover:scale-105"
                                        >
                                            <Trash2 className="h-4 w-4" /> Eliminar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                            {soloLectura ? (
                                <>
                                    <ImageOff className="h-12 w-12 text-text-placeholder" strokeWidth={1.5} />
                                    <p className="text-sm font-medium text-text-muted">Sin imagen registrada</p>
                                </>
                            ) : (
                                <>
                                    <div className={`h-16 w-16 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-sm ${isDragging ? 'bg-brand-primary/10 text-brand-primary scale-110' : 'bg-surface-main text-text-muted group-hover:bg-brand-primary/5 group-hover:text-brand-primary'}`}>
                                        <Upload className="h-7 w-7" strokeWidth={1.5} />
                                    </div>
                                    <div>
                                        <p className={`text-base font-semibold transition-colors duration-300 ${isDragging ? 'text-brand-primary' : 'text-text-main group-hover:text-brand-primary'}`}>
                                            {isDragging ? 'Suelta la imagen aquí' : 'Haz clic o arrastra una imagen'}
                                        </p>
                                        <p className="text-xs text-text-muted mt-1.5 font-medium">
                                            Soporta JPG, PNG o WebP hasta {CONFIG_ARCHIVO.LIMITE_MB}MB
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {isDragging && <div className="absolute inset-0 rounded-xl border-2 border-brand-primary pointer-events-none" />}
                </div>

                <input
                    ref={inputRef}
                    type="file"
                    accept={CONFIG_ARCHIVO.TIPOS_ACEPTADOS.join(',')}
                    className="hidden"
                    onChange={handleInputChange}
                    aria-hidden
                />

                {error && (
                    <p className="text-sm text-rose-500 flex items-center gap-1.5 font-medium animate-fadeInScale">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
                    </p>
                )}
            </div>

            <Lightbox isOpen={isLightboxOpen} src={imagenMostrar} onClose={() => { setIsLightboxOpen(false); }} />
        </>
    );
};