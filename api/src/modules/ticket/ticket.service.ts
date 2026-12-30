// api/src/modules/ticket/ticket.service.ts
// Punto de entrada del módulo. La lógica vive en casos-de-uso/.
import { obtenerTodosLosTickets, obtenerTicketPorId } from './casos-de-uso/consultar.js';
import { crearTicket } from './casos-de-uso/crear.js';
import { tomarTicket, asignarTecnicoPorAdmin } from './casos-de-uso/asignar.js';
import { iniciarTrabajo, ponerEnEspera, reanudar, resolverTicket } from './casos-de-uso/atender.js';
import { cerrarYEvaluar, cancelarTicket } from './casos-de-uso/cerrar.js';
import { agregarComentario, vincularActivo } from './casos-de-uso/colaborar.js';
import { clasificarTicket } from './casos-de-uso/clasificar.js';

export type { CrearTicketInput } from './casos-de-uso/crear.js';
export type { AgregarComentarioInput } from './casos-de-uso/colaborar.js';

export const TicketService = {
    obtenerTodosLosTickets,
    obtenerTicketPorId,
    crearTicket,
    clasificarTicket,
    tomarTicket,
    asignarTecnicoPorAdmin,
    iniciarTrabajo,
    ponerEnEspera,
    reanudar,
    resolverTicket,
    cerrarYEvaluar,
    cancelarTicket,
    agregarComentario,
    vincularActivo,
};
