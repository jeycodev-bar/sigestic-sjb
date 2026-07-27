// // web/src/features/inventario/components/ImagenActivoUploader.tsx
// import { useRef, useState } from 'react';
// import { Camera, Loader2, Trash2, ImageOff } from 'lucide-react';
// import { useMutation, useQueryClient } from '@tanstack/react-query';
// import { api } from '../../../config/axios';
// import { INVENTARIO_KEY } from '../hooks/useInventario';

// interface Props {
//     activoId: string;
//     imagenUrl: string | null;
//     soloLectura?: boolean;
// }

// const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// export const ImagenActivoUploader = ({
//     activoId,
//     imagenUrl,
//     soloLectura = false,
// }: Props) => {
//     const queryClient = useQueryClient();
//     const inputRef = useRef<HTMLInputElement>(null);
//     const [preview, setPreview] = useState<string | null>(null);
//     const [error, setError] = useState<string | null>(null);

//     const invalidar = () => {
//         queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY, 'detalle', activoId] });
//         queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
//     };

//     const subir = useMutation({
//         mutationFn: async (file: File) => {
//             const form = new FormData();
//             form.append('imagen', file);
//             const r = await api.post(
//                 `/activos/${activoId}/imagen`,
//                 form,
//                 { headers: { 'Content-Type': 'multipart/form-data' } }
//             );
//             return r.data;
//         },
//         onSuccess: () => { setPreview(null); invalidar(); },
//         onError: (e: Error) => setError(e.message),
//     });

//     const eliminar = useMutation({
//         mutationFn: () => api.delete(`/activos/${activoId}/imagen`),
//         onSuccess: () => { setPreview(null); invalidar(); },
//         onError: (e: Error) => setError(e.message),
//     });

//     const handleSeleccionar = (e: React.ChangeEvent<HTMLInputElement>) => {
//         const file = e.target.files?.[0];
//         if (!file) return;

//         // Validación en cliente antes de subir
//         if (file.size > 5 * 1024 * 1024) {
//             setError('La imagen no puede superar los 5 MB');
//             return;
//         }
//         if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
//             setError('Solo se permiten imágenes JPG, PNG o WebP');
//             return;
//         }

//         setError(null);
//         // Preview local inmediato — mejor UX
//         const url = URL.createObjectURL(file);
//         setPreview(url);
//         subir.mutate(file);
//     };

//     const imagenMostrar = preview ?? (imagenUrl ? `${API_BASE}${imagenUrl}` : null);
//     const isPending = subir.isPending || eliminar.isPending;

//     return (
//         <div className="space-y-2">
//             {/* Imagen o placeholder */}
//             <div
//                 className={`
//                     relative w-full aspect-video rounded-xl overflow-hidden border-2
//                     bg-gray-50 flex items-center justify-center
//                     ${imagenMostrar ? 'border-gray-200' : 'border-dashed border-gray-300'}
//                     ${!soloLectura && !imagenMostrar ? 'cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors group' : ''}
//                 `}
//                 onClick={() => {
//                     if (!soloLectura && !imagenMostrar) inputRef.current?.click();
//                 }}
//             >
//                 {isPending && (
//                     <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
//                         <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
//                     </div>
//                 )}

