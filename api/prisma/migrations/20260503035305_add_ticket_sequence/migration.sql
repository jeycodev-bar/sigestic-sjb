-- This is an empty migration.

-- Secuencia dedicada para la numeración de tickets
-- Garantiza unicidad incluso bajo carga concurrente
CREATE SEQUENCE ticket_correlativo_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;