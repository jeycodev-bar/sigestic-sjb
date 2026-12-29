// Reglas de cambio de estado de un activo, en un solo lugar
import { EstadoActivo, type RolUsuario } from '#generated/prisma/index.js';
import { ForbiddenError, InvalidStateError } from '#shared/errors/index.js';

const DESTINOS_POR_ROL: Record<RolUsuario, readonly EstadoActivo[]> = {
    SOLICITANTE: [],
    TECNICO: [EstadoActivo.OPERATIVO, EstadoActivo.EN_MANTENIMIENTO],
    ADMINISTRADOR: Object.values(EstadoActivo),
};

export function validarCambioEstado(
    actual: EstadoActivo,
    destino: EstadoActivo,
    rol: RolUsuario
): void {
    // La baja es definitiva: un bien dado de baja no vuelve al inventario
    if (actual === EstadoActivo.DE_BAJA) {
        throw new InvalidStateError('El activo está de baja y ya no admite cambios de estado');
    }
    if (!DESTINOS_POR_ROL[rol].includes(destino)) {
        throw new ForbiddenError(`Tu rol no tiene permiso para cambiar el activo al estado ${destino}`);
    }
}
