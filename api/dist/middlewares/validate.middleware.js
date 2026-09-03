export const validate = (schema, target = 'body') => (req, res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
        res.status(400).json({
            success: false,
            error: 'Datos de entrada inválidos',
            details: result.error.flatten().fieldErrors,
        });
        return;
    }
    // En Express 5, req.query es readonly — no se puede sobreescribir.
    // La solución correcta es adjuntar los datos validados en una propiedad
    // personalizada del request, y leerla desde el controlador.
    // Para 'body' sí podemos asignar directamente (no es readonly).
    if (target === 'body') {
        req.body = result.data;
    }
    else {
        // Para 'query' y 'params': guardamos en req.validated
        req.validated ??= {};
        // result.data es el output parseado de Zod — siempre es un objeto
        // cuando el schema es z.object(). El cast es seguro aquí.
        req.validated[target] = result.data;
    }
    next();
};
