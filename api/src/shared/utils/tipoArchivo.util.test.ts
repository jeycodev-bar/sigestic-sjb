import { detectarExtension, nombreSeguro } from './tipoArchivo.util.js';

it('reconoce PDF y rechaza contenido disfrazado', () => {
    expect(detectarExtension(Buffer.from('%PDF-1.7\n'))).toBe('pdf');
    expect(detectarExtension(Buffer.from('<script>alert(1)</script>'))).toBeNull();
});

it('limpia el nombre y fija la extensión real', () => {
    expect(nombreSeguro('../../etc/informe año.exe', 'pdf')).toBe('informe año.pdf');
    expect(nombreSeguro('a\u202eb"<.png', 'png')).toBe('ab.png');
    expect(nombreSeguro('', 'jpg')).toBe('archivo.jpg');
});
