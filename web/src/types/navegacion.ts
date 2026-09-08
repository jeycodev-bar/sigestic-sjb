// web/src/types/navegacion.ts
/**
 * Contrato de navegación de origen — cualquier módulo que enlace hacia una
 * página de detalle puede pasar esto en `location.state` para que el botón
 * "Atrás" regrese exactamente a donde estaba el usuario, en vez de a un
 * destino fijo. Si no se pasa (refresh, deep link, acceso directo), la
 * página de detalle debe usar su propio fallback razonable.
 */
export interface OrigenNavegacion {
    from: string;
    fromLabel: string;
}