//                 {imagenMostrar ? (
//                     <>
//                         <img
//                             src={imagenMostrar}
//                             alt="Imagen del activo"
//                             className="w-full h-full object-contain"
//                         />
//                         {/* Overlay de acciones al hover */}
//                         {!soloLectura && (
//                             <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
//                                 <button
//                                     type="button"
//                                     onClick={(e) => {
//                                         e.stopPropagation();
//                                         inputRef.current?.click();
//                                     }}
//                                     disabled={isPending}
//                                     className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-gray-800 rounded-md text-xs font-medium hover:bg-gray-100 transition-colors"
//                                 >
//                                     <Camera className="h-3.5 w-3.5" />
//                                     Cambiar
//                                 </button>
//                                 <button
//                                     type="button"
//                                     onClick={(e) => {
//                                         e.stopPropagation();
//                                         setError(null);
//                                         eliminar.mutate();
//                                     }}
//                                     disabled={isPending}
//                                     className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded-md text-xs font-medium hover:bg-red-700 transition-colors"
//                                 >
//                                     <Trash2 className="h-3.5 w-3.5" />
//                                     Eliminar
//                                 </button>
//                             </div>
//                         )}
//                     </>
//                 ) : (
//                     <div className="flex flex-col items-center gap-2 p-6 text-center">
//                         <ImageOff className="h-10 w-10 text-gray-300 group-hover:text-blue-400 transition-colors" />
//                         {!soloLectura && (
//                             <>
//                                 <p className="text-sm font-medium text-gray-400 group-hover:text-blue-500 transition-colors">
//                                     Haz clic para subir una imagen
//                                 </p>
//                                 <p className="text-xs text-gray-300">
//                                     JPG, PNG o WebP · máx. 5 MB
//                                 </p>
//                             </>
//                         )}
//                         {soloLectura && (
//                             <p className="text-sm text-gray-400">Sin imagen registrada</p>
//                         )}
//                     </div>
//                 )}
//             </div>

//             {/* Input oculto */}
//             <input
//                 ref={inputRef}
//                 type="file"
//                 accept="image/jpeg,image/png,image/webp"
//                 className="hidden"
//                 onChange={handleSeleccionar}
//             />

//             {/* Error */}
//             {error && (
//                 <p className="text-xs text-red-500 flex items-center gap-1.5">
//                     <span className="font-medium">Error:</span> {error}
//                 </p>
//             )}

//             {/* Botón explícito de subir si no hay imagen */}
//             {!soloLectura && !imagenMostrar && (
//                 <button
//                     type="button"
//                     onClick={() => inputRef.current?.click()}
//                     disabled={isPending}
//                     className="w-full flex items-center justify-center gap-2 py-2 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50"
//                 >
//                     <Camera className="h-4 w-4" />
//                     Subir imagen del equipo
//                 </button>
//             )}
//         </div>
//     );
// };















import { useRef, useState, useCallback } from 'react';
import {
    Camera, Loader2, Trash2, ImageOff,
    ZoomIn, X, Upload,
} from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../config/axios';
import { INVENTARIO_KEY } from '../hooks/useInventario';

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
    activoId: string;
    imagenUrl: string | null;
    soloLectura?: boolean;
}

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

const TIPOS_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp'];
const LIMITE_BYTES = 5 * 1024 * 1024; // 5 MB

