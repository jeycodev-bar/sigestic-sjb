import { useState } from 'react';
import type { GuardarServicioDTO, Prioridad, ServicioAdmin } from '@sigetic/contratos';
import { ModalShell } from '../../../components/ui/ModalShell';
import { Button } from '../../../components/ui';
import { useCategoriasProblema } from '../../catalogos/hooks/useCatalogos';

const campo = 'mt-1 block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm';

interface Props {
    servicio: ServicioAdmin | null;
    isPending: boolean;
    onClose: () => void;
    onSubmit: (datos: GuardarServicioDTO) => void;
}

export const ServicioFormModal = ({ servicio, isPending, onClose, onSubmit }: Props) => {
    const { data: categorias = [] } = useCategoriasProblema();
    const [nombre, setNombre] = useState(servicio?.nombre ?? '');
    const [descripcion, setDescripcion] = useState(servicio?.descripcion ?? '');
    const [categoriaId, setCategoriaId] = useState(servicio?.categoria_id ?? '');
    const [prioridad, setPrioridad] = useState<Prioridad>(servicio?.prioridad ?? 'MEDIA');
    const completo = nombre.trim().length >= 5 && categoriaId !== '';

    return (
        <ModalShell isOpen onClose={onClose} titulo={servicio ? 'Editar servicio' : 'Nuevo servicio'}>
            <div className="p-5 space-y-4 text-sm text-text-main">
                <label className="block">
                    Nombre
                    <input value={nombre} maxLength={120} onChange={(e) => { setNombre(e.target.value); }} className={campo} />
                </label>
                <label className="block">
                    Descripción (opcional)
                    <textarea value={descripcion} maxLength={500} rows={3} onChange={(e) => { setDescripcion(e.target.value); }} className={campo} />
                </label>
                <label className="block">
                    Categoría
                    <select value={categoriaId} onChange={(e) => { setCategoriaId(e.target.value); }} className={campo}>
                        <option value="">Seleccione...</option>
                        {servicio && !categorias.some((c) => c.id === servicio.categoria_id) && (
                            <option value={servicio.categoria_id}>{`${servicio.categoria.nombre} (inactiva)`}</option>
                        )}
                        {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                </label>
                <label className="block">
                    Prioridad de las solicitudes
                    <select value={prioridad} onChange={(e) => { setPrioridad(e.target.value as Prioridad); }} className={campo}>
                        <option value="BAJA">Baja</option>
                        <option value="MEDIA">Media</option>
                        <option value="ALTA">Alta</option>
                        <option value="CRITICA">Crítica</option>
                    </select>
                </label>
                <div className="flex justify-end gap-2 pt-2 border-t border-ui-divider">
                    <button type="button" onClick={onClose} className="rounded-md border border-ui-border px-4 py-2">
                        Cancelar
                    </button>
                    <Button
                        size="md"
                        disabled={!completo || isPending}
                        onClick={() => {
                            onSubmit({ nombre: nombre.trim(), descripcion: descripcion.trim(), categoria_id: categoriaId, prioridad });
                        }}
                    >
                        Guardar
                    </Button>
                </div>
            </div>
        </ModalShell>
    );
};
