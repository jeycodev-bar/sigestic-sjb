// web/src/features/reportes/lib/exportadores.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { MetadatosReporte } from '../types/reporte.types';

// ── Tipos ─────────────────────────────────────────────────────────────────────

type FilaPlana = Record<string, string | number | null>;

interface ConfigExportacion {
    metadatos: MetadatosReporte;
    columnas: { header: string; dataKey: string }[];
    datos: FilaPlana[];
    nombreArchivo: string;
}

// ── PDF ───────────────────────────────────────────────────────────────────────

export function exportarPDF({
    metadatos,
    columnas,
    datos,
    nombreArchivo,
}: ConfigExportacion): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // ── Encabezado institucional ──────────────────────────────────────────────
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('MUNICIPALIDAD DISTRITAL DE SAN JUAN BAUTISTA', 148, 15, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Sistema Integrado de Gestión TIC — SiGeTIC', 148, 22, { align: 'center' });

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(metadatos.titulo, 148, 32, { align: 'center' });

    // ── Metadatos del reporte ─────────────────────────────────────────────────
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);

    const metaY = 40;
    doc.text(`Generado: ${metadatos.generado_en}`, 14, metaY);
    doc.text(`Por: ${metadatos.generado_por}`, 14, metaY + 5);
    doc.text(`Filtros: ${metadatos.filtros_aplicados}`, 14, metaY + 10);
    doc.text(
        `Total de registros: ${metadatos.total_registros.toLocaleString()}`,
        260,
        metaY,
        { align: 'right' }
    );

    doc.setTextColor(0, 0, 0);

    // ── Tabla de datos ────────────────────────────────────────────────────────
    autoTable(doc, {
        startY: 58,
        head: [columnas.map((c) => c.header)],
        body: datos.map((fila) =>
            columnas.map((c) => {
                const val = fila[c.dataKey];
                return val === null || val === undefined ? '—' : String(val);
            })
        ),
        styles: {
            fontSize: 8,
            cellPadding: 2,
        },
        headStyles: {
            fillColor: [30, 64, 175], // blue-800
            textColor: 255,
            fontStyle: 'bold',
            fontSize: 8,
        },
        alternateRowStyles: {
            fillColor: [241, 245, 249], // slate-100
        },
        margin: { left: 14, right: 14 },
    });

    // ── Pie de página ─────────────────────────────────────────────────────────
    const totalPaginas = (doc as jsPDF & { internal: { getNumberOfPages: () => number } })
        .internal.getNumberOfPages();

    for (let i = 1; i <= totalPaginas; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
            `Página ${i} de ${totalPaginas} — Documento generado automáticamente por SiGeTIC`,
            148,
            200,
            { align: 'center' }
        );
    }

    doc.save(`${nombreArchivo}.pdf`);
}

// ── Excel ─────────────────────────────────────────────────────────────────────

export function exportarExcel({
    metadatos,
    columnas,
    datos,
    nombreArchivo,
}: ConfigExportacion): void {
    const wb = XLSX.utils.book_new();

    // ── Hoja de datos ─────────────────────────────────────────────────────────
    const encabezados = columnas.map((c) => c.header);
    const filas = datos.map((fila) =>
        columnas.map((c) => {
            const val = fila[c.dataKey];
            return val === null || val === undefined ? '—' : val;
        })
    );

    const wsData = [encabezados, ...filas];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Ancho de columnas automático
    ws['!cols'] = columnas.map(() => ({ wch: 20 }));

    XLSX.utils.book_append_sheet(wb, ws, 'Datos');

    // ── Hoja de metadatos ─────────────────────────────────────────────────────
    const wsMeta = XLSX.utils.aoa_to_sheet([
        ['MUNICIPALIDAD DISTRITAL DE SAN JUAN BAUTISTA'],
        ['Sistema Integrado de Gestión TIC — SiGeTIC'],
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