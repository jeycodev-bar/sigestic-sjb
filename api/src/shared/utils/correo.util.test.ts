import { textoAHtml } from './correo.util.js';

it('escapa el HTML escrito por usuarios y conserva los saltos de línea', () => {
    expect(textoAHtml('<a href="x">clic</a>\n& fin')).toBe(
        '<p>&lt;a href=&quot;x&quot;&gt;clic&lt;/a&gt;<br>&amp; fin</p>'
    );
});
