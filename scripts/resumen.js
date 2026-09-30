// const fs = require('fs');

// try {
//     // Lee lo que viene de la tubería
//     const input = fs.readFileSync(0, 'utf8');

//     // Buscamos dónde empieza realmente el JSON por si pnpm metió texto extra antes
//     const jsonStart = input.indexOf('[');
//     const jsonEnd = input.lastIndexOf(']') + 1;

//     if (jsonStart === -1 || jsonEnd === 0) {
//         console.error("No se encontró un JSON válido en la salida de ESLint.");
//         process.exit(1);
//     }

//     const cleanJson = input.slice(jsonStart, jsonEnd);
//     const data = JSON.parse(cleanJson);
//     const counts = {};

//     for (const file of data) {
//         for (const m of file.messages) {
//             counts[m.ruleId] = (counts[m.ruleId] || 0) + 1;
//         }
//     }

//     // Te lo muestra ordenado como una linda tabla
//     console.table(
//         Object.entries(counts)
//             .sort((a, b) => b[1] - a[1])
//             .map(([rule, count]) => ({ "Regla de ESLint": rule, "Errores/Warnings": count }))
//     );

// } catch (error) {
//     console.error("Error procesando los datos:", error.message);
// }













// const fs = require('fs');

// try {
//     const input = fs.readFileSync(0, 'utf8');

//     // Limpieza de seguridad por si pnpm mete texto extra
//     const jsonStart = input.indexOf('[');
//     const jsonEnd = input.lastIndexOf(']') + 1;

//     if (jsonStart === -1 || jsonEnd === 0) {
//         console.error("No se encontró un JSON válido en la salida.");
//         process.exit(1);
//     }

//     const cleanJson = input.slice(jsonStart, jsonEnd);
//     const data = JSON.parse(cleanJson);

//     // Lógica nueva: Filtrar mensajes únicos de la regla '@typescript-eslint/no-deprecated'
//     const msgs = new Set();
//     for (const file of data) {
//         for (const m of file.messages) {
//             if (m.ruleId === '@typescript-eslint/no-deprecated') {
//                 msgs.add(m.message);
//             }
//         }
//     }

//     // Muestra la lista limpia de mensajes únicos
//     console.log([...msgs]);

// } catch (error) {
//     console.error("Error procesando los datos:", error.message);
// }










const fs = require('fs');

try {
    const input = fs.readFileSync(0, 'utf8');

    // Limpieza de seguridad para aislar el JSON
    const jsonStart = input.indexOf('[');
    const jsonEnd = input.lastIndexOf(']') + 1;

    if (jsonStart === -1 || jsonEnd === 0) {
        console.error("No se encontró un JSON válido en la salida.");
        process.exit(1);
    }

    const cleanJson = input.slice(jsonStart, jsonEnd);
    const data = JSON.parse(cleanJson);

    // Conjunto de reglas bajo el foco del desarrollador
    const foco = new Set([
        '@typescript-eslint/no-unnecessary-condition',
        '@typescript-eslint/no-unsafe-argument',
        '@typescript-eslint/no-unsafe-assignment',
        '@typescript-eslint/no-misused-promises',
        '@typescript-eslint/no-floating-promises',
        '@typescript-eslint/require-await',
        '@typescript-eslint/use-unknown-in-catch-callback-variable',
        '@typescript-eslint/no-redundant-type-constituents',
    ]);

    for (const file of data) {
        for (const m of file.messages) {
            if (foco.has(m.ruleId)) {
                // Separa la ruta a partir de 'api' soportando barras de Windows (\) o Linux (/)
                const pathParts = file.filePath.split(/[\\/]api[\\/]/);
                const shortPath = pathParts[1] ? 'api/' + pathParts[1] : file.filePath;

                console.log(`${shortPath}:${m.line} → ${m.ruleId}`);
            }
        }
    }

} catch (error) {
    console.error("Error procesando los datos:", error.message);
}
