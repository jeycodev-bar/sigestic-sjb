// Comprobaciones de tipos: si la API deja de cumplir el contrato, falla el typecheck.
// No genera código en ejecución.
import type { EstadoSla as EstadoSlaApi } from '#modules/sla/sla.relojes.js';
import type * as C from '@sigetic/contratos';
import type { z } from 'zod';
import type * as P from '#generated/prisma/index.js';
import type * as E from '#shared/sockets/eventos.js';
import type { crearTicketSchema, clasificarTicketSchema } from '#modules/ticket/ticket.schema.js';
import type { crearServicioSchema } from '#modules/configuracion/configuracion.schema.js';
import type { ServicioService } from '#modules/configuracion/servicio.service.js';
import type { CatalogoService } from '#modules/catalogo/catalogo.service.js';
import type { TicketService } from '#modules/ticket/ticket.service.js';

type Exigir<T extends true> = T;
type Cumple<Real, Contrato> = Real extends Contrato ? true : false;
type Igual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** Forma que toma un valor tras JSON.stringify. */
type Json<T> = T extends Date
    ? string
    : T extends readonly (infer U)[]
      ? Json<U>[]
      : T extends object
        ? { [K in keyof T]: Json<T[K]> }
        : T;

type Respuesta<K extends keyof typeof TicketService> = Json<Awaited<ReturnType<(typeof TicketService)[K]>>>;

export type VerificacionesDeContrato = [
    Exigir<Igual<C.RolUsuario, P.RolUsuario>>,
    Exigir<Igual<C.EstadoTicket, P.EstadoTicket>>,
    Exigir<Igual<C.Prioridad, P.Prioridad>>,
    Exigir<Igual<C.TipoAccion, P.TipoAccion>>,
    Exigir<Igual<C.EstadoActivo, P.EstadoActivo>>,
    Exigir<Igual<C.TipoMantenimiento, P.TipoMantenimiento>>,
    Exigir<Igual<C.EstadoMantenimiento, P.EstadoMantenimiento>>,
    Exigir<Igual<C.TipoNotificacion, P.TipoNotificacion>>,
    Exigir<Igual<C.PayloadTicketActualizado, E.PayloadTicketActualizado>>,
    Exigir<Igual<C.PayloadMantenimientoActualizado, E.PayloadMantenimientoActualizado>>,
    Exigir<Igual<C.PayloadNotificacion['id' | 'titulo' | 'leida'], E.PayloadNotificacion['id' | 'titulo' | 'leida']>>,
    Exigir<Cumple<C.PayloadNotificacion, E.PayloadNotificacion>>,
    Exigir<Igual<C.TipoTicket, P.TipoTicket>>,
    Exigir<Igual<C.Impacto, P.Impacto>>,
    Exigir<Igual<C.Urgencia, P.Urgencia>>,
    Exigir<Igual<C.CanalTicket, P.CanalTicket>>,
    Exigir<Igual<C.ClasificarTicketDTO, z.input<typeof clasificarTicketSchema>>>,
    Exigir<Cumple<Respuesta<'clasificarTicket'>, C.Ticket>>,
    Exigir<Igual<C.GuardarServicioDTO, z.input<typeof crearServicioSchema>>>,
    Exigir<Cumple<Json<Awaited<ReturnType<typeof CatalogoService.obtenerServicios>>>[number], C.ServicioCatalogo>>,
    Exigir<Cumple<Json<Awaited<ReturnType<typeof ServicioService.obtenerTodos>>>[number], C.ServicioAdmin>>,
    Exigir<Igual<C.MetricaSla, P.MetricaSla>>,
    Exigir<Igual<C.EstadoSla, EstadoSlaApi>>,
    Exigir<Igual<C.CrearTicketDTO, z.input<typeof crearTicketSchema>>>,
    Exigir<Cumple<Respuesta<'crearTicket'>, C.TicketBase>>,
    Exigir<Cumple<Respuesta<'obtenerTodosLosTickets'>['data'][number], C.Ticket>>,
    Exigir<Cumple<Respuesta<'obtenerTicketPorId'>, C.TicketDetalle>>,
    Exigir<Cumple<Respuesta<'tomarTicket'>, C.Ticket>>,
    Exigir<Cumple<Respuesta<'vincularActivo'>, C.Ticket>>,
    Exigir<Cumple<Respuesta<'cerrarYEvaluar'>, C.CierreTicket>>,
    Exigir<Cumple<Respuesta<'agregarComentario'>, C.SeguimientoTicket>>,
];
