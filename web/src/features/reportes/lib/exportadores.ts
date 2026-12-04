// web/src/features/reportes/lib/exportadores.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { MetadatosReporte, FilaPlana } from '../types/reporte.types';

// ── Tipos ─────────────────────────────────────────────────────────────────────

interface ConfigExportacion<T extends FilaPlana = FilaPlana> {
    metadatos: MetadatosReporte;
    // dataKey acotado a las claves reales de T — un typo ahora es error de compilación,
    // no una celda vacía descubierta en producción.
    columnas: { header: string; dataKey: keyof T & string }[];
    datos: T[];
    nombreArchivo: string;
}

// Caracteres que Excel puede interpretar como inicio de fórmula si el
// contenido de una celda es texto libre proveniente del usuario.
const PREFIJOS_RIESGOSOS = ['=', '+', '-', '@'];

function sanitizarCeldaExcel(valor: string | number | null): string | number | null {
    if (typeof valor !== 'string' || valor.length === 0) return valor;
    return PREFIJOS_RIESGOSOS.includes(valor[0]) ? `'${valor}` : valor;
}

// ── PDF ───────────────────────────────────────────────────────────────────────

export function exportarPDF<T extends FilaPlana>({
    metadatos,
    columnas,
    datos,
    nombreArchivo,
}: ConfigExportacion<T>): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('MUNICIPALIDAD DISTRITAL DE SAN JUAN BAUTISTA', 148, 15, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Sistema Integrado de Gestión TIC — SiGeSTIC', 148, 22, { align: 'center' });

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(metadatos.titulo, 148, 32, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);

    const metaY = 40;
    doc.text(`Generado: ${metadatos.generado_en}`, 14, metaY);
    doc.text(`Por: ${metadatos.generado_por}`, 14, metaY + 5);
    doc.text(`Filtros: ${metadatos.filtros_aplicados}`, 14, metaY + 10);
    doc.text(`Total de registros: ${metadatos.total_registros.toLocaleString()}`, 260, metaY, { align: 'right' });

    doc.setTextColor(0, 0, 0);

    autoTable(doc, {
        startY: 58,
        head: [columnas.map((c) => c.header)],
        body: datos.map((fila) =>
            columnas.map((c) => {
                const val = fila[c.dataKey];
                // return val === null || val === undefined ? '—' : String(val);
                return val === null ? '—' : String(val);
            })
        ),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold', fontSize: 8 },
        alternateRowStyles: { fillColor: [241, 245, 249] },
        margin: { left: 14, right: 14 },
    });

    const totalPaginas = (doc as jsPDF & { internal: { getNumberOfPages: () => number } })
        .internal.getNumberOfPages();

    for (let i = 1; i <= totalPaginas; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Página ${i} de ${totalPaginas} — Documento generado automáticamente por SiGeSTIC`, 148, 200, { align: 'center' });
    }

    doc.save(`${nombreArchivo}.pdf`);
}

// ── Excel ─────────────────────────────────────────────────────────────────────

export function exportarExcel<T extends FilaPlana>({
    metadatos,
    columnas,
    datos,
    nombreArchivo,
}: ConfigExportacion<T>): void {
    const wb = XLSX.utils.book_new();

    const encabezados = columnas.map((c) => c.header);
    const filas = datos.map((fila) =>
        columnas.map((c) => {
            const val = fila[c.dataKey];
            // return val === null || val === undefined ? '—' : sanitizarCeldaExcel(val);
            return val === null ? '—' : sanitizarCeldaExcel(val);
        })
    );

    const wsData = [encabezados, ...filas];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = columnas.map(() => ({ wch: 20 }));

    XLSX.utils.book_append_sheet(wb, ws, 'Datos');

    const wsMeta = XLSX.utils.aoa_to_sheet([
        ['MUNICIPALIDAD DISTRITAL DE SAN JUAN BAUTISTA'],
        ['Sistema Integrado de Gestión TIC — SiGeSTIC'],
        [],
        ['Reporte', metadatos.titulo],
        ['Generado el', metadatos.generado_en],
        ['Generado por', metadatos.generado_por],
        ['Filtros', metadatos.filtros_aplicados],
        ['Total registros', metadatos.total_registros],
    ]);
    XLSX.utils.book_append_sheet(wb, wsMeta, 'Información');

    XLSX.writeFile(wb, `${nombreArchivo}.xlsx`);
}