// ── Componente principal ──────────────────────────────────────────────────────
export const ImagenActivoUploader = ({
    activoId,
    imagenUrl,
    soloLectura = false,
}: Props) => {
    const queryClient = useQueryClient();
    const inputRef = useRef<HTMLInputElement>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);

    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [lightbox, setLightbox] = useState(false);

    // ── Invalidación de caché ─────────────────────────────────────────────────
    const invalidar = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY, 'detalle', activoId] });
        queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
    }, [queryClient, activoId]);

    // ── Mutaciones ────────────────────────────────────────────────────────────
    const subir = useMutation({
        mutationFn: async (file: File) => {
            const form = new FormData();
            form.append('imagen', file);
            return api.post(
                `/activos/${activoId}/imagen`,
                form,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );
        },
        onSuccess: () => { setPreview(null); invalidar(); },
        onError: (e: Error) => setError(e.message),
    });

    const eliminar = useMutation({
        mutationFn: () => api.delete(`/activos/${activoId}/imagen`),
        onSuccess: () => { setPreview(null); invalidar(); },
        onError: (e: Error) => setError(e.message),
    });

    // ── Validación y dispatch de subida ───────────────────────────────────────
    const procesarArchivo = useCallback((file: File) => {
        setError(null);
        if (file.size > LIMITE_BYTES) {
            setError('La imagen no puede superar los 5 MB.');
            return;
        }
        if (!TIPOS_ACEPTADOS.includes(file.type)) {
            setError('Solo se permiten imágenes JPG, PNG o WebP.');
            return;
        }
        setPreview(URL.createObjectURL(file));
        subir.mutate(file);
    }, [subir]);

    // ── Handlers de input ─────────────────────────────────────────────────────
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) procesarArchivo(file);
        // Resetear el input para permitir seleccionar el mismo archivo
        e.target.value = '';
    };

    // ── Handlers de Drag & Drop ───────────────────────────────────────────────
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!soloLectura) setIsDragging(true);
    }, [soloLectura]);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        // Solo desactivar si el cursor salió del contenedor completo
        if (!dropZoneRef.current?.contains(e.relatedTarget as Node)) {
            setIsDragging(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (soloLectura) return;
        const file = e.dataTransfer.files[0];
        if (file) procesarArchivo(file);
    }, [soloLectura, procesarArchivo]);

    // ── Estado derivado ───────────────────────────────────────────────────────
    const imagenMostrar = preview ?? (imagenUrl ? `${API_BASE}${imagenUrl}` : null);
    const isPending = subir.isPending || eliminar.isPending;

    return (
        <>
            <div className="space-y-2">

                {/* ── Zona principal ─────────────────────────────────────── */}
                <div
                    ref={dropZoneRef}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`
                        relative w-full rounded-xl overflow-hidden
                        border-2 transition-all duration-200
                        ${imagenMostrar
                            ? 'border-gray-200 aspect-video bg-gray-50'
                            : isDragging
                                ? 'border-blue-400 bg-blue-50 border-dashed aspect-video'
                                : 'border-dashed border-gray-300 bg-gray-50 aspect-video'
                        }
                        ${!soloLectura && !imagenMostrar
                            ? 'cursor-pointer hover:border-blue-400 hover:bg-blue-50/60 group'
                            : ''
                        }
                    `}
                    onClick={() => {
                        if (!soloLectura && !imagenMostrar) inputRef.current?.click();
                    }}
                    role={!soloLectura && !imagenMostrar ? 'button' : undefined}
                    aria-label={!soloLectura && !imagenMostrar ? 'Subir imagen del equipo' : undefined}
                >
                    {/* Spinner de carga — capa superior */}
                    {isPending && (
                        <div className="absolute inset-0 z-20 bg-white/80 flex items-center justify-center backdrop-blur-sm">
                            <div className="flex flex-col items-center gap-2">
                                <Loader2 className="h-7 w-7 text-blue-600 animate-spin" />
                                <p className="text-xs text-gray-500 font-medium">
                                    {subir.isPending ? 'Subiendo...' : 'Eliminando...'}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ── Con imagen ─────────────────────────────────────── */}
                    {imagenMostrar ? (
                        <>
                            <img
                                src={imagenMostrar}
                                alt="Imagen del activo"
                                className="w-full h-full object-contain"
                                draggable={false}
                            />

                            {/* Overlay de acciones — transición suave */}
                            <div className="
                                absolute inset-0 z-10
                                bg-gradient-to-t from-black/60 via-black/20 to-transparent
                                opacity-0 hover:opacity-100
                                transition-opacity duration-250
                                flex flex-col justify-between p-3
                            ">
                                {/* Botón de zoom — esquina superior derecha */}
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setLightbox(true);
                                        }}
                                        className="
                                            flex items-center gap-1.5 px-2.5 py-1.5
                                            bg-white/20 hover:bg-white/40
                                            backdrop-blur-sm text-white
                                            rounded-lg text-xs font-medium
                                            transition-colors duration-150
                                            border border-white/20
                                        "
                                        title="Ver en pantalla completa"
                                    >
                                        <ZoomIn className="h-3.5 w-3.5" />
                                        Ampliar
                                    </button>
                                </div>

                                {/* Acciones de edición — parte inferior */}
                                {!soloLectura && (
                                    <div className="flex items-center justify-center gap-2">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                inputRef.current?.click();
                                            }}
                                            disabled={isPending}
                                            className="
                                                flex items-center gap-1.5 px-3.5 py-2
                                                bg-white text-gray-800 rounded-lg
                                                text-xs font-semibold shadow-sm
                                                hover:bg-gray-100 active:bg-gray-200
                                                disabled:opacity-50
                                                transition-colors duration-150
                                            "
                                        >
                                            <Camera className="h-3.5 w-3.5" />
                                            Cambiar imagen
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setError(null);
                                                eliminar.mutate();
                                            }}
                                            disabled={isPending}
                                            className="
                                                flex items-center gap-1.5 px-3.5 py-2
                                                bg-red-600 text-white rounded-lg
                                                text-xs font-semibold shadow-sm
                                                hover:bg-red-700 active:bg-red-800
                                                disabled:opacity-50
                                                transition-colors duration-150
                                            "
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Eliminar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        /* ── Sin imagen — zona unificada de carga ─────────── */
                        <div className="
                            absolute inset-0 flex flex-col items-center
                            justify-center gap-3 p-6 text-center
                        ">
                            {soloLectura ? (
                                <>
                                    <ImageOff className="h-10 w-10 text-gray-300" />
                                    <p className="text-sm text-gray-400">
                                        Sin imagen registrada
                                    </p>
                                </>
                            ) : (
                                <>
                                    {/* Ícono contextual según estado */}
                                    <div className={`
                                        h-14 w-14 rounded-full flex items-center justify-center
                                        transition-colors duration-200
                                        ${isDragging
                                            ? 'bg-blue-100 text-blue-500'
                                            : 'bg-gray-100 text-gray-400 group-hover:bg-blue-100 group-hover:text-blue-500'
                                        }
                                    `}>
                                        <Upload className="h-6 w-6" />
                                    </div>

                                    <div>
                                        <p className={`
                                            text-sm font-semibold transition-colors duration-200
                                            ${isDragging
                                                ? 'text-blue-600'
                                                : 'text-gray-600 group-hover:text-blue-600'
                                            }
                                        `}>
                                            {isDragging
                                                ? 'Suelta para subir'
                                                : 'Arrastra una imagen o haz clic aquí'
                                            }
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            JPG, PNG o WebP · Máx. 5 MB
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* Borde animado cuando hay drag activo */}
                    {isDragging && (
                        <div className="absolute inset-0 rounded-xl border-2 border-blue-400 pointer-events-none" />
                    )}
                </div>

                {/* Input oculto */}
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleInputChange}
                    aria-hidden
                />

                {/* Mensaje de error */}
                {error && (
                    <p className="text-xs text-red-500 flex items-center gap-1.5 px-1">
                        <span className="font-semibold">Error:</span> {error}
                    </p>
                )}
            </div>

            {/* ── Lightbox ──────────────────────────────────────────────── */}
            {lightbox && imagenMostrar && (
                <div
                    className="
                        fixed inset-0 z-50 flex items-center justify-center
                        bg-black/90 backdrop-blur-sm
                        animate-in fade-in duration-150
                    "
                    onClick={() => setLightbox(false)}
                    role="dialog"
                    aria-modal
                    aria-label="Vista ampliada de la imagen"
                >
                    {/* Botón cerrar */}
                    <button
                        type="button"
                        onClick={() => setLightbox(false)}
                        className="
                            absolute top-4 right-4 z-10
                            flex items-center justify-center
                            h-9 w-9 rounded-full
                            bg-white/10 hover:bg-white/25
                            text-white transition-colors duration-150
                            focus-visible:outline focus-visible:outline-2
                            focus-visible:outline-white
                        "
                        aria-label="Cerrar vista ampliada"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    {/* Imagen a tamaño completo */}
                    <img
                        src={imagenMostrar}
                        alt="Vista ampliada del activo"
                        className="
                            max-w-[90vw] max-h-[90vh]
                            object-contain rounded-lg shadow-2xl
                            animate-in zoom-in-95 duration-200
                        "
                        onClick={(e) => e.stopPropagation()}
                        draggable={false}
                    />
                </div>
            )}
        </>
    );
};