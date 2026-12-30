/* The files: a Word document, the list of the evidence and the audit trail. All are made in the browser. */
(function () {
  'use strict';
  const { Store } = window;

  /* ---------- Dates and words that the page and the files share ---------- */

  const two = n => String(n).padStart(2, '0');
  const LONG = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const when = iso => { const d = new Date(iso); return `${LONG.format(d)}, ${two(d.getHours())}:${two(d.getMinutes())}`; };
  const whenExact = iso => { const d = new Date(iso); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };

  function status(m) {
    const { w } = m;
    if (w.status === 'approved') return { short: 'Approved by Reviewer (made up)', more: `${when(w.approved.at)}, version ${w.approved.v}` };
    return { short: 'Draft, not approved', more: (w.second ? 'With a second reader. ' : '') + `Version ${w.v}, ${when(w.versions[w.versions.length - 1].at)}` };
  }
  const READING = 'The numbers in brackets lead to the sources. A word in brackets says what kind of statement a sentence is. Sentences without such a word were counted or seen by the source.';
  const ORIGIN = 'A working example by Ahzi. The alert and the reviewer are made up.';
  const kindWord = k => (k === 'Observed' ? '' : k);
  const sourceLine = (m, s) => [`${s.kind}.`, /^\d/.test(s.published) ? `Published ${s.published}.` : '', `Data as of ${s.asOf}.`, `Read on ${s.read}.`, s.origin ? `Origin: ${m.c.originName[s.origin]}.` : '', s.hint || '', s.cite ? `Citation: ${s.cite}` : '', /^Creative/.test(s.terms) ? `${s.terms}.` : ''].filter(Boolean).join(' ');

  /* ---------- Zip, without compression ---------- */

  const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

  function zip(files) {
    const enc = new TextEncoder(), parts = [], index = [], d = new Date();
    const time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    let at = 0;
    const block = (size, set) => { const v = new DataView(new ArrayBuffer(size)); let p = 0; set((n, bytes) => { bytes === 4 ? v.setUint32(p, n, true) : v.setUint16(p, n, true); p += bytes; }); return new Uint8Array(v.buffer); };
    for (const [name, content] of files) {
      const n = enc.encode(name), body = enc.encode(content), crc = crc32(body);
      const common = put => { put(20, 2); put(0x0800, 2); put(0, 2); put(time, 2); put(date, 2); put(crc, 4); put(body.length, 4); put(body.length, 4); put(n.length, 2); put(0, 2); };
      parts.push(block(30, put => { put(0x04034b50, 4); common(put); }), n, body);
      index.push(block(46, put => { put(0x02014b50, 4); put(20, 2); common(put); put(0, 2); put(0, 2); put(0, 2); put(0, 4); put(at, 4); }), n);
      at += 30 + n.length + body.length;
    }
    const size = index.reduce((s, x) => s + x.length, 0);
    const end = block(22, put => { put(0x06054b50, 4); put(0, 2); put(0, 2); put(files.length, 2); put(files.length, 2); put(size, 4); put(at, 4); put(0, 2); });
    return parts.concat(index, [end]);
  }

  /* ---------- Word ---------- */

  const xml = s => String(s).replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const run = (t, props) => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
  const para = (inner, style, more) => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${more || ''}</w:pPr>${inner}</w:p>`;
  const field = (name, props) => ['<w:fldChar w:fldCharType="begin"/>', `<w:instrText xml:space="preserve"> ${name} </w:instrText>`, '<w:fldChar w:fldCharType="separate"/>', '<w:t>1</w:t>', '<w:fldChar w:fldCharType="end"/>'].map(x => `<w:r><w:rPr>${props}</w:rPr>${x}</w:r>`).join('');

  function word(id) {
    const m = Store.model(id), st = status(m), links = [];
    const link = (url, t, props) => {
      let i = links.indexOf(url); if (i < 0) i = links.push(url) - 1;
      return `<w:hyperlink r:id="link${i + 1}" w:history="1">${run(t, '<w:rStyle w:val="Hyperlink"/>' + (props || ''))}</w:hyperlink>`;
    };
    const urlOf = n => m.sources[n - 1].url;
    const line = y => run(y.s.t) + (kindWord(y.s.k) ? run(` (${kindWord(y.s.k)})`, '<w:i/>') : '') + run(' ') + y.refs.map(n => link(urlOf(n), `[${n}]`)).join('');
    const cell = (width, inner, shade) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${shade ? '<w:shd w:val="clear" w:color="auto" w:fill="EDF3F1"/>' : ''}</w:tcPr>${inner}</w:tc>`;
    const table = rows => `<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="B9C4C0"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="2100"/><w:gridCol w:w="7538"/></w:tblGrid>${rows}</w:tbl>`;
    const facts = m.facts.shown.map(y => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(2100, para(run(y.s.lead || 'Also', '<w:b/>'), 'Cell'), true)}${cell(7538, para(line(y), 'Cell'))}</w:tr>`).join('');
    const body = [
      para(run(m.c.title), 'Title'), para(run(st.short + '. ', '<w:b/>') + run(st.more + '.'), 'Status'),
      facts ? table(facts) : '',
      ...m.sections.filter(s => s.paras.some(p => p.shown.length)).map(s => para(run(s.title), 'Heading1') + s.paras.filter(p => p.shown.length).map(p => para(p.shown.map(line).join(run(' ')))).join('')),
      para(run('Sources'), 'Heading1'), para(run(READING), 'Small'),
      ...m.sources.map(s => para(run(`[${s.n}] `, '<w:b/>') + run(s.pub + '. ') + link(s.url, s.title) + run('. ' + sourceLine(m, s)), 'Small'))
    ].join('');
    const section = '<w:sectPr><w:headerReference w:type="default" r:id="header"/><w:footerReference w:type="default" r:id="footer"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1304" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="510" w:gutter="0"/></w:sectPr>';
    const style = (id2, name, ppr, rpr, extra) => `<w:style w:type="paragraph" w:styleId="${id2}"${extra || ''}><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const OWN = ' w:customStyle="1"';
    const styles = `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-GB" w:eastAsia="en-GB" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="110" w:line="269" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
      style('Title', 'Title', '<w:keepNext/><w:spacing w:before="0" w:after="60" w:line="240" w:lineRule="auto"/>', '<w:b/><w:sz w:val="36"/><w:szCs w:val="36"/>') +
      style('Status', 'Status', '<w:spacing w:after="160"/>', '<w:color w:val="3F4442"/>', OWN) +
      style('Heading1', 'heading 1', '<w:keepNext/><w:keepLines/><w:spacing w:before="220" w:after="60"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="1D4A45"/><w:sz w:val="24"/><w:szCs w:val="24"/>') +
      style('Cell', 'Cell', '<w:spacing w:after="0" w:line="252" w:lineRule="auto"/>', '<w:sz w:val="19"/><w:szCs w:val="19"/>', OWN) +
      style('Small', 'Small', '<w:keepLines/><w:spacing w:after="60" w:line="247" w:lineRule="auto"/>', '<w:sz w:val="17"/><w:szCs w:val="17"/>', OWN) +
      '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="1D4A45"/><w:u w:val="single"/></w:rPr></w:style></w:styles>';
    const tabs = '<w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs><w:spacing w:after="0"/>';
    const grey = '<w:color w:val="3F4442"/><w:sz w:val="16"/><w:szCs w:val="16"/>';
    const stamp = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const rel = (rid, type, target, ext) => `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${xml(target)}"${ext ? ' TargetMode="External"' : ''}/>`;
    const RELS = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"';
    const files = [
      ['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[['word/document', 'wordprocessingml.document.main'], ['word/styles', 'wordprocessingml.styles'], ['word/settings', 'wordprocessingml.settings'], ['word/header1', 'wordprocessingml.header'], ['word/footer1', 'wordprocessingml.footer'], ['docProps/app', 'extended-properties']].map(([p, t]) => `<Override PartName="/${p}.xml" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
      ['_rels/.rels', `${HEAD}<Relationships ${RELS}>${rel('doc', 'officeDocument', 'word/document.xml')}<Relationship Id="core" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>${rel('app', 'extended-properties', 'docProps/app.xml')}</Relationships>`],
      ['docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(m.c.title)}</dc:title><dc:creator>Ahzi, working example</dc:creator><dc:language>en-GB</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${stamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${stamp}</dcterms:modified></cp:coreProperties>`],
      ['docProps/app.xml', `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Working example</Application></Properties>`],
      ['word/document.xml', `${HEAD}<w:document ${NS}><w:body>${body}${section}</w:body></w:document>`],
      ['word/styles.xml', HEAD + styles],
      ['word/settings.xml', `${HEAD}<w:settings ${NS}><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="en-GB"/></w:settings>`],
      ['word/header1.xml', `${HEAD}<w:hdr ${NS}>${para(run(st.short, '<w:b/>' + grey) + '<w:r><w:tab/></w:r>' + run(st.more, grey), '', tabs)}</w:hdr>`],
      ['word/footer1.xml', `${HEAD}<w:ftr ${NS}>${para(run(ORIGIN, grey) + '<w:r><w:tab/></w:r>' + run('Page ', grey) + field('PAGE', grey) + run(' of ', grey) + field('NUMPAGES', grey), '', tabs)}</w:ftr>`],
      ['word/_rels/document.xml.rels', `${HEAD}<Relationships ${RELS}>${rel('styles', 'styles', 'styles.xml')}${rel('settings', 'settings', 'settings.xml')}${rel('header', 'header', 'header1.xml')}${rel('footer', 'footer', 'footer1.xml')}${links.map((u, i) => rel('link' + (i + 1), 'hyperlink', u, true)).join('')}</Relationships>`]
    ];
    return new Blob(zip(files), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---------- Lists ---------- */

  /* A cell that starts like a formula gets an apostrophe, so that no table program runs it. */
  const cellText = v => { const s = String(v == null ? '' : v); return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"'; };
  const csv = rows => new Blob(['\ufeff' + rows.map(r => r.map(cellText).join(',')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });

  function evidence(id, prints) {
    const m = Store.model(id), rows = [['Paragraph', 'Sentence', 'State', 'Reason', 'Kind of Statement', 'Source', 'Title', 'Kind of Source', 'Origin', 'Original Passage', 'Language', 'Our Translation', 'Data As Of', 'Published', 'Read', 'Place', 'What It Counts', 'Link', 'SHA-256', 'Fingerprint']];
    const add = (label, s, state, why) => {
      for (const pid of s.p) {
        const p = m.c.passage[pid], src = m.c.src[p.src], print = prints[pid];
        rows.push([label, Store.words(s), state, why, s.k, src.pub, src.title, src.kind, src.origin ? m.c.originName[src.origin] : '', p.text, p.lang, p.en || '', p.asOf || src.asOf, src.published, src.read, p.place || src.covers, p.counts, p.url || src.url, p.sha, print === 'same' ? 'Unchanged' : print === 'changed' ? 'Changed' : 'Not checked']);
      }
    };
    for (const p of m.all) for (const y of p.lines) add(p.label, y.s, p.state === 'rejected' ? 'Rejected' : y.ok ? 'In the note' : 'Held back', p.state === 'rejected' ? p.why : y.r.why.join(' '));
    for (const s of m.c.held) add('Held back from the start', s, 'Held back', window.Checks.run(s, m.c, [], prints).why.join(' '));
    return csv(rows);
  }

  const trail = id => csv([['Time', 'Version', 'Person', 'Action', 'Paragraph', 'Before', 'After', 'Reason']].concat(Store.work(id).log.map(e => [whenExact(e.at), e.v, Store.PERSON, e.act, e.para, e.before, e.after, e.why])));

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.hidden = true;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  window.Files = { word, evidence, trail, download, status, when, whenExact, kindWord, sourceLine, READING, ORIGIN };
})();
