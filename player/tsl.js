/**
 * Talesmith Lang (.tsl) — minimal player shim. Layout and typography are CSS (.tsl-*);
 * this script parses the file, resolves the header, and builds the page DOM.
 * Copyright Jonathan Crossland
 */
(function (global) {
    'use strict';

    var IN = 25.4;
    var PAGE_FORMATS = {
        'us-novel': [5.5, 8.5, 0.75, 0.75, 0.5, 0.875],
        'us-mass-market': [4.25, 6.875, 0.625, 0.625, 0.375, 0.75],
        'us-business': [6, 9, 0.875, 0.875, 0.625, 1],
        'us-reference': [8.5, 11, 1, 1, 0.75, 1.25],
        'uk-novel': [148 / IN, 210 / IN, 0.75, 0.75, 0.5, 0.9],
        'uk-business': [156 / IN, 234 / IN, 0.875, 0.875, 0.625, 1],
        'uk-reference': [210 / IN, 297 / IN, 1, 1, 0.75, 1.25]
    };
    var FONTS = {
        'book-serif': 'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, "Times New Roman", serif',
        georgia: 'Georgia, "Times New Roman", serif',
        times: '"Times New Roman", Times, serif',
        palatino: '"Palatino Linotype", Palatino, "Book Antiqua", serif',
        garamond: 'Garamond, "EB Garamond", Georgia, serif',
        baskerville: 'Baskerville, "Libre Baskerville", Georgia, serif',
        sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        courier: '"Courier Prime", "Courier New", Courier, monospace'
    };
    var FONT_LABELS = {
        'book-serif': 'Book Serif',
        georgia: 'Georgia',
        times: 'Times',
        palatino: 'Palatino',
        garamond: 'Garamond',
        baskerville: 'Baskerville',
        sans: 'Sans',
        courier: 'Courier Prime'
    };
    var PAGE_SIZE_GROUPS = [
        { id: 'web', label: 'Web', formats: [
            { id: 'web', label: 'Web', detail: 'Fluid screen layout' }
        ] },
        { id: 'us', label: 'US', formats: [
            { id: 'us-novel', label: 'Novel', detail: '5.50 × 8.50 in' },
            { id: 'us-mass-market', label: 'Mass Market', detail: '4.25 × 6.88 in' },
            { id: 'us-business', label: 'Business Book', detail: '6.00 × 9.00 in' },
            { id: 'us-reference', label: 'Reference / Textbook', detail: '8.50 × 11.00 in' }
        ] },
        { id: 'uk', label: 'UK', formats: [
            { id: 'uk-novel', label: 'Novel (Crown)', detail: '148 × 210 mm' },
            { id: 'uk-business', label: 'Business Book (Royal)', detail: '156 × 234 mm' },
            { id: 'uk-reference', label: 'Reference (A4)', detail: '210 × 297 mm' }
        ] }
    ];
    /** Same style presets as the Studio editor (block-editor.js STYLE_PRESETS). */
    var STYLE_PRESETS = [
        { id: 'fiction-manuscript', label: 'Fiction Manuscript (Agent Standard)', fontId: 'courier', sizePt: 12, lineHeight: 2, paragraphAlign: 'left', paragraphIndentIn: 0.5, paragraphSpacingPt: 0, hyphenation: false, quoteStyle: 'straight' },
        { id: 'manuscript-novel', label: 'Manuscript (Novel)', fontId: 'courier', sizePt: 12, lineHeight: 2, paragraphAlign: 'left', paragraphIndentIn: 0.5, paragraphSpacingPt: 0, hyphenation: false, quoteStyle: 'straight' },
        { id: 'manuscript-short-story', label: 'Manuscript (Short Story)', fontId: 'courier', sizePt: 12, lineHeight: 2, paragraphAlign: 'left', paragraphIndentIn: 0.5, paragraphSpacingPt: 0, hyphenation: false, quoteStyle: 'straight' },
        { id: 'manuscript-poem', label: 'Manuscript (Poem)', fontId: 'courier', sizePt: 12, lineHeight: 2, paragraphAlign: 'left', paragraphIndentIn: 0, paragraphSpacingPt: 0, hyphenation: false, quoteStyle: 'straight' },
        { id: 'script', label: 'Script', fontId: 'courier', sizePt: 12, lineHeight: 1.15, paragraphAlign: 'left', paragraphIndentIn: 0, paragraphSpacingPt: 0, hyphenation: false, quoteStyle: 'straight' },
        { id: 'stage', label: 'Stage', fontId: 'courier', sizePt: 12, lineHeight: 1.25, paragraphAlign: 'left', paragraphIndentIn: 0, paragraphSpacingPt: 0, hyphenation: false, quoteStyle: 'straight' },
        { id: 'sci-fi-retro', label: 'Sci-Fi Retro', fontId: 'sans', sizePt: 11, lineHeight: 1.35, paragraphAlign: 'justify', paragraphIndentIn: 0, paragraphSpacingPt: 4, hyphenation: true, quoteStyle: 'curly' },
        { id: 'sci-fi-modern', label: 'Sci-Fi Modern', fontId: 'sans', sizePt: 10.5, lineHeight: 1.45, paragraphAlign: 'left', paragraphIndentIn: 0.2, paragraphSpacingPt: 0, hyphenation: true, quoteStyle: 'curly' },
        { id: 'crime-thriller', label: 'Crime / Thriller', fontId: 'garamond', sizePt: 11, lineHeight: 1.5, paragraphAlign: 'justify', paragraphIndentIn: 0.3, paragraphSpacingPt: 0, hyphenation: true, quoteStyle: 'curly' },
        { id: 'academic', label: 'Academic', fontId: 'times', sizePt: 12, lineHeight: 1.5, paragraphAlign: 'left', paragraphIndentIn: 0, paragraphSpacingPt: 6, hyphenation: true, quoteStyle: 'curly' }
    ];
    var STRAIGHT_QUOTE_PRESETS = {
        'fiction-manuscript': 1, 'manuscript-novel': 1, 'manuscript-short-story': 1, 'manuscript-poem': 1, script: 1, stage: 1
    };

    function quoteStyleForPresetId(presetId) {
        return STRAIGHT_QUOTE_PRESETS[presetId] ? 'straight' : 'curly';
    }

    function quoteLocaleFromHeader(header) {
        var page = header && header.page ? header.page : {};
        var id = page.formatId != null ? String(page.formatId) : '';
        return id.indexOf('uk-') === 0 ? 'uk' : 'us';
    }

    function quoteStyleFromHeader(header) {
        var ty = header && header.typography ? header.typography : {};
        if (ty.quoteStyle === 'straight' || ty.quoteStyle === 'curly') {
            return ty.quoteStyle;
        }
        return quoteStyleForPresetId(ty.presetId || '');
    }

    function quoteIsApostrophe(text, i) {
        var c = text[i];
        if (c !== "'" && c !== '\u2019') {
            return false;
        }
        var prev = i > 0 ? text[i - 1] : '';
        var next = i < text.length - 1 ? text[i + 1] : '';
        return /[A-Za-z0-9]/.test(prev) && /[A-Za-z0-9]/.test(next);
    }

    function quotesToStraight(text) {
        return String(text || '')
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/[\u2018\u2019]/g, "'");
    }

    function quotesToggleDelim(text, openChar, closeChar, delim) {
        var opening = true;
        var out = '';
        var s = String(text || '');
        var i;
        for (i = 0; i < s.length; i += 1) {
            var c = s[i];
            if (c !== delim) {
                out += c;
                continue;
            }
            if (delim === "'" && quoteIsApostrophe(s, i)) {
                out += '\u2019';
                continue;
            }
            out += opening ? openChar : closeChar;
            opening = !opening;
        }
        return out;
    }

    function quotesToCurly(text, locale) {
        var s = quotesToStraight(text);
        if (locale === 'uk') {
            s = quotesToggleDelim(s, '\u2018', '\u2019', "'");
            s = quotesToggleDelim(s, '\u201C', '\u201D', '"');
        } else {
            s = quotesToggleDelim(s, '\u201C', '\u201D', '"');
            s = quotesToggleDelim(s, '\u2018', '\u2019', "'");
        }
        return s;
    }

    function formatQuotesForReader(text, header) {
        if (text == null || text === '') {
            return text;
        }
        if (/<[a-z][\s>]/i.test(String(text))) {
            return text;
        }
        var style = quoteStyleFromHeader(header);
        if (style === 'straight') {
            return quotesToStraight(text);
        }
        return quotesToCurly(text, quoteLocaleFromHeader(header));
    }
    var DOC_STYLE_KEY = 'tsl-reader:doc-style';
    var SETTING_KEYS = {
        theme: 1, startPage: 1, pageOffsetStart: 1, pageFormat: 1, typography: 1,
        customFormat: 1, customFields: 1, usePrintGutters: 1, hyphenation: 1
    };

    function envelopeContentFromDocument(doc) {
        var content = { blocks: Array.isArray(doc.blocks) ? doc.blocks : [] };
        if (!doc || typeof doc !== 'object') {
            return content;
        }
        Object.keys(doc).forEach(function (k) {
            if (SETTING_KEYS[k]) {
                content[k] = doc[k];
            }
        });
        return content;
    }

    function headerNeedsResolve(header) {
        return !header || typeof header !== 'object' || !header.page || !header.typography;
    }

    /** Spec evolution used version 0.1 in some example files; canonical is integer 1. */
    function normalizeEnvelopeVersion(v) {
        if (v === 0.1 || v === '0.1') {
            return 1;
        }
        var n = typeof v === 'number' ? v : parseInt(String(v), 10);
        if (!isFinite(n) || n < 1) {
            return 1;
        }
        return n;
    }

    function parse(text) {
        var data = JSON.parse(text);
        if (data && data.format === 'talesmith-lang' && data.document) {
            data.version = normalizeEnvelopeVersion(data.version);
            var doc = data.document;
            var blocks = Array.isArray(doc.blocks) ? doc.blocks : [];
            var header = data.header;
            if (headerNeedsResolve(header)) {
                header = resolveHeader(envelopeContentFromDocument(doc));
            } else {
                header = Object.assign({}, header);
            }
            if (!header.mergeFields) {
                header.mergeFields = synthesizeMergeFields(
                    envelopeContentFromDocument(doc),
                    blocks
                );
            }
            if (header.readMode === undefined) {
                header.readMode = true;
            }
            if (header.allowScrollMode === undefined) {
                header.allowScrollMode = true;
            }
            return { header: header, blocks: blocks, footnotes: doc.footnotes || data.footnotes || [] };
        }
        return {
            header: resolveHeader(data),
            blocks: Array.isArray(data.blocks) ? data.blocks : [],
            footnotes: data.footnotes || (data.document && data.document.footnotes) || []
        };
    }

    function resolveHeader(content) {
        if (content && content.page && content.typography) {
            return content;
        }
        var c = content || {};
        var formatId = typeof c.pageFormat === 'string' ? c.pageFormat : 'web';
        if (formatId !== 'custom' && !PAGE_FORMATS[formatId]) {
            formatId = 'web';
        }
        var gutters = c.usePrintGutters === true;
        var page;
        if (formatId === 'web') {
            page = {
                formatId: 'web',
                kind: 'web',
                trimMM: { width: 210, height: 297 },
                marginsMM: { top: 12, bottom: 12, outside: 15, gutter: 15 },
                headerTopMM: 3,
                footerBottomMM: 3,
                headerRule: true,
                footerRule: true,
                rowGapMM: 2,
                usePrintGutters: gutters
            };
        } else {
            var w, h, t, b, o, g;
            if (formatId === 'custom' && c.customFormat && c.customFormat.trimIn) {
                var cf = c.customFormat;
                w = cf.trimIn.w || 6;
                h = cf.trimIn.h || 9;
                var m = cf.marginsIn || {};
                t = m.top != null ? m.top : 0.875;
                b = m.bottom != null ? m.bottom : 0.875;
                o = m.outside != null ? m.outside : 0.625;
                g = m.gutter != null ? m.gutter : 1;
            } else {
                var preset = PAGE_FORMATS[formatId];
                w = preset[0];
                h = preset[1];
                t = preset[2];
                b = preset[3];
                o = preset[4];
                g = preset[5];
            }
            page = {
                formatId: formatId,
                kind: 'print',
                trimMM: { width: round(w * IN, 2), height: round(h * IN, 2) },
                marginsMM: { top: round(t * IN, 2), bottom: round(b * IN, 2), outside: round(o * IN, 2), gutter: round(g * IN, 2) },
                headerTopMM: 8,
                footerBottomMM: 8,
                headerRule: false,
                footerRule: false,
                rowGapMM: 2,
                usePrintGutters: gutters
            };
        }
        var rawTy = c.typography || {};
        var fontId = FONTS[rawTy.fontId] ? rawTy.fontId : 'book-serif';
        var ty = {
            fontId: fontId,
            fontFamily: FONTS[fontId],
            sizePt: clampNum(rawTy.sizePt, 6, 36, 11),
            lineHeight: clampNum(rawTy.lineHeight, 1, 3, 1.45),
            paragraphAlign: ['left', 'center', 'right', 'justify'].indexOf(rawTy.paragraphAlign) >= 0
                ? rawTy.paragraphAlign : 'left',
            paragraphIndentIn: clampNum(rawTy.paragraphIndentIn, 0, 2, 0),
            paragraphSpacingPt: clampNum(rawTy.paragraphSpacingPt, 0, 36, 0),
            hyphenation: c.hyphenation !== false
        };
        var metadata = { fields: Array.isArray(c.customFields) ? c.customFields : [] };
        var header = {
            page: page,
            typography: ty,
            numbering: {
                startPage: Math.max(1, parseInt(c.startPage, 10) || 1),
                pageOffsetStart: Math.max(0, parseInt(c.pageOffsetStart, 10) || 0),
                firstPhysicalPageSide: 'left'
            },
            theme: c.theme || 'default',
            metadata: metadata,
            readMode: true,
            allowScrollMode: c.allowScrollMode !== false,
            mergeFields: synthesizeMergeFields(c, blocksFromContent(c)),
            documentMode: typeof c.documentMode === 'string' ? c.documentMode : ''
        };
        return header;
    }

    function blocksFromContent(c) {
        return Array.isArray(c && c.blocks) ? c.blocks : [];
    }

    function mergeFieldKey(name) {
        return String(name || '').toLowerCase().replace(/[\s_]/g, '');
    }

    var MERGE_COMPUTED = {
        runningheader: 1, runninghead: 1, running: 1, pageside: 1, side: 1, pageno: 1, page: 1,
        pagecount: 1, pages: 1, title: 1, wordcount: 1, wordcountrounded: 1, lines: 1,
        date: 1, publisheddate: 1, time: 1, datetime: 1, authorlastname: 1, authoralias: 1,
        version: 1
    };

    function collectMergeTokens(node, out) {
        if (typeof node === 'string') {
            if (node.indexOf('[') < 0) {
                return;
            }
            var re = /\[([A-Za-z][A-Za-z0-9 _.\-]*)\]/g;
            var m;
            while ((m = re.exec(node)) !== null) {
                var name = m[1].trim();
                var k = mergeFieldKey(name);
                if (!name || MERGE_COMPUTED[k]) {
                    continue;
                }
                if (!out[k]) {
                    out[k] = name;
                }
            }
            return;
        }
        if (Array.isArray(node)) {
            node.forEach(function (item) { collectMergeTokens(item, out); });
            return;
        }
        if (node && typeof node === 'object') {
            Object.keys(node).forEach(function (k) {
                if (k === 'id' || k === 'documentId') {
                    return;
                }
                collectMergeTokens(node[k], out);
            });
        }
    }

    function synthesizeMergeFields(content, blocks) {
        var used = {};
        collectMergeTokens(blocks, used);
        var fields = [];
        var values = {};
        (content.customFields || []).forEach(function (f) {
            if (!f || !f.name) {
                return;
            }
            var name = String(f.name).replace(/^\[|\]$/g, '').trim();
            var k = mergeFieldKey(name);
            if (!name || MERGE_COMPUTED[k]) {
                return;
            }
            values[k] = String(f.value != null ? f.value : '');
            fields.push({ name: name, value: values[k], used: !!used[k] });
        });
        Object.keys(used).forEach(function (k) {
            if (!values[k]) {
                fields.push({ name: used[k], value: '', used: true });
                values[k] = '';
            }
        });
        if (!values.title) {
            fields.forEach(function (row) {
                if (mergeFieldKey(row.name) === 'title' && row.value) {
                    values.title = row.value;
                }
            });
        }
        return { version: 0.1, fields: fields, values: values };
    }

    function mergeFieldValues(header) {
        var values = {};
        if (header.mergeFields && header.mergeFields.values) {
            Object.keys(header.mergeFields.values).forEach(function (k) {
                values[k] = String(header.mergeFields.values[k]);
            });
        }
        if (header.metadata && header.metadata.title) {
            values.title = String(header.metadata.title);
        }
        (header.metadata && header.metadata.fields ? header.metadata.fields : []).forEach(function (f) {
            if (f && f.name) {
                values[mergeFieldKey(f.name)] = String(f.value != null ? f.value : '');
            }
        });
        return values;
    }

    /** Title · Author for a cover spine until a spine block exists. */
    function coverSpineText(values) {
        values = values || {};
        var author = String(values.author || values.authoralias || '').trim();
        return [String(values.title || '').trim(), author].filter(Boolean).join('  ·  ');
    }

    function formatPublishedDate(iso) {
        if (!iso) {
            return '';
        }
        try {
            var d = new Date(iso);
            if (isNaN(d.getTime())) {
                return '';
            }
            return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
        } catch (e) {
            return '';
        }
    }

    function round(n, p) {
        var f = Math.pow(10, p || 0);
        return Math.round(n * f) / f;
    }

    function clampNum(v, lo, hi, def) {
        var n = parseFloat(v);
        if (isNaN(n)) {
            return def;
        }
        return Math.min(hi, Math.max(lo, n));
    }

    function physicalSide(index, firstSide) {
        var odd = index % 2 === 1;
        if (firstSide === 'right') {
            return odd ? 'right' : 'left';
        }
        return odd ? 'left' : 'right';
    }

    function displayPageNo(header, physicalIndex) {
        var start = header.numbering.startPage || 1;
        var offset = header.numbering.pageOffsetStart || 0;
        if (physicalIndex <= offset) {
            return null;
        }
        return start + (physicalIndex - offset - 1);
    }

    var FIELD_RE = /\[([A-Za-z][A-Za-z0-9 _.\-]*)\]/g;

    function resolveFieldValue(name, ctx) {
        var key = mergeFieldKey(name);
        var values = ctx.values || {};
        if (key === 'runningheader' || key === 'runninghead' || key === 'running') {
            return ctx.runningHeader != null ? String(ctx.runningHeader) : '';
        }
        if (key === 'pageside' || key === 'side') {
            if (ctx.side === 'left') {
                return 'Left';
            }
            if (ctx.side === 'right') {
                return 'Right';
            }
            return '';
        }
        if (key === 'pageno' || key === 'page') {
            return ctx.pageNo != null && ctx.pageNo !== '' ? String(ctx.pageNo) : '';
        }
        if (key === 'pagecount' || key === 'pages') {
            return ctx.pageCount != null ? String(ctx.pageCount) : '';
        }
        if (key === 'title') {
            return values.title || '';
        }
        if (key === 'publisheddate') {
            return values.publisheddate || '';
        }
        if (key === 'date') {
            return new Date().toLocaleDateString();
        }
        if (key === 'time') {
            return new Date().toLocaleTimeString();
        }
        if (key === 'datetime') {
            return new Date().toLocaleString();
        }
        if (key === 'version') {
            if (ctx && ctx.keepVersionToken) {
                return null;
            }
            if (ctx && ctx.version) {
                return String(ctx.version);
            }
            return '0.0';
        }
        if (values[key] !== undefined) {
            return values[key];
        }
        return null;
    }

    function resolveFields(text, ctx) {
        if (text == null) {
            return '';
        }
        return String(text).replace(FIELD_RE, function (match, name) {
            var v = resolveFieldValue(name, ctx);
            return v != null ? v : match;
        });
    }

    function resolveFieldsIn(node, ctx) {
        if (!node) {
            return;
        }
        var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
        var texts = [];
        var n;
        while ((n = walker.nextNode())) {
            texts.push(n);
        }
        texts.forEach(function (t) {
            var v = resolveFields(t.nodeValue, ctx);
            if (v !== t.nodeValue) {
                t.nodeValue = v;
            }
        });
    }

    function isDropCapSpan(el) {
        if (!el || !el.classList) {
            return false;
        }
        return el.classList.contains('dropcap') || el.classList.contains('studio-dropcap');
    }

    function cleanDropCapSpan(span) {
        var style = span.getAttribute('style') || '';
        span.removeAttribute('style');
        if (/^[\s;]*(--ts-dc-[\w-]+|float|line-height|color|width|font-size)/i.test(style)) {
            span.setAttribute('style', style);
        }
        Array.prototype.slice.call(span.childNodes).forEach(function (child) {
            if (child.nodeType !== 1) {
                return;
            }
            var tag = child.tagName.toLowerCase();
            if (tag === 'svg') {
                cleanSvgGlyph(child);
            } else if (tag !== 'span') {
                while (child.firstChild) {
                    span.insertBefore(child.firstChild, child);
                }
                span.removeChild(child);
            } else {
                cleanInline(child);
            }
        });
    }

    function cleanSvgGlyph(svg) {
        Array.prototype.slice.call(svg.childNodes).forEach(function (child) {
            if (child.nodeType !== 1) {
                svg.removeChild(child);
                return;
            }
            var tag = child.tagName.toLowerCase();
            if (tag !== 'path') {
                while (child.firstChild) {
                    svg.insertBefore(child.firstChild, child);
                }
                svg.removeChild(child);
            }
        });
    }

    function looksLikeLegacyInlineHtml(value) {
        var s = value == null ? '' : String(value);
        if (!s || s.indexOf('<') === -1) {
            return false;
        }
        return /<(strong|b|em|i|u|code|br|a|span|sup|sub)\b/i.test(s);
    }

    function markdownInlineHasMarkup(value) {
        var s = value == null ? '' : String(value);
        if (!s) {
            return false;
        }
        if (looksLikeLegacyInlineHtml(s)) {
            return true;
        }
        return /(\*\*|__|\*(?!\*)|_(?!_)|~~[^~\n]+~~|\+\+[^+\n]+\+\+|`[^`\n]+`|\[\^\d+\]|\[[^\]]+\]\([^)]+\)|\\[\[(]|\\\(|\n)/.test(s);
    }

    var tslFnCtx = {
        items: [],
        blocks: [],
        occMap: { occs: [], byKey: {} },
        currentBlock: null,
        occIndex: 0
    };
    var FN_MARK_RE = /\[\^(\d+|\*)\]/g;

    function tslCssEscape(s) {
        if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
            return CSS.escape(String(s));
        }
        return String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
    }

    function pickFootnotesFromParsed(parsed) {
        if (!parsed) {
            return [];
        }
        if (parsed.footnotes) {
            return parsed.footnotes;
        }
        if (parsed.document && parsed.document.footnotes) {
            return parsed.document.footnotes;
        }
        return [];
    }

    function normalizeFootnoteItems(raw) {
        var list = [];
        if (!raw) {
            return list;
        }
        if (Array.isArray(raw)) {
            list = raw;
        } else if (Array.isArray(raw.items)) {
            list = raw.items;
        }
        var out = [];
        list.forEach(function (it) {
            if (!it || typeof it !== 'object') {
                return;
            }
            var id = String(it.id || '').trim();
            if (!id) {
                return;
            }
            out.push({
                id: id,
                mark: it.mark != null ? String(it.mark) : '',
                blockId: it.blockId != null ? String(it.blockId) : '',
                index: it.index == null ? -1 : Number(it.index),
                text: it.text != null ? String(it.text) : ''
            });
        });
        return out;
    }

    function footnoteFieldsOf(block) {
        var fields = [];
        if (!block || typeof block !== 'object') {
            return fields;
        }
        var type = block.type || '';
        if (type === 'code' || type === 'footnotes' || type === 'newpage' || type === 'divider'
            || type === 'pageheader' || type === 'pagefooter' || type === 'document'
            || type === 'toc' || type === 'image-index' || type === 'front-cover' || type === 'back-cover'
            || type === 'colophon' || type === 'comic-page' || type === 'poetry') {
            return fields;
        }
        if (block.text) {
            fields.push({ key: 'text', value: String(block.text) });
        }
        if (block.caption) {
            fields.push({ key: 'caption', value: String(block.caption) });
        }
        if (block.title) {
            fields.push({ key: 'title', value: String(block.title) });
        }
        if (type === 'table' && Array.isArray(block.cells)) {
            block.cells.forEach(function (row, ri) {
                if (!Array.isArray(row)) {
                    return;
                }
                row.forEach(function (cell, ci) {
                    fields.push({
                        key: 'cells.' + ri + '.' + ci,
                        value: String(cell != null ? cell : '')
                    });
                });
            });
        }
        return fields;
    }

    function collectFootnoteOccurrences(blocks) {
        var occs = [];
        (blocks || []).forEach(function (block) {
            if (!block) {
                return;
            }
            var index = 0;
            footnoteFieldsOf(block).forEach(function (field) {
                String(field.value || '').replace(FN_MARK_RE, function (full, mark, offset) {
                    if (mark === '*') {
                        return full;
                    }
                    occs.push({
                        blockId: block.id || '',
                        block: block,
                        field: field.key,
                        index: index,
                        mark: String(mark),
                        offset: offset,
                        length: full.length
                    });
                    index += 1;
                    return full;
                });
            });
        });
        return occs;
    }

    function buildFootnoteOccMap(blocks, items) {
        var occs = collectFootnoteOccurrences(blocks);
        var used = {};
        var byKey = {};
        occs.forEach(function (occ, i) {
            var item = null;
            (items || []).forEach(function (it) {
                if (item || used[it.id]) {
                    return;
                }
                if (it.blockId === occ.blockId && Number(it.index) === occ.index) {
                    item = it;
                }
            });
            if (!item) {
                (items || []).forEach(function (it) {
                    if (item || used[it.id]) {
                        return;
                    }
                    if (String(it.mark) === String(occ.mark)) {
                        item = it;
                    }
                });
            }
            if (!item && items && items[i] && !used[items[i].id]) {
                item = items[i];
            }
            occ.id = (item && item.id) || '';
            occ.text = (item && item.text) || '';
            if (occ.id) {
                used[occ.id] = true;
            }
            byKey[(occ.blockId || '') + ':' + occ.index] = occ;
        });
        return { occs: occs, byKey: byKey };
    }

    function beginFootnoteRender(blocks, footnotes) {
        tslFnCtx.blocks = blocks || [];
        tslFnCtx.items = normalizeFootnoteItems(footnotes);
        tslFnCtx.occMap = buildFootnoteOccMap(tslFnCtx.blocks, tslFnCtx.items);
        tslFnCtx.currentBlock = null;
        tslFnCtx.occIndex = 0;
    }

    /* A sliced paged render resumes after other renders may have reset tslFnCtx. */
    function snapshotFootnoteRender() {
        return { blocks: tslFnCtx.blocks, items: tslFnCtx.items, occMap: tslFnCtx.occMap };
    }

    function restoreFootnoteRender(state) {
        tslFnCtx.blocks = state.blocks;
        tslFnCtx.items = state.items;
        tslFnCtx.occMap = state.occMap;
        tslFnCtx.currentBlock = null;
        tslFnCtx.occIndex = 0;
    }

    function withFootnoteBlock(block, fn) {
        var prevBlock = tslFnCtx.currentBlock;
        var prevIdx = tslFnCtx.occIndex;
        tslFnCtx.currentBlock = block || null;
        tslFnCtx.occIndex = 0;
        var result = fn();
        tslFnCtx.currentBlock = prevBlock;
        tslFnCtx.occIndex = prevIdx;
        return result;
    }

    function lookupFootnoteId(block, index, mark) {
        var map = tslFnCtx.occMap;
        if (!map || !block) {
            return '';
        }
        var bid = block.id || '';
        if (map.byKey) {
            var keyed = map.byKey[bid + ':' + index];
            if (keyed && keyed.id) {
                return keyed.id;
            }
        }
        if (!map.occs) {
            return '';
        }
        var fallback = '';
        var i;
        for (i = 0; i < map.occs.length; i++) {
            var occ = map.occs[i];
            if ((occ.blockId || '') !== bid) {
                continue;
            }
            if (Number(occ.index) === index && occ.id) {
                return occ.id;
            }
            if (!fallback && String(occ.mark) === String(mark) && occ.id) {
                fallback = occ.id;
            }
        }
        return fallback;
    }

    function footnoteRefHtml(mark, id) {
        var m = escapeHtml(String(mark));
        return '<sup class="tsl-fn" data-tsl-fn="' + m + '"'
            + (id ? ' data-tsl-fn-id="' + escapeHtml(id) + '"' : '')
            + ' data-tsl-fn-role="ref" role="doc-noteref" tabindex="0">' + m + '</sup>';
    }

    function replaceFootnoteMarks(out) {
        if (!/\[\^/.test(out)) {
            return out;
        }
        var block = tslFnCtx.currentBlock;
        var index = tslFnCtx.occIndex || 0;
        var result = out.replace(/\[\^(\d+)\]/g, function (_, n) {
            var id = lookupFootnoteId(block, index, n);
            index += 1;
            return footnoteRefHtml(n, id);
        });
        tslFnCtx.occIndex = index;
        return result;
    }

    function footnoteBlockKind(block) {
        return block && block.kind === 'endnotes' ? 'endnotes' : 'footnotes';
    }

    function collectFootnotesForBlock(block, allBlocks) {
        var kind = footnoteBlockKind(block);
        var occs = (tslFnCtx.occMap && tslFnCtx.occMap.occs)
            ? tslFnCtx.occMap.occs
            : collectFootnoteOccurrences(allBlocks);
        var start = 0;
        var i;
        if (kind === 'footnotes') {
            for (i = 0; i < (allBlocks || []).length; i++) {
                var b = allBlocks[i];
                if (!b) {
                    continue;
                }
                if (block.id && b.id === block.id) {
                    break;
                }
                if (b.type === 'footnotes') {
                    start = i + 1;
                }
            }
        }
        var allowed = {};
        for (i = start; i < (allBlocks || []).length; i++) {
            var cur = allBlocks[i];
            if (!cur) {
                continue;
            }
            if (block.id && cur.id === block.id) {
                break;
            }
            if (cur.id) {
                allowed[cur.id] = true;
            }
        }
        var out = [];
        occs.forEach(function (occ) {
            if (occ.blockId && allowed[occ.blockId]) {
                out.push(occ);
            }
        });
        return out;
    }

    function footnotesListInnerHtml(entries, header, readMode) {
        if (!entries.length) {
            return '<p class="tsl-footnotes-empty">No footnotes.</p>';
        }
        var html = '<ol class="tsl-footnotes">';
        entries.forEach(function (occ) {
            var mark = escapeHtml(String(occ.mark));
            var idAttr = occ.id ? ' data-tsl-fn-id="' + escapeHtml(occ.id) + '"' : '';
            var savedBlock = tslFnCtx.currentBlock;
            var savedIdx = tslFnCtx.occIndex;
            tslFnCtx.currentBlock = null;
            tslFnCtx.occIndex = 0;
            var body = header
                ? leanInlineHtml(occ.text || '', header, readMode)
                : inlineHtml(occ.text || '');
            tslFnCtx.currentBlock = savedBlock;
            tslFnCtx.occIndex = savedIdx;
            html += '<li class="tsl-footnotes-item" data-tsl-fn="' + mark + '"' + idAttr
                + ' data-tsl-fn-role="note">'
                + '<span class="tsl-footnotes-mark" data-tsl-fn="' + mark + '"' + idAttr
                + ' data-tsl-fn-role="note" role="doc-backlink" tabindex="0">[' + mark + ']</span>'
                + '<div class="tsl-footnotes-text">' + body + '</div></li>';
        });
        return html + '</ol>';
    }

    function renderFootnotesElement(block, ctx) {
        var allBlocks = ctx && ctx.allBlocks ? ctx.allBlocks : tslFnCtx.blocks;
        var entries = collectFootnotesForBlock(block, allBlocks);
        var kind = footnoteBlockKind(block);
        var el = document.createElement('section');
        el.className = 'tsl-block tsl-block--footnotes studio-lean-footnotes';
        el.setAttribute('data-tsl-fn-kind', kind);
        el.setAttribute('role', kind === 'endnotes' ? 'doc-endnotes' : 'doc-footnote');
        el.innerHTML = footnotesListInnerHtml(entries, null, false);
        stampBlockMeta(el, block);
        return el;
    }

    function leanFootnotesBlockHtml(block, allBlocks, header, readMode) {
        var entries = collectFootnotesForBlock(block, allBlocks || tslFnCtx.blocks);
        var kind = footnoteBlockKind(block);
        return '<section' + leanRuleAttrs(block, 'studio-lean-footnotes tsl-block--footnotes')
            + ' data-tsl-fn-kind="' + escapeHtml(kind) + '" role="'
            + (kind === 'endnotes' ? 'doc-endnotes' : 'doc-footnote') + '">'
            + footnotesListInnerHtml(entries, header, readMode)
            + '</section>';
    }

    function findFootnotePeer(root, el) {
        if (!root || !el) {
            return null;
        }
        var id = el.getAttribute('data-tsl-fn-id') || '';
        var mark = el.getAttribute('data-tsl-fn') || '';
        var role = el.getAttribute('data-tsl-fn-role');
        var want = role === 'ref' ? 'note' : 'ref';
        var nodes = root.querySelectorAll('[data-tsl-fn-role="' + want + '"]');
        var i;
        var n;
        var matchId = null;
        var matchMark = null;
        for (i = 0; i < nodes.length; i++) {
            n = nodes[i];
            if (n === el) {
                continue;
            }
            if (id && n.getAttribute('data-tsl-fn-id') === id) {
                if (want === 'note') {
                    if (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) {
                        return n;
                    }
                    if (!matchId) {
                        matchId = n;
                    }
                } else {
                    return n;
                }
            }
            if (!matchMark && mark && n.getAttribute('data-tsl-fn') === mark) {
                matchMark = n;
            }
        }
        return matchId || matchMark;
    }

    function bindFootnoteClicks(root) {
        if (!root || root._tslFnClickBound) {
            return;
        }
        root._tslFnClickBound = true;
        function go(el) {
            var target = findFootnotePeer(root, el);
            if (!target) {
                return;
            }
            navigateToInDocumentAnchor(target, root);
        }
        root.addEventListener('click', function (e) {
            var el = e.target.closest && e.target.closest('[data-tsl-fn-role]');
            if (!el || !root.contains(el)) {
                return;
            }
            e.preventDefault();
            go(el);
        });
        root.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' && e.key !== ' ') {
                return;
            }
            var el = e.target.closest && e.target.closest('[data-tsl-fn-role]');
            if (!el || !root.contains(el)) {
                return;
            }
            e.preventDefault();
            go(el);
        });
    }

    var LAYDOWN_LB = '\uE000';
    var LAYDOWN_MAX_REPEAT = 200;

    function parseLaydownCommand(rest) {
        if (!rest || rest.charAt(0) !== '[' || rest.length < 3) {
            return null;
        }
        var unit = rest.charAt(1);
        if (unit === '\\') {
            return null;
        }
        var j = 2;
        while (j < rest.length) {
            var code = rest.charCodeAt(j);
            if (code < 48 || code > 57) {
                break;
            }
            j += 1;
        }
        if (j === 2 || rest.charAt(j) !== ']') {
            return null;
        }
        return { unit: unit, count: parseInt(rest.slice(2, j), 10), length: j + 1 };
    }

    function parseLaydownLines(src) {
        var text = String(src == null ? '' : src).replace(/\r\n?/g, ' ').replace(/\n/g, ' ').replace(/^\s+/, '');
        var lines = [];
        var current = '';
        var i = 0;
        while (i < text.length) {
            var ch = text.charAt(i);
            if (ch === '\\' && text.charAt(i + 1) === '[') {
                current += LAYDOWN_LB;
                i += 2;
                continue;
            }
            if (ch === '[') {
                var rest = text.slice(i);
                var br = rest.match(/^\[\\(\d*)\]/);
                if (br) {
                    lines.push(current.replace(/\s+$/, ''));
                    current = '';
                    var n = br[1] === '' ? 1 : Math.max(1, Math.min(parseInt(br[1], 10), 20));
                    var k;
                    for (k = 1; k < n; k++) {
                        lines.push('');
                    }
                    i += br[0].length;
                    while (i < text.length && text.charAt(i) === ' ') {
                        i += 1;
                    }
                    continue;
                }
                var sp = rest.match(/^\[sp(\d+)\]/i);
                if (sp) {
                    current += (new Array(Math.min(parseInt(sp[1], 10), LAYDOWN_MAX_REPEAT) + 1)).join(' ');
                    i += sp[0].length;
                    continue;
                }
                var cmd = parseLaydownCommand(rest);
                if (cmd && cmd.count <= LAYDOWN_MAX_REPEAT) {
                    current += (new Array(cmd.count + 1)).join(cmd.unit);
                    i += cmd.length;
                    continue;
                }
                current += '[';
                i += 1;
                continue;
            }
            current += ch;
            i += 1;
        }
        if (current !== '') {
            lines.push(current.replace(/\s+$/, ''));
        }
        return lines;
    }

    function laydownPlainText(src) {
        var s = String(src == null ? '' : src).replace(/\[[^\]]*\]/g, ' ').replace(/\*+/g, '');
        return s.replace(/\s+/g, ' ').trim();
    }

    function laydownLineHtml(line) {
        if (line === '') {
            return '<span class="tsl-poetry-line"></span>';
        }
        var s = String(line).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        s = s.replace(new RegExp(LAYDOWN_LB, 'g'), '[');
        s = s.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
        s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
        return '<span class="tsl-poetry-line">' + s + '</span>';
    }

    function laydownInnerHtml(src) {
        return parseLaydownLines(src).map(laydownLineHtml).join('');
    }

    function poetrySourceB64(src) {
        var s = String(src == null ? '' : src);
        if (!s) {
            return '';
        }
        try {
            return utf8ToB64(s);
        } catch (e) {
            return '';
        }
    }

    function poetrySourceFromB64(b64) {
        if (!b64) {
            return '';
        }
        try {
            return b64ToUtf8(b64);
        } catch (e) {
            return '';
        }
    }

    function poetryPct(value, fallback) {
        var n = Number(value);
        if (!isFinite(n)) {
            n = fallback;
        }
        return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
    }

    function poetryPhotoAlign(block) {
        var align = block && block.align;
        return align === 'center' || align === 'right' ? align : 'left';
    }

    function poetryTextBg(block) {
        var raw = String(block && block.textBg != null ? block.textBg : '').trim().toLowerCase();
        return /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(raw) ? raw : '';
    }

    function poetryTextColor(block) {
        var raw = String(block && block.textColor != null ? block.textColor : '').trim().toLowerCase();
        return /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(raw) ? raw : '';
    }

    function repairImageView(v) {
        var x = Number(v && v.x);
        var y = Number(v && v.y);
        var scale = Number(v && v.scale);
        scale = Math.min(8, Math.max(0.25, isFinite(scale) && scale > 0 ? scale : 1));
        var lim = 120 * scale;
        return {
            x: Math.min(lim, Math.max(-lim, isFinite(x) ? x : 0)),
            y: Math.min(lim, Math.max(-lim, isFinite(y) ? y : 0)),
            scale: scale
        };
    }

    function imageViewTransform(view) {
        var v = repairImageView(view);
        return 'translate(' + v.x + '%,' + v.y + '%) scale(' + v.scale + ')';
    }

    function imageViewIsDefault(view) {
        var v = repairImageView(view);
        return v.x === 0 && v.y === 0 && v.scale === 1;
    }

    function imageViewFromImg(img) {
        if (!img || !img.getAttribute) {
            return repairImageView(null);
        }
        return repairImageView({
            x: img.getAttribute('data-image-view-x'),
            y: img.getAttribute('data-image-view-y'),
            scale: img.getAttribute('data-image-view-scale')
        });
    }

    function imageViewAttrHtml(view) {
        var v = repairImageView(view);
        if (imageViewIsDefault(v)) {
            return '';
        }
        return ' data-image-view-x="' + v.x + '" data-image-view-y="' + v.y
            + '" data-image-view-scale="' + v.scale + '" style="transform:' + imageViewTransform(v) + '"';
    }

    function applyImageViewToImg(img, view) {
        if (!img) {
            return;
        }
        var v = repairImageView(view);
        if (imageViewIsDefault(v)) {
            img.style.transform = '';
            img.removeAttribute('data-image-view-x');
            img.removeAttribute('data-image-view-y');
            img.removeAttribute('data-image-view-scale');
            return;
        }
        img.style.transform = imageViewTransform(v);
        img.setAttribute('data-image-view-x', String(v.x));
        img.setAttribute('data-image-view-y', String(v.y));
        img.setAttribute('data-image-view-scale', String(v.scale));
    }

    function storeImageView(block, view) {
        if (!block) {
            return;
        }
        var v = repairImageView(view);
        if (imageViewIsDefault(v)) {
            delete block.imageView;
        } else {
            block.imageView = v;
        }
    }

    function poetryPhotoBox(block) {
        return {
            x: poetryPct(block && block.textX, 8),
            y: poetryPct(block && block.textY, 8),
            w: Math.max(8, poetryPct(block && block.textW, 84)),
            h: Math.max(8, poetryPct(block && block.textH, 40)),
            align: poetryPhotoAlign(block)
        };
    }

    function poetryPhotoInnerHtml(block, linesHtml) {
        var photo = String(block && block.src != null ? block.src : '');
        if (!photo) {
            return linesHtml;
        }
        var box = poetryPhotoBox(block);
        var bg = poetryTextBg(block);
        var color = poetryTextColor(block);
        var pos = '--tsl-poetry-x:' + box.x + '%;--tsl-poetry-y:' + box.y + '%;--tsl-poetry-w:' + box.w + '%;--tsl-poetry-h:' + box.h + '%';
        if (bg) pos += ';background-color:' + bg;
        if (color) pos += ';color:' + color;
        return '<div class="tsl-poetry-photo" data-poetry-photo="1" data-poetry-align="' + box.align + '">'
            + '<img src="' + escapeHtml(photo) + '" alt=""' + imageViewAttrHtml(block && block.imageView) + '>'
            + '<div class="tsl-poetry-text" data-poetry-align="' + box.align + '" style="' + pos + '">'
            + linesHtml + '</div></div>';
    }

    function stampPoetryPhotoAttrs(el, block) {
        var photo = String(block && block.src != null ? block.src : '');
        if (!photo) {
            return;
        }
        var box = poetryPhotoBox(block);
        el.setAttribute('data-poetry-photo', '1');
        el.setAttribute('data-poetry-align', box.align);
        el.setAttribute('data-tsl-poetry-x', String(box.x));
        el.setAttribute('data-tsl-poetry-y', String(box.y));
        el.setAttribute('data-tsl-poetry-w', String(box.w));
        el.setAttribute('data-tsl-poetry-h', String(box.h));
        var bg = poetryTextBg(block);
        if (bg) el.setAttribute('data-tsl-poetry-bg', bg);
        else el.removeAttribute('data-tsl-poetry-bg');
        var color = poetryTextColor(block);
        if (color) el.setAttribute('data-tsl-poetry-color', color);
        else el.removeAttribute('data-tsl-poetry-color');
        var photoImg = el.querySelector('.tsl-poetry-photo img');
        applyImageViewToImg(photoImg, block && block.imageView);
    }

    function renderPoetryElement(block) {
        var el = document.createElement('section');
        var src = String(block && block.source != null ? block.source : '');
        el.className = 'tsl-block tsl-block--poetry studio-lean-poetry';
        el.setAttribute('role', 'doc-poem');
        var b64 = poetrySourceB64(src);
        if (b64) {
            el.setAttribute('data-tsl-laydown-b64', b64);
        }
        el.innerHTML = poetryPhotoInnerHtml(block, laydownInnerHtml(src));
        stampPoetryPhotoAttrs(el, block);
        var label = parseLaydownLines(src).join('\n').replace(/\s+$/, '');
        if (label) {
            el.setAttribute('aria-label', label);
        }
        stampBlockMeta(el, block);
        return el;
    }

    function leanPoetryBlockHtml(block) {
        var src = String(block && block.source != null ? block.source : '');
        var b64 = poetrySourceB64(src);
        var b64Attr = b64 ? ' data-tsl-laydown-b64="' + escapeHtml(b64) + '"' : '';
        var label = parseLaydownLines(src).join('\n').replace(/\s+$/, '');
        var labelAttr = label ? ' aria-label="' + escapeHtml(label) + '"' : '';
        var photoAttrs = '';
        if (block && block.src) {
            var box = poetryPhotoBox(block);
            photoAttrs = ' data-poetry-photo="1" data-poetry-align="' + box.align + '"'
                + ' data-tsl-poetry-x="' + box.x + '" data-tsl-poetry-y="' + box.y + '"'
                + ' data-tsl-poetry-w="' + box.w + '" data-tsl-poetry-h="' + box.h + '"';
            var bg = poetryTextBg(block);
            if (bg) photoAttrs += ' data-tsl-poetry-bg="' + bg + '"';
            var color = poetryTextColor(block);
            if (color) photoAttrs += ' data-tsl-poetry-color="' + color + '"';
        }
        return '<section' + leanRuleAttrs(block, 'studio-lean-poetry tsl-block--poetry')
            + b64Attr + photoAttrs + labelAttr + ' role="doc-poem">'
            + poetryPhotoInnerHtml(block, laydownInnerHtml(src)) + '</section>';
    }

    /** Matches one HTML tag (or comment) in block text; `<code>…</code>` is taken whole so markdown never applies inside it. */
    var INLINE_HTML_TOKEN_RE = /<code\b[^>]*>[\s\S]*?<\/code\s*>|<!--[\s\S]*?-->|<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^<>]*)?\/?>/g;

    /**
     * Studio inline markdown → HTML (small subset); then sanitized like authored HTML.
     * Text that already contains HTML tags still gets markdown: tags are held aside as opaque
     * slots (so `*`/`_` in attributes are untouched), markdown runs on the surrounding text, and
     * the tags are restored before sanitizing. Authored entities are kept, and newlines in HTML
     * text stay as whitespace, as before.
     */
    function markdownInlineToHtml(raw) {
        var s = String(raw || '');
        if (!s) {
            return '';
        }
        var hasHtml = INLINE_HTML_TOKEN_RE.test(s);
        INLINE_HTML_TOKEN_RE.lastIndex = 0;
        var tagSlots = [];
        if (hasHtml) {
            s = s.replace(INLINE_HTML_TOKEN_RE, function (tag) {
                tagSlots.push(tag);
                return '\x02TSL_TAG' + (tagSlots.length - 1) + '\x02';
            });
        }
        var codeSlots = [];
        s = s.replace(/`([^`\n]+)`/g, function (_, inner) {
            var key = '\x01TSL_CODE' + codeSlots.length + '\x01';
            codeSlots.push('<code class="tsl-md-code">' + (hasHtml ? inner.replace(/</g, '&lt;').replace(/>/g, '&gt;') : escapeHtml(inner)) + '</code>');
            return key;
        });
        var out = hasHtml ? s : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        out = replaceFootnoteMarks(out);
        out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, href) {
            return '<a href="' + escapeHtml(href) + '">' + label + '</a>';
        });
        /* Markers must flank the text (not whitespace, not a longer run) so a
           dedication such as "*** ~ To Zita ~ ***" stays literal. */
        out = out.replace(/(?<!\*)\*\*\*(?!\*|\s)(.+?)(?<!\*|\s)\*\*\*(?!\*)/g, '<strong><em>$1</em></strong>');
        out = out.replace(/(?<!\*)\*\*(?!\*|\s)(.+?)(?<!\*|\s)\*\*(?!\*)/g, '<strong>$1</strong>');
        out = out.replace(/__(.+?)__/g, '<strong>$1</strong>');
        out = out.replace(/~~(.+?)~~/g, '<span class="tsl-md-strike">$1</span>');
        out = out.replace(/\+\+(.+?)\+\+/g, '<u>$1</u>');
        out = out.replace(/(?<!\*)\*(?!\*|\s)(.+?)(?<!\*|\s)\*(?!\*)/g, '<em>$1</em>');
        out = out.replace(/(?<![A-Za-z0-9])_([^_\n]+)_(?![A-Za-z0-9])/g, '<em>$1</em>');
        codeSlots.forEach(function (html, i) {
            out = out.replace('\x01TSL_CODE' + i + '\x01', html);
        });
        if (hasHtml) {
            out = out.replace(/\x02TSL_TAG(\d+)\x02/g, function (_, i) {
                return tagSlots[+i];
            });
        } else {
            out = out.replace(/\n/g, '<br>');
        }
        return sanitizeInlineHtmlFragment(out);
    }

    function sanitizeInlineHtmlFragment(s) {
        if (!s) {
            return '';
        }
        var doc = new DOMParser().parseFromString('<div>' + s + '</div>', 'text/html');
        var allowed = { b: 1, strong: 1, i: 1, em: 1, u: 1, a: 1, br: 1, span: 1, sup: 1, sub: 1, code: 1 };
        var dropWithContent = { script: 1, style: 1, template: 1, iframe: 1, object: 1, embed: 1, noscript: 1 };
        function cleanInline(node) {
            var kids = Array.prototype.slice.call(node.childNodes);
            kids.forEach(function (child) {
                if (child.nodeType === 1) {
                    var tag = child.tagName.toLowerCase();
                    Array.prototype.slice.call(child.attributes).forEach(function (attr) {
                        if (/^on/i.test(attr.name)) {
                            child.removeAttribute(attr.name);
                        }
                    });
                    if (tag === 'span' && isDropCapSpan(child)) {
                        cleanDropCapSpan(child);
                        return;
                    }
                    if (tag === 'span' && child.classList.contains('studio-dropcap-rest')) {
                        cleanInline(child);
                        return;
                    }
                    if (dropWithContent[tag]) {
                        node.removeChild(child);
                    } else if (!allowed[tag]) {
                        // Unwrap, then clean what was inside (it is now a direct child of node).
                        var holder = child.ownerDocument.createElement('span');
                        while (child.firstChild) {
                            holder.appendChild(child.firstChild);
                        }
                        cleanInline(holder);
                        while (holder.firstChild) {
                            node.insertBefore(holder.firstChild, child);
                        }
                        node.removeChild(child);
                    } else {
                        if (tag === 'a') {
                            var href = child.getAttribute('href') || '';
                            if (/^\s*javascript:/i.test(href)) {
                                child.removeAttribute('href');
                            } else if (/^https?:/i.test(href)) {
                                child.setAttribute('rel', 'noopener noreferrer');
                                child.setAttribute('target', '_blank');
                            }
                        }
                        cleanInline(child);
                    }
                }
            });
        }
        cleanInline(doc.body);
        return doc.body.innerHTML;
    }

    function inlineHtml(text) {
        var s = String(text || '');
        if (!s) {
            return '';
        }
        if (markdownInlineHasMarkup(s)) {
            return markdownInlineToHtml(s);
        }
        return sanitizeInlineHtmlFragment(s);
    }

    var TSL_LAYOUT_BREAK_TYPES = {
        pageheader: 1, pagefooter: 1, newpage: 1, document: 1,
        'manuscript-title': 1, 'image-index': 1, 'full-page': 1, 'front-cover': 1, 'back-cover': 1,
        'comic-page': 1, paywall: 1, toc: 1, index: 1
    };

    /* -----------------------------------------------------------------------
     * TSL block ruleset — interpreted from the specification, not hard-coded.
     *
     * Source of truth: spec/tsl-spec.tsl §5 (properties common to all blocks),
     * §5.2 (cols), §5.5 (scalar and enum constraints), §6 (block types); the
     * option surface is the one demonstrated in spec/*.tsl and examples/*.tsl.
     *
     * Each property rule declares:
     *   values  allowed enum values (anything else falls back to def)
     *   type    'boolean' | 'int' | 'string' for non-enum values
     *   min/max integer range; out of range → def, or clamped when clamp: true
     *   maxLength strings longer than this are cut (an empty string is a value)
     *   def     the spec default when omitted or invalid
     *   cls     rule-class prefix: value v maps to class "<cls>-<v>"; tsl.css
     *           imposes the rule for that class (e.g. full-page hAlign center →
     *           .halign-center). Renderers never write the presentation values.
     *   cssVar  continuous values map to a CSS custom property instead of a
     *           class; tsl.css consumes the variable.
     *   emitDefault false → the default value emits no class, so the inherited
     *           document rule (e.g. typography.paragraphAlign) keeps applying.
     *   forces  boolean rule: when true, the named property's class is emitted even
     *           at its default (paragraph alignOverride → align wins over the preset).
     *   flag    boolean rule: class emitted when the value is true.
     *   attr    value maps to an attribute (formatted by format, see TSL_RULE_FORMAT).
     *   derive  the value is derived from block content, not read from a property
     *           (see TSL_RULE_DERIVE); e.g. spec §6.2 empty paragraph → no indent.
     *   normalize  type 'object': the stored value is normalised by a named function
     *           (see TSL_RULE_NORMALIZE) — null means off; a flag fires when it is set.
     *   blankIsDefault  type 'string': a blank value ('' / whitespace) uses def.
     *   renderers  limit the class/var/attr mapping to these renderers ('paged', 'lean');
     *           the value still resolves everywhere. Omit to map in every renderer.
     *
     * The ruleset is extensible: hosts (the lab) call TalesmithTsl.defineBlockRules()
     * to replace or extend rules per type without forking the player — see below.
     *
     * Source blocks are never mutated (spec §11.3: preserve properties for
     * round-trip); resolveBlockRules() returns a validated view.
     * --------------------------------------------------------------------- */
    var TSL_ALIGN_VALUES = ['left', 'center', 'right', 'justify'];
    var TSL_BLOCK_RULES = {
        common: {
            align: { values: TSL_ALIGN_VALUES, def: 'left', cls: 'align', emitDefault: false },
            cols: { values: [1, 2], def: 2 },
            theme: { values: [null, 'default', 'serif', 'dark', 'compact'], def: null }
        },
        types: {
            // §6.2 Body text. alignOverride (Studio round-trip, spec/specification-0.1.tsl):
            // the block's own align wins over typography.paragraphAlign, even when left.
            paragraph: {
                alignOverride: { type: 'boolean', def: false, forces: 'align' },
                noIndent: { derive: 'emptyText', type: 'boolean', def: false, flag: 'no-indent' },
                // Studio drop cap: block.dropCap is the Studio object { lines, style, characters,
                // includeLeadingPunctuation, spacingEm, opticalMargin, alignBaseline, uppercase,
                // variant, capStyle } (or a 1–3 line count / JSON string from a lean comment);
                // null / false / 0 = off. The resolved value is the normalised spec (normalizeDropCap).
                // Both renderers draw the cap (buildDropCapInner); in Pages only the first fragment
                // of a split paragraph keeps dropCap (continuations are cleared in pagination).
                dropCap: { type: 'object', normalize: 'dropCap', def: null, flag: 'studio-has-dropcap' },
                // Text that already carries a Studio drop-cap span (Studio-baked lean HTML).
                dropCapMarkup: { derive: 'dropCapMarkup', type: 'boolean', def: false, flag: 'studio-has-dropcap' }
            },
            // §6.1 Document title. Presentation is the common rules (align, cols, theme) plus
            // .tsl-block--title / .studio-lean-title in tsl.css; role=doc-title is semantics.
            // Optional subtitle is a deck under the title; omitted when blank.
            title: {
                subtitle: { type: 'string', def: '', emitDefault: false }
            },
            // Subtitle: deck or tagline under the title. Common rules only; role=doc-subtitle.
            subtitle: {},
            // §6.3–6.5 Headings. number is the outline label ("1", "1.2"); spec/specification-0.1.tsl.
            // Optional subheading sits under the heading and is omitted when blank.
            h1: {
                number: { type: 'string', def: null, attr: 'data-heading-number', format: 'headingNumber' },
                sink: {
                    values: ['none', 'top-third', 'half', 'bottom-third'],
                    def: 'none',
                    cls: 'sink',
                    emitDefault: false
                },
                subheading: { type: 'string', def: '', emitDefault: false },
                headpiece: { type: 'string', def: '', emitDefault: false },
                headpieceWidth: { type: 'int', min: 12, max: 100, clamp: true, def: 32, cssVar: '--tsl-headpiece-width', unit: '%' }
            },
            h2: {
                number: { type: 'string', def: null, attr: 'data-heading-number', format: 'headingNumber' },
                subheading: { type: 'string', def: '', emitDefault: false }
            },
            h3: {
                number: { type: 'string', def: null, attr: 'data-heading-number', format: 'headingNumber' },
                subheading: { type: 'string', def: '', emitDefault: false }
            },
            'full-page': {
                hAlign: { values: ['left', 'center', 'right'], def: 'center', cls: 'halign' },
                vAlign: { values: ['top', 'center', 'bottom'], def: 'center', cls: 'valign' },
                layout: {
                    values: ['basic', 'title', 'title-page', 'copyright', 'dedication', 'epigraph', 'vignette'],
                    def: 'basic',
                    cls: 'layout',
                    emitDefault: false
                },
                width: { type: 'int', min: 12, max: 100, clamp: true, def: 40, cssVar: '--tsl-vignette-width', unit: '%' }
            },
            bullet: {
                bulletStyle: {
                    values: ['disc', 'circle', 'square', 'dash', 'number', 'lower-alpha', 'upper-alpha'],
                    def: 'disc',
                    cls: 'bullet'
                }
            },
            todo: { checked: { type: 'boolean', def: false } },
            table: { header: { type: 'boolean', def: true } },
            image: {
                width: { type: 'int', min: 10, max: 100, clamp: true, def: 100, cssVar: '--tsl-image-width', unit: '%' }
            },
            // Colophon: ornamental author/printer mark (image or SVG). Defaults to
            // centre at 40% of the column; not a layout break and not an image-index entry.
            colophon: {
                align: { values: TSL_ALIGN_VALUES, def: 'center', cls: 'align', emitDefault: true },
                width: { type: 'int', min: 10, max: 100, clamp: true, def: 40, cssVar: '--tsl-colophon-width', unit: '%' }
            },
            pageheader: { side: { values: ['any', 'left', 'right'], def: 'any' } },
            pagefooter: { side: { values: ['any', 'left', 'right'], def: 'any' } },
            toc: {
                maxLevel: { type: 'int', min: 1, max: 3, def: 3 },
                leader: { type: 'string', maxLength: 4, def: '.' }
            },
            'image-index': { leader: { type: 'string', maxLength: 4, def: '.' } },
            index: {
                leader: { type: 'string', maxLength: 4, def: '.' },
                headings: { values: ['none', 'alpha', 'line', 'space'], def: 'alpha' }
            },
            footnotes: {
                kind: { values: ['footnotes', 'endnotes'], def: 'footnotes', cls: 'kind' }
            },
            'manuscript-title': { kind: { values: ['novel', 'short-story', 'poem'], def: 'novel', cls: 'kind' } },
            // §6.6 Block quotation: common rules + .tsl-block--quote (tsl.css).
            quote: {},
            // §6.7 Preformatted text: plain text only, HTML not interpreted; common rules +
            // .tsl-block--code / .studio-lean-code (tsl.css).
            code: {},
            // §6.8 Callout. icon: single emoji or short text prefix, not a URL (spec §5.5);
            // default light-bulb. Blank uses the default; lab can set def '' to hide icons.
            aside: { icon: { type: 'string', def: '\uD83D\uDCA1', blankIsDefault: true } },
            // §6.11 Horizontal rule / §6.12 Page break: no extra fields; common rules only.
            divider: {},
            newpage: {
                breakTo: { values: ['page', 'verso', 'recto', 'spread'], def: 'page', emitDefault: false }
            },
            // §6.17 Cover image: src is content. expanded (§5.5, §12.3) is Studio editor state —
            // true selects the full-bleed cover layout in Studio, false only collapses editor
            // chrome — so it is validated for round-trip but maps to no player class. The
            // full-bleed page itself is pagination (startPage fullBleed), not a block property.
            'front-cover': { expanded: { type: 'boolean', def: true } },
            'back-cover': { expanded: { type: 'boolean', def: true } },
            // Comic page: layout tree + image map; expanded is editor chrome only (no reader class).
            'comic-page': { expanded: { type: 'boolean', def: true } },
            // §6.21 Embed another document: documentId / title are references, not presentation;
            // players skip the block (not flattened inside .tsl export).
            document: {},
            // §6.22 Paywall marker: text is content; roles (§5.5) gate publishing and are not
            // enforced by this player. Common rules only.
            paywall: {},
            // §6.23 Screenplay, stage and Math (Studio extensions: block-editor-script.js,
            // block-editor-stage.js, block-editor-math.js). text / character / source and the
            // scene-number labels are content; only the props below are presentation. Layout
            // (insets, casing) lives in tsl.css keyed on the per-type class.
            'script-scene': {
                // Studio: showSceneNumbers prints sceneNumberLeft / sceneNumberRight in the margins.
                showSceneNumbers: { type: 'boolean', def: false, flag: 'tsl-scene-numbered' }
            },
            'script-action': {},
            'script-character': {},
            'script-dialogue': {},
            'script-parenthetical': {},
            'script-transition': {},
            'script-shot': {},
            'stage-scene': {},
            'stage-action': {},
            'stage-direction': {},
            'stage-speech': {},
            mathml: {
                // Studio normalise: display !== false (block layout); false sets the math inline.
                display: { type: 'boolean', def: true, flag: 'tsl-math-display' },
                // Editor state only (source panel open); validated for round-trip, no class.
                sourceExpanded: { type: 'boolean', def: false }
            },
            // Poetry: laydown source is content; sourceExpanded is Studio editor chrome only.
            poetry: {
                sourceExpanded: { type: 'boolean', def: true }
            }
        }
    };

    /** Named content derivations for derive: rules (a rule may also pass a function). */
    var TSL_RULE_DERIVE = {
        // spec §6.2: "Empty text suppresses paragraph indent in the player."
        emptyText: function (block) { return !plainText(block && block.text); },
        // Studio-baked drop-cap span already inside the text.
        dropCapMarkup: function (block) {
            return /class="[^"]*(?:dropcap|studio-dropcap)/i.test(String((block && block.text) || ''));
        }
    };

    /** Named normalisers for normalize: rules (a rule may also pass a function). Return null for off. */
    var TSL_RULE_NORMALIZE = {
        dropCap: function (raw) { return parseDropCapComment(raw); }
    };

    /** Named value formatters for attr: rules (a rule may also pass a function). */
    var TSL_RULE_FORMAT = {
        headingNumber: function (v) { return headingNumberLabel(v); }
    };

    function cloneRule(rule) {
        var out = {};
        Object.keys(rule).forEach(function (k) {
            out[k] = Array.isArray(rule[k]) ? rule[k].slice() : rule[k];
        });
        return out;
    }

    function cloneRuleGroup(group) {
        var out = {};
        Object.keys(group || {}).forEach(function (k) { out[k] = cloneRule(group[k]); });
        return out;
    }

    var TSL_BLOCK_RULES_SPEC = {
        common: cloneRuleGroup(TSL_BLOCK_RULES.common),
        types: {}
    };
    Object.keys(TSL_BLOCK_RULES.types).forEach(function (t) {
        TSL_BLOCK_RULES_SPEC.types[t] = cloneRuleGroup(TSL_BLOCK_RULES.types[t]);
    });
    var TSL_RULE_DERIVE_SPEC = Object.assign({}, TSL_RULE_DERIVE);
    var TSL_RULE_FORMAT_SPEC = Object.assign({}, TSL_RULE_FORMAT);
    var TSL_RULE_NORMALIZE_SPEC = Object.assign({}, TSL_RULE_NORMALIZE);

    function mergeRuleGroup(target, patch, replace) {
        if (replace) {
            Object.keys(target).forEach(function (k) { delete target[k]; });
        }
        Object.keys(patch || {}).forEach(function (prop) {
            var r = patch[prop];
            if (r === null || r === false) {
                delete target[prop];
                return;
            }
            target[prop] = target[prop] && !replace
                ? Object.assign(cloneRule(target[prop]), r)
                : cloneRule(r);
        });
    }

    /**
     * Extensibility hook (used by lab/lab-rules.js). Patch the live ruleset:
     *   defineBlockRules({
     *     common: { prop: rule },                    // rules for every block type
     *     types:  { paragraph: { prop: rule } },     // per-type rules; null removes a type
     *     derive: { name: function (block) {…} },    // named derivations for derive:
     *     format: { name: function (value) {…} },    // named formatters for attr:
     *     normalize: { name: function (raw) {…} }    // named normalisers for normalize:
     *   }, { replace: false })
     * Per property, a rule object is merged onto the existing rule (so { def: 'justify' }
     * only changes the default); null removes the property. With { replace: true } each
     * group named in the patch is replaced wholesale. Renderers read the live ruleset, so
     * re-render (TalesmithTsl.display) after defining rules on an already-shown document.
     */
    function defineBlockRules(patch, opts) {
        patch = patch || {};
        var replace = !!(opts && opts.replace);
        if (patch.common) {
            mergeRuleGroup(TSL_BLOCK_RULES.common, patch.common, replace);
        }
        Object.keys(patch.types || {}).forEach(function (t) {
            if (patch.types[t] === null) {
                delete TSL_BLOCK_RULES.types[t];
                return;
            }
            TSL_BLOCK_RULES.types[t] = TSL_BLOCK_RULES.types[t] || {};
            mergeRuleGroup(TSL_BLOCK_RULES.types[t], patch.types[t], replace);
        });
        Object.assign(TSL_RULE_DERIVE, patch.derive || {});
        Object.assign(TSL_RULE_FORMAT, patch.format || {});
        Object.assign(TSL_RULE_NORMALIZE, patch.normalize || {});
        tslRuleIssuesSeen = {};
        return TSL_BLOCK_RULES;
    }

    /** Drop every override and return to the ruleset interpreted from the spec. */
    function resetBlockRules() {
        mergeRuleGroup(TSL_BLOCK_RULES.common, TSL_BLOCK_RULES_SPEC.common, true);
        Object.keys(TSL_BLOCK_RULES.types).forEach(function (t) { delete TSL_BLOCK_RULES.types[t]; });
        Object.keys(TSL_BLOCK_RULES_SPEC.types).forEach(function (t) {
            TSL_BLOCK_RULES.types[t] = cloneRuleGroup(TSL_BLOCK_RULES_SPEC.types[t]);
        });
        Object.keys(TSL_RULE_DERIVE).forEach(function (k) { delete TSL_RULE_DERIVE[k]; });
        Object.assign(TSL_RULE_DERIVE, TSL_RULE_DERIVE_SPEC);
        Object.keys(TSL_RULE_FORMAT).forEach(function (k) { delete TSL_RULE_FORMAT[k]; });
        Object.assign(TSL_RULE_FORMAT, TSL_RULE_FORMAT_SPEC);
        Object.keys(TSL_RULE_NORMALIZE).forEach(function (k) { delete TSL_RULE_NORMALIZE[k]; });
        Object.assign(TSL_RULE_NORMALIZE, TSL_RULE_NORMALIZE_SPEC);
        tslRuleIssuesSeen = {};
        return TSL_BLOCK_RULES;
    }

    function ruleNamedFn(registry, ref) {
        return typeof ref === 'function' ? ref : (ref ? registry[ref] : null);
    }

    /** A rule value as display text, through the rule's format ('' when unset). */
    function ruleFormatValue(rule, value) {
        if (!rule || value === null || value === undefined) {
            return '';
        }
        var fmt = ruleNamedFn(TSL_RULE_FORMAT, rule.format);
        var out = fmt ? fmt(value) : value;
        return out === null || out === undefined ? '' : String(out);
    }

    /** Resolved + formatted value of one rule property for a block ('' when the type has no such rule). */
    function blockRuleText(block, prop) {
        var b = block || {};
        return ruleFormatValue(ruleSetForType(b.type)[prop], resolveBlockRules(b).props[prop]);
    }

    var tslRuleIssuesSeen = {};

    function reportRuleIssue(block, prop, value, used) {
        var key = (block && block.type) + '.' + prop + '=' + String(value);
        if (tslRuleIssuesSeen[key]) {
            return;
        }
        tslRuleIssuesSeen[key] = 1;
        if (typeof console !== 'undefined' && console.warn) {
            console.warn('[tsl] block ' + ((block && block.id) || '?') + ' (' + (block && block.type)
                + '): ' + prop + '=' + JSON.stringify(value) + ' is outside the spec; using ' + JSON.stringify(used));
        }
    }

    function ruleSetForType(type) {
        var own = TSL_BLOCK_RULES.types[type] || {};
        var out = {};
        Object.keys(TSL_BLOCK_RULES.common).forEach(function (k) { out[k] = TSL_BLOCK_RULES.common[k]; });
        Object.keys(own).forEach(function (k) { out[k] = own[k]; });
        return out;
    }

    function validateRuleValue(rule, raw) {
        if (raw === undefined || raw === null || (raw === '' && rule.type !== 'string')
            || (rule.blankIsDefault && typeof raw === 'string' && !raw.trim())) {
            return { value: rule.def, ok: true, omitted: true };
        }
        if (rule.type === 'object' && rule.normalize) {
            var norm = ruleNamedFn(TSL_RULE_NORMALIZE, rule.normalize);
            var nv = norm ? norm(raw) : raw;
            return { value: nv === null || nv === undefined ? rule.def : nv, ok: true };
        }
        if (rule.values) {
            var v = raw;
            if (typeof v === 'string') {
                v = v.toLowerCase();
            }
            if (rule.values.indexOf(v) < 0 && typeof rule.values[0] === 'number') {
                v = Number(raw);
            }
            return rule.values.indexOf(v) >= 0 ? { value: v, ok: true } : { value: rule.def, ok: false };
        }
        if (rule.type === 'boolean') {
            return typeof raw === 'boolean' ? { value: raw, ok: true } : { value: !!raw, ok: false };
        }
        if (rule.type === 'int') {
            var n = parseInt(raw, 10);
            if (!isFinite(n)) {
                return { value: rule.def, ok: false };
            }
            if (n >= rule.min && n <= rule.max) {
                return { value: n, ok: n === Number(raw) };
            }
            return { value: rule.clamp ? Math.min(rule.max, Math.max(rule.min, n)) : rule.def, ok: false };
        }
        if (rule.type === 'string') {
            var s = String(raw);
            return rule.maxLength && s.length > rule.maxLength
                ? { value: s.slice(0, rule.maxLength), ok: false }
                : { value: s, ok: true };
        }
        return { value: raw, ok: true };
    }

    /**
     * Validate a block's spec properties. Returns
     * { type, props: { name: value }, omitted: { name: true }, issues: [ { prop, value, used } ] }.
     */
    function resolveBlockRules(block) {
        var type = (block && block.type) || 'paragraph';
        var rules = ruleSetForType(type);
        var out = { type: type, props: {}, omitted: {}, issues: [] };
        Object.keys(rules).forEach(function (prop) {
            var derive = ruleNamedFn(TSL_RULE_DERIVE, rules[prop].derive);
            if (rules[prop].derive) {
                out.props[prop] = validateRuleValue(rules[prop], derive ? derive(block || {}) : undefined).value;
                return;
            }
            var raw = block ? block[prop] : undefined;
            var r = validateRuleValue(rules[prop], raw);
            out.props[prop] = r.value;
            if (r.omitted) {
                out.omitted[prop] = true;
            }
            if (!r.ok && !r.omitted) {
                out.issues.push({ prop: prop, value: raw, used: r.value });
                reportRuleIssue(block, prop, raw, r.value);
            }
        });
        if (type === 'full-page' && out.props.layout === 'copyright') {
            if (out.omitted.hAlign) {
                out.props.hAlign = 'left';
            }
            if (out.omitted.vAlign) {
                out.props.vAlign = 'bottom';
            }
        }
        return out;
    }

    function ruleClassToken(value) {
        return String(value).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    }

    /** Map a block's validated properties to CSS rule classes and CSS variables. */
    function blockRuleMapping(block, opts) {
        opts = opts || {};
        var resolved = resolveBlockRules(block);
        var rules = ruleSetForType(resolved.type);
        var classes = [];
        var vars = {};
        var attrs = {};
        var forced = {};
        Object.keys(rules).forEach(function (prop) {
            if (rules[prop].forces && resolved.props[prop] === true) {
                forced[rules[prop].forces] = true;
            }
        });
        Object.keys(rules).forEach(function (prop) {
            var rule = rules[prop];
            var value = resolved.props[prop];
            if (rule.renderers && opts.renderer && rule.renderers.indexOf(opts.renderer) < 0) {
                return;
            }
            if (rule.cls && value !== null && value !== undefined) {
                var emitDefault = opts.emitDefaults || forced[prop] || rule.emitDefault !== false;
                if (emitDefault || value !== rule.def) {
                    classes.push(rule.cls + '-' + ruleClassToken(value));
                }
            }
            if (rule.flag && (value === true || (rule.type === 'object' && value))
                && classes.indexOf(rule.flag) < 0) {
                classes.push(rule.flag);
            }
            if (rule.cssVar && !resolved.omitted[prop]) {
                vars[rule.cssVar] = value + (rule.unit || '');
            }
            if (rule.attr) {
                var out = ruleFormatValue(rule, value);
                if (out !== '') {
                    attrs[rule.attr] = out;
                }
            }
        });
        return { classes: classes, vars: vars, attrs: attrs, props: resolved.props, issues: resolved.issues };
    }

    /** DOM renderer: stamp rule classes + variables onto a rendered block element. */
    function applyBlockRules(el, block, opts) {
        if (!el || !block) {
            return el;
        }
        var map = blockRuleMapping(block, Object.assign({ renderer: 'paged' }, opts));
        map.classes.forEach(function (c) { el.classList.add(c); });
        Object.keys(map.vars).forEach(function (k) { el.style.setProperty(k, map.vars[k]); });
        Object.keys(map.attrs).forEach(function (k) { el.setAttribute(k, map.attrs[k]); });
        return el;
    }

    /** Lean HTML renderer: class="…" (and style="--var:…") attribute string. */
    function leanRuleAttrs(block, baseClasses, opts) {
        var map = blockRuleMapping(block, Object.assign({ renderer: 'lean' }, opts));
        var base = String(baseClasses || '').split(/\s+/).filter(Boolean);
        var cls = base.concat(map.classes.filter(function (c) { return base.indexOf(c) < 0; })).join(' ');
        var attrs = cls ? ' class="' + escapeHtml(cls) + '"' : '';
        var vars = Object.keys(map.vars).map(function (k) { return k + ':' + map.vars[k]; }).join(';');
        if (vars) {
            attrs += ' style="' + escapeHtml(vars) + ';"';
        }
        Object.keys(map.attrs).forEach(function (k) {
            attrs += ' ' + k + '="' + escapeHtml(map.attrs[k]) + '"';
        });
        return attrs;
    }

    /** Inverse mapping: read a spec property back from rule classes or data-* on markup. */
    function blockPropFromMarkup(el, type, prop) {
        var rule = ruleSetForType(type)[prop];
        if (!el || !rule || rule.derive) {
            return undefined;
        }
        if (rule.cls && rule.values && el.classList) {
            for (var i = 0; i < rule.values.length; i++) {
                if (rule.values[i] !== null && el.classList.contains(rule.cls + '-' + ruleClassToken(rule.values[i]))) {
                    return rule.values[i];
                }
            }
        }
        var data = el.getAttribute && el.getAttribute('data-' + prop.toLowerCase());
        if (data != null && data !== '') {
            return validateRuleValue(rule, data).value;
        }
        return undefined;
    }

    /**
     * Upgrade Lean HTML published before rule classes existed (e.g. studio_publisher.php
     * writes data-halign / data-valign on .studio-lean-full-page) so tsl.css rules apply.
     */
    function applyLeanRuleClasses(root) {
        if (!root || !root.querySelectorAll) {
            return;
        }
        root.querySelectorAll('.studio-lean-full-page').forEach(function (el) {
            var block = {
                type: 'full-page',
                hAlign: blockPropFromMarkup(el, 'full-page', 'hAlign'),
                vAlign: blockPropFromMarkup(el, 'full-page', 'vAlign')
            };
            block.layout = blockPropFromMarkup(el, 'full-page', 'layout');
            blockRuleMapping(block).classes.forEach(function (c) {
                if (/^(halign|valign|layout)-/.test(c)) {
                    el.classList.add(c);
                }
            });
        });
    }

    /** pageheader / pagefooter side (spec §5.5: any | left | right, default any). */
    function blockChromeSide(block) {
        return resolveBlockRules(block).props.side || 'any';
    }

    /**
     * bulletStyle values that count (spec §6.9 list: number, lower-alpha, upper-alpha) render
     * as an ordered list; the bullet-* rule class supplies the marker. Others render as <ul>.
     */
    var TSL_ORDINAL_BULLET_STYLES = { number: 1, 'lower-alpha': 1, 'upper-alpha': 1 };

    function bulletListTag(bulletStyle) {
        return TSL_ORDINAL_BULLET_STYLES[bulletStyle] ? 'ol' : 'ul';
    }

    /**
     * Spec §6.9: consecutive bullet blocks form one list. Position (1-based) of a bullet within
     * its run of consecutive bullet blocks of the same bulletStyle.
     */
    function bulletRunPosition(block, allBlocks, bulletStyle) {
        var idx = allBlocks ? allBlocks.indexOf(block) : -1;
        var pos = 1;
        while (idx > 0) {
            idx -= 1;
            var prev = allBlocks[idx];
            if (!prev || prev.type !== 'bullet' || resolveBlockRules(prev).props.bulletStyle !== bulletStyle) {
                break;
            }
            pos += 1;
        }
        return pos;
    }

    /** Validated view of one spec property, for blocks rendered by a dedicated builder (toc, image-index…). */
    function blockRuleProp(block, type, prop) {
        var b = block || {};
        return resolveBlockRules(b.type ? b : Object.assign({ type: type }, b)).props[prop];
    }

    function blockLayoutCols(block) {
        return resolveBlockRules(block || {}).props.cols;
    }

    function breaksColRun(block) {
        if (!block || !block.type) {
            return true;
        }
        return !!TSL_LAYOUT_BREAK_TYPES[block.type];
    }

    function leanRowWrap(innerHtml, rowClass) {
        if (!innerHtml) {
            return '';
        }
        return '<div class="studio-lean-row' + (rowClass ? ' studio-lean-row--two' : '') + '">'
            + innerHtml + '</div>';
    }

    function leanColWrap(piece) {
        return '<div class="studio-lean-col">' + piece + '</div>';
    }

    function pageSideForLayout(header, physicalIndex, layoutMode) {
        if (layoutMode === 'pages' && tslCompactPagerHost()) {
            return 'any';
        }
        /* Left/right keeps the 2-up spread. Fixed margins equalize the pads; they do not drop a page. */
        if (layoutMode === 'pages') {
            return physicalSide(physicalIndex, 'right');
        }
        var page = header && header.page;
        if (page && page.kind === 'print' && page.usePrintGutters) {
            return physicalSide(physicalIndex, 'right');
        }
        return 'any';
    }

    var TSL_SPREAD_GAP_PX = 12;
    /** Extra budget subtracted from stage (shadows, viewport padding, subpixel flex). */
    var TSL_PAGER_STAGE_SLACK_PX = 3;
    /** Smallest scale applied in “fit screen”; below this we show trim size + scroll. */
    var TSL_MIN_FIT_SCREEN_SCALE = 0.42;
    /** Host width/height below this fraction of trim → treat as too small to shrink the page. */
    var TSL_HOST_CRAMPED_RATIO = 0.42;
    /** Lab / phone: full-bleed pager (match Reader mqMobile at 899px). */
    var TSL_COMPACT_PAGER_MAX_WIDTH_PX = 899;
    /** ~1in tap strips at 96dpi; capped on narrow viewports so zones do not meet. */
    var TSL_COMPACT_PAGER_TAP_EDGE_PX = 96;
    /** Touch: long-press to open image/table/code preview so drag-scroll still works. */
    var TSL_EXPAND_LONG_PRESS_MS = 480;
    var TSL_EXPAND_LONG_PRESS_MOVE_PX = 14;
    /** Subtracted from measured body budget so pagination stays inside the footer (subpixel/fonts). */
    var TSL_PAGE_FLOW_SLACK_PX = 3;
    /** Bump when pagination or hint replay logic changes — invalidates localStorage hint caches. */
    var TSL_PAGE_HINTS_RECORD_VERSION = 19;
    /** Progressive mounts (data-tsl-progressive): pages shown before the rest paginates. */
    var TSL_PREVIEW_PAGES = 2;
    /** Main-thread budget per pagination slice, so input and paint stay responsive. */
    var TSL_PAGINATE_SLICE_MS = 40;

    function tslNow() {
        return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    }

    /**
     * Inner width of the body column from trim and margin spec (px). Pure geometry.
     */
    function pageBodyInnerWidthPxPure(trimPx, outsidePx, gutterPx, side) {
        var minInner = 80;
        trimPx = Math.max(minInner, trimPx || 0);
        outsidePx = outsidePx || 0;
        gutterPx = gutterPx || 0;
        if (side === 'left') {
            return Math.max(minInner, trimPx - outsidePx - gutterPx);
        }
        if (side === 'right') {
            return Math.max(minInner, trimPx - gutterPx - outsidePx);
        }
        return Math.max(minInner, trimPx - outsidePx - outsidePx);
    }

    /**
     * True when stacked flow content height fits the body budget above the page footer.
     */
    function pageFlowFitsHeight(contentHeightPx, bodyBudgetPx, slackPx) {
        var budget = Math.max(0, bodyBudgetPx || 0);
        if (budget < 1) {
            return (contentHeightPx || 0) < 1;
        }
        var slack = slackPx != null ? slackPx : TSL_PAGE_FLOW_SLACK_PX;
        return (contentHeightPx || 0) <= budget - slack;
    }

    function pageFlowMinBodyBudgetPx() {
        return 80;
    }

    function tslCompactPagerHost() {
        if (typeof window === 'undefined' || !window.matchMedia) {
            return false;
        }
        return window.matchMedia('(max-width: ' + TSL_COMPACT_PAGER_MAX_WIDTH_PX + 'px)').matches;
    }

    function tslExpandPreferLongPress() {
        if (typeof window === 'undefined' || !window.matchMedia) {
            return false;
        }
        return window.matchMedia('(hover: none) and (pointer: coarse)').matches
            || tslCompactPagerHost();
    }

    function compactPagerVisualBudget(reserveBottomPx) {
        var w = 0;
        var h = 0;
        if (typeof window !== 'undefined' && window.visualViewport) {
            w = window.visualViewport.width;
            h = window.visualViewport.height;
        } else if (typeof window !== 'undefined') {
            w = window.innerWidth;
            h = window.innerHeight;
        }
        var bottom = Number(reserveBottomPx) || 0;
        return {
            w: Math.max(0, Math.floor(w)),
            h: Math.max(0, Math.floor(h - bottom))
        };
    }

    /** Reader mobile bar (same reserve EPUB uses via rd-book padding-bottom). */
    function compactPagerReaderBottomReservePx() {
        if (typeof document === 'undefined' || !tslCompactPagerHost()) {
            return 0;
        }
        if (!document.querySelector('[data-reader-page][data-reader-format="tsl"]')) {
            return 0;
        }
        var mbar = document.querySelector('.rd-mbar');
        if (!mbar) {
            return 0;
        }
        var cs = getComputedStyle(mbar);
        if (cs.display === 'none' || cs.visibility === 'hidden') {
            return 0;
        }
        var h = mbar.getBoundingClientRect().height;
        return h > 8 ? Math.ceil(h) : 0;
    }

    function compactPagerBottomReservePx(statusEl) {
        var reader = compactPagerReaderBottomReservePx();
        if (reader > 0) {
            return reader;
        }
        var root = statusEl && statusEl.closest ? statusEl.closest('.tsl-root') : null;
        if (!root && typeof document !== 'undefined') {
            root = document.querySelector(
                '.tsl-root[data-tsl-compact-pager="1"][data-tsl-page-chrome-footer="1"]'
            );
        }
        if (root && root.getAttribute('data-tsl-page-chrome-footer') === '1' && tslCompactPagerHost()) {
            return 0;
        }
        var st = statusEl && statusEl.offsetHeight ? statusEl.offsetHeight : 0;
        return Math.max(44, st);
    }

    function documentHasPageFooterBlocks(blocks) {
        if (!blocks || !blocks.length) {
            return false;
        }
        for (var i = 0; i < blocks.length; i += 1) {
            if (blocks[i] && blocks[i].type === 'pagefooter') {
                return true;
            }
        }
        return false;
    }

    /** Visible pager stage (prefer laid-out viewport over raw window size). */
    function compactPagerStageBudget(statusEl) {
        if (typeof document !== 'undefined') {
            var vpEl = document.querySelector(
                '.tsl-root[data-tsl-compact-pager="1"] .tsl-pager-viewport'
            );
            if (vpEl) {
                var r = vpEl.getBoundingClientRect();
                var w = Math.max(0, Math.floor(r.width));
                var h = Math.max(0, Math.floor(r.height));
                if (w >= 120 && h >= 160) {
                    return { w: w, h: h };
                }
            }
        }
        return compactPagerVisualBudget(compactPagerBottomReservePx(statusEl));
    }

    /** Lab stage or visual viewport — used before the pager viewport exists. */
    function compactHostVisualBudget(reserveBottomPx) {
        var bottom = Number(reserveBottomPx) || 0;
        if (typeof document !== 'undefined') {
            var stage = document.querySelector('.tsl-lab-stage');
            if (stage) {
                var sr = stage.getBoundingClientRect();
                var sw = Math.max(0, Math.floor(sr.width));
                var sh = Math.max(0, Math.floor(sr.height - bottom));
                if (sw >= 120 && sh >= 160) {
                    return { w: sw, h: sh };
                }
            }
        }
        return compactPagerVisualBudget(bottom);
    }

    /** Author trim for pagination; compact viewports use stage-sized trim unless printing. */
    function pageSpecForPagination(header, blocks) {
        var page = header && header.page;
        if (!page) {
            return page;
        }
        var layoutMode = layoutModeForDocument(header, blocks);
        if (layoutMode === 'pages' && tslCompactPagerHost() && !tslAuthorPrintLayout()) {
            return compactViewportPageFromPrintSpec(page, documentHasPageFooterBlocks(blocks));
        }
        return page;
    }

    /** Narrow viewports: paginate at the visible stage, not print trim (horizontal slides). */
    function compactViewportPageFromPrintSpec(page, hasPageFooter) {
        if (!page || !page.trimMM || !tslCompactPagerHost()) {
            return page;
        }
        var statusReserve = hasPageFooter
            ? 0
            : (compactPagerReaderBottomReservePx() || compactPagerBottomReservePx(null));
        var budget = compactHostVisualBudget(statusReserve);
        if (budget.w < 120 || budget.h < 160) {
            return page;
        }
        var mmPx = 96 / 25.4;
        var inReader = typeof document !== 'undefined'
            && !!document.querySelector('[data-reader-page][data-reader-format="tsl"]');
        var edgePx = inReader ? 14 : 12;
        var wPx = Math.max(120, budget.w - edgePx * 2);
        var hPx = Math.max(160, budget.h - edgePx * 2);
        var edgeMm = edgePx / mmPx;
        var margins = page.marginsMM || {};
        return Object.assign({}, page, {
            trimMM: {
                width: wPx / mmPx,
                height: hPx / mmPx
            },
            marginsMM: {
                top: Math.min(Number(margins.top) || 12, edgeMm),
                bottom: Math.min(Number(margins.bottom) || 12, edgeMm),
                outside: edgeMm,
                gutter: edgeMm
            }
        });
    }

    function pageFitsTwoUp(availW, pageW) {
        if (availW < 1) {
            return false;
        }
        if (pageW < 1) {
            pageW = 280;
        }
        return availW >= pageW * 2 + TSL_SPREAD_GAP_PX;
    }

    /** Width of one column in spread view (matches --tsl-page-fit-w in tsl.css). */
    function spreadColumnWidthPx(availW, pageW) {
        if (availW < 1) {
            return 0;
        }
        if (pageW < 1) {
            pageW = 280;
        }
        var gutter = TSL_SPREAD_GAP_PX;
        return Math.min(pageW, Math.max(0, (availW - gutter) / 2));
    }

    /** Fit-width spread: two scaled columns, not two full trim widths (Reader column vs lab full width). */
    function spreadFitsStage(availW, pageW) {
        var colW = spreadColumnWidthPx(availW, pageW);
        if (colW < 1) {
            return false;
        }
        if (pageW > 1 && colW < pageW * TSL_HOST_CRAMPED_RATIO) {
            return false;
        }
        return (2 * colW + TSL_SPREAD_GAP_PX) <= availW + 1;
    }

    function hostStageCramped(avail, layout) {
        if (!layout || layout.w < 1 || layout.h < 1) {
            return false;
        }
        if (!avail || avail.w < 1 || avail.h < 1) {
            return true;
        }
        return avail.w < layout.w * TSL_HOST_CRAMPED_RATIO
            || avail.h < layout.h * TSL_HOST_CRAMPED_RATIO;
    }

    function parseCssLengthToPx(root, value) {
        if (!value) {
            return 0;
        }
        value = String(value).trim();
        var m = value.match(/^([\d.]+)(mm|pt|px|rem|em)$/);
        if (!m) {
            return 0;
        }
        var n = parseFloat(m[1]);
        var unit = m[2];
        if (unit === 'mm') {
            return n * (96 / 25.4);
        }
        if (unit === 'pt') {
            return n * (96 / 72);
        }
        if (unit === 'rem' || unit === 'em') {
            return n * (parseFloat(getComputedStyle(root).fontSize) || 16);
        }
        return n;
    }

    function nominalPageWidthPx(root) {
        var pagePx = parseCssLengthToPx(root, getComputedStyle(root).getPropertyValue('--tsl-page-w'));
        var scale = parseFloat(getComputedStyle(root).getPropertyValue('--tsl-reader-scale')) || 1;
        return pagePx * scale;
    }

    var BOOK_TURN_MS = 820;
    var BOOK_SHIFT_MS = 620;
    var BOOK_SHIFT_EASE = 'cubic-bezier(.22,.61,.36,1)';
    var BOOK_PERSPECTIVE_PX = 2400;

    function pagerPageTurnAnimEnabled(root) {
        if (!root || root.getAttribute('data-tsl-layout') !== 'pages') {
            return false;
        }
        if (root.hasAttribute('data-tsl-print-all')
            || (typeof document !== 'undefined'
                && document.documentElement.hasAttribute('data-tsl-printing'))) {
            return false;
        }
        if (typeof Element.prototype.animate !== 'function') {
            return false;
        }
        if (typeof window !== 'undefined' && window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return false;
        }
        var m = root.getAttribute('data-tsl-page-turn');
        return m === 'turn' || m === 'slide' || m === 'fade';
    }

    function pagerTurnStepFromPagesEl(pagesEl) {
        if (!pagesEl || !pagesEl.querySelector) {
            return null;
        }
        var active = pagesEl.querySelector('.tsl-spread.is-active, .tsl-page.is-active');
        if (!active) {
            return null;
        }
        if (active.classList.contains('tsl-page')) {
            return active.closest('.tsl-spread') || active;
        }
        return active;
    }

    /**
     * Book page turns (turn / slide / fade). Snapshots of the old and new pages animate in
     * an overlay layer inside the pager viewport, which is removed when the effect ends.
     * Real pages, spreads, fit scale and print are never touched.
     */
    function createBookPageFx(root, viewport) {
        var current = null;

        function mode() {
            if (root.getAttribute('data-tsl-layout') !== 'pages'
                || root.hasAttribute('data-tsl-print-all')
                || document.documentElement.hasAttribute('data-tsl-printing')
                || typeof Element.prototype.animate !== 'function') {
                return 'off';
            }
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return 'off';
            }
            var m = root.getAttribute('data-tsl-page-turn');
            return m === 'turn' || m === 'slide' || m === 'fade' ? m : 'off';
        }

        function stepPages(step) {
            if (!step.classList.contains('tsl-spread')) {
                return [step];
            }
            return Array.prototype.filter.call(step.children, function (el) {
                return el.classList.contains('tsl-page');
            });
        }

        /** Same page slots on screen (count and position), so per-page effects line up. */
        function sameSlots(a, b) {
            if (a.pages.length !== b.pages.length || a.pages.length > 2) {
                return false;
            }
            return a.pages.every(function (item, i) {
                var r = b.pages[i].rect;
                return Math.abs(item.rect.left - r.left) < 2 && Math.abs(item.rect.width - r.width) < 2;
            });
        }

        function snap(el) {
            var rect = el.getBoundingClientRect();
            var cs = getComputedStyle(el);
            var w = parseFloat(cs.width);
            var h = parseFloat(cs.height);
            if (!w || !h || !rect.width || !rect.height) {
                return null;
            }
            var node = el.cloneNode(true);
            stripMeasureCloneIds(node);
            node.removeAttribute('tabindex');
            var s = node.style;
            s.position = 'absolute';
            s.left = '0';
            s.top = '0';
            s.margin = '0';
            /* Keep the fractional used width. Rounding to offsetWidth rewraps a
               justified line, and that line jumps when the snapshot is removed. */
            s.width = s.minWidth = s.maxWidth = cs.width;
            s.height = s.minHeight = s.maxHeight = cs.height;
            s.display = cs.display;
            var painted = el.style.transform;
            if (!painted) {
                var host = el.parentElement;
                while (host && host !== document.documentElement) {
                    if (host.style && host.style.transform) {
                        painted = host.style.transform;
                        break;
                    }
                    host = host.parentElement;
                }
            }
            if (painted) {
                s.transform = painted;
                s.transformOrigin = '0 0';
            } else if (cs.transform && cs.transform !== 'none') {
                s.transform = cs.transform;
                s.transformOrigin = cs.transformOrigin;
            } else {
                s.transform = 'scale(' + (rect.width / w) + ')';
                s.transformOrigin = '0 0';
            }
            return { node: node, rect: rect };
        }

        function shot(step) {
            var whole = step && snap(step);
            if (!whole) {
                return null;
            }
            var pages = stepPages(step).map(snap);
            if (!pages.length || pages.indexOf(null) >= 0) {
                return null;
            }
            return { whole: whole, pages: pages };
        }

        function box(cls, rect, origin) {
            var el = document.createElement('div');
            el.className = cls;
            el.style.left = (rect.left - origin.left) + 'px';
            el.style.top = (rect.top - origin.top) + 'px';
            el.style.width = rect.width + 'px';
            el.style.height = rect.height + 'px';
            return el;
        }

        function pane(item) {
            var el = document.createElement('div');
            el.className = 'tsl-book-pane';
            el.appendChild(item.node);
            return el;
        }

        function face(item, back, inset, width) {
            var el = document.createElement('div');
            el.className = back ? 'tsl-book-face tsl-book-face--back' : 'tsl-book-face';
            el.style.left = inset + 'px';
            el.style.width = width + 'px';
            if (item) {
                el.appendChild(item.node);
            }
            var shade = document.createElement('div');
            shade.className = 'tsl-book-shade';
            el.appendChild(shade);
            return el;
        }

        function easeInOutCubic(p) {
            return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        }

        /** Leaf hinged on the spine; spreads turn a full sheet, single pages swing edge-on. */
        function turn(fx, origin, a, b, forward) {
            var spread = b.pages.length === 2;
            var last = b.pages.length - 1;
            var right = b.pages[last].rect;
            var pivot = spread ? (b.pages[0].rect.right + right.left) / 2 : right.left;
            if (spread || !forward) {
                var under = spread && !forward ? 1 : 0;
                var keep = box('tsl-book-slot', b.pages[under].rect, origin);
                keep.appendChild(pane(a.pages[under]));
                fx.layer.appendChild(keep);
            }
            var leaf = box('tsl-book-leaf', {
                left: pivot,
                top: right.top,
                width: right.right - pivot,
                height: right.height
            }, origin);
            var inset = right.left - pivot;
            leaf.appendChild(face((forward ? a : b).pages[last], false, inset, right.width));
            if (spread) {
                leaf.appendChild(face((forward ? b : a).pages[0], true, inset, right.width));
            }
            fx.layer.appendChild(leaf);
            var flat = spread ? -180 : -90;
            var from = forward ? 0 : flat;
            var to = forward ? flat : 0;
            var dur = spread ? BOOK_TURN_MS : Math.round(BOOK_TURN_MS * 0.7);
            var t0 = 0;
            function paint(p) {
                var e = easeInOutCubic(p);
                leaf.style.transform = 'perspective(' + BOOK_PERSPECTIVE_PX + 'px) rotateY(' + (from + (to - from) * e) + 'deg)';
                leaf.style.setProperty('--tsl-book-shade', String(spread ? Math.sin(e * Math.PI) : (forward ? e : 1 - e)));
            }
            function frame(now) {
                if (!t0) {
                    t0 = now;
                }
                var p = Math.min(1, (now - t0) / dur);
                paint(p);
                if (p < 1) {
                    fx.raf = requestAnimationFrame(frame);
                } else {
                    finish();
                }
            }
            paint(0);
            fx.raf = requestAnimationFrame(frame);
            fx.timer = window.setTimeout(finish, dur + 120);
        }

        /** Slide / fade within each page slot, so the page frame stays put. */
        function shift(fx, origin, a, b, dir, m) {
            var axis = m === 'slide' ? 'translateX(' : 'translateY(';
            var unit = m === 'slide' ? '%)' : 'px)';
            var dist = m === 'slide' ? 100 : 14;
            var timing = { duration: BOOK_SHIFT_MS, easing: BOOK_SHIFT_EASE, fill: 'both' };
            var out = [
                { transform: axis + '0' + unit, opacity: 1 },
                { transform: axis + (-dir * dist) + unit, opacity: 0 }
            ];
            var into = [
                { transform: axis + (dir * dist) + unit, opacity: 0 },
                { transform: axis + '0' + unit, opacity: 1 }
            ];
            b.pages.forEach(function (item, i) {
                var slot = box('tsl-book-slot', item.rect, origin);
                var oldPane = pane(a.pages[i]);
                var newPane = pane(item);
                slot.appendChild(oldPane);
                slot.appendChild(newPane);
                fx.layer.appendChild(slot);
                fx.anims.push(oldPane.animate(out, timing), newPane.animate(into, timing));
            });
            fx.timer = window.setTimeout(finish, BOOK_SHIFT_MS + 40);
        }

        /** Steps with a different page count (cover → spread): fade the old step away. */
        function crossfade(fx, origin, a) {
            var ghost = box('tsl-book-ghost', a.whole.rect, origin);
            ghost.appendChild(a.whole.node);
            fx.layer.appendChild(ghost);
            fx.anims.push(ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: BOOK_SHIFT_MS,
                easing: BOOK_SHIFT_EASE,
                fill: 'both'
            }));
            fx.timer = window.setTimeout(finish, BOOK_SHIFT_MS + 40);
        }

        function run(m, a, b, dir) {
            if (!b) {
                return;
            }
            var layer = document.createElement('div');
            layer.className = 'tsl-book-fx';
            layer.setAttribute('aria-hidden', 'true');
            viewport.appendChild(layer);
            var origin = layer.getBoundingClientRect();
            var fx = { layer: layer, anims: [], raf: 0, timer: 0 };
            current = fx;
            if (!sameSlots(a, b)) {
                crossfade(fx, origin, a);
            } else if (m === 'turn') {
                turn(fx, origin, a, b, dir > 0);
            } else {
                shift(fx, origin, a, b, dir, m);
            }
        }

        function finish() {
            var fx = current;
            if (!fx) {
                return;
            }
            current = null;
            if (fx.raf) {
                cancelAnimationFrame(fx.raf);
            }
            window.clearTimeout(fx.timer);
            fx.anims.forEach(function (anim) { anim.cancel(); });
            if (fx.layer.parentNode) {
                fx.layer.parentNode.removeChild(fx.layer);
            }
        }

        /** Snapshot the outgoing step; the returned play(newStep) runs once the new step is laid out. */
        function prepare(oldStep, dir) {
            finish();
            var m = mode();
            var before = m === 'off' ? null : shot(oldStep);
            if (!before) {
                return null;
            }
            return function play(newStep) {
                run(m, before, shot(newStep), dir);
            };
        }

        return { prepare: prepare, finish: finish };
    }

    /** Intrinsic pixel box for a flow image, keyed by src. SVG data URIs resolve immediately. */
    var tslImageBoxBySrc = {};

    function tslRememberImageBox(src, w, h) {
        w = Number(w);
        h = Number(h);
        if (!src || !(w > 0) || !(h > 0)) {
            return;
        }
        tslImageBoxBySrc[src] = { w: w, h: h };
    }

    function tslSvgBoxFromXml(xml) {
        if (!xml) {
            return null;
        }
        var vb = /viewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([-\d.]+)\s+([-\d.]+)/i.exec(xml);
        if (vb) {
            var vw = parseFloat(vb[1]);
            var vh = parseFloat(vb[2]);
            if (vw > 0 && vh > 0) {
                return { w: vw, h: vh };
            }
        }
        var wm = /\bwidth\s*=\s*["']\s*([\d.]+)/i.exec(xml);
        var hm = /\bheight\s*=\s*["']\s*([\d.]+)/i.exec(xml);
        if (wm && hm) {
            var aw = parseFloat(wm[1]);
            var ah = parseFloat(hm[1]);
            if (aw > 0 && ah > 0) {
                return { w: aw, h: ah };
            }
        }
        return null;
    }

    function tslBoxFromSrcSync(src) {
        if (!src) {
            return null;
        }
        if (tslImageBoxBySrc[src]) {
            return tslImageBoxBySrc[src];
        }
        if (src.indexOf('data:image/svg+xml') !== 0) {
            return null;
        }
        var comma = src.indexOf(',');
        if (comma < 0) {
            return null;
        }
        var payload = src.slice(comma + 1);
        var xml = '';
        try {
            if (src.indexOf(';base64') !== -1 && src.indexOf(';base64') < comma) {
                xml = atob(payload);
            } else {
                xml = decodeURIComponent(payload);
            }
        } catch (err) {
            return null;
        }
        var box = tslSvgBoxFromXml(xml);
        if (box) {
            tslRememberImageBox(src, box.w, box.h);
        }
        return tslImageBoxBySrc[src] || null;
    }

    /**
     * Colophon height is the column width times the image aspect ratio.
     * Set it before pagination measures the row, so an unloaded image cannot collapse to 0.
     */
    function applyIntrinsicImageBox(img, src) {
        var box = tslBoxFromSrcSync(src);
        if (!img || !box) {
            return;
        }
        img.setAttribute('width', String(Math.round(box.w)));
        img.setAttribute('height', String(Math.round(box.h)));
        img.style.aspectRatio = box.w + ' / ' + box.h;
    }

    function lockColophonImageBoxes(container) {
        if (!container || !container.querySelectorAll) {
            return;
        }
        container.querySelectorAll('figure.tsl-block--colophon img').forEach(function (img) {
            var src = img.getAttribute('src') || '';
            var box = tslBoxFromSrcSync(src);
            if (!box) {
                return;
            }
            var w = img.offsetWidth;
            if (!(w > 1)) {
                var fig = img.closest ? img.closest('figure') : null;
                var host = fig && fig.parentElement;
                var hostW = host && host.clientWidth ? host.clientWidth : 0;
                var pct = 40;
                if (fig) {
                    var raw = getComputedStyle(fig).getPropertyValue('--tsl-colophon-width');
                    var n = parseFloat(raw);
                    if (n > 0) {
                        pct = n;
                    }
                }
                w = hostW * (pct / 100);
            }
            if (!(w > 1)) {
                return;
            }
            img.style.aspectRatio = box.w + ' / ' + box.h;
            if (img.getAttribute('data-tsl-image-fit') === 'page' && img.style.maxHeight) {
                return;
            }
            img.style.height = Math.ceil(w * (box.h / box.w)) + 'px';
        });
    }

    function preloadTslFlowImages(blocks, done) {
        var pending = 0;
        var settled = false;
        var seen = {};
        function finishOne(src, im) {
            if (im && im.naturalWidth > 0 && im.naturalHeight > 0) {
                tslRememberImageBox(src, im.naturalWidth, im.naturalHeight);
            }
            pending -= 1;
            if (pending < 1 && !settled) {
                settled = true;
                done();
            }
        }
        (blocks || []).forEach(function (b) {
            if (!b || (b.type !== 'image' && b.type !== 'colophon') || !b.src || seen[b.src]) {
                return;
            }
            seen[b.src] = true;
            if (tslBoxFromSrcSync(b.src)) {
                return;
            }
            pending += 1;
            var im = new Image();
            var src = b.src;
            im.onload = function () { finishOne(src, im); };
            im.onerror = function () { finishOne(src, null); };
            im.src = src;
        });
        if (pending < 1 && !settled) {
            settled = true;
            done();
        }
    }

    function pagerArrowGlyph(direction) {
        var d = direction === 'prev'
            ? 'M14.75 6 9.25 12l5.5 6'
            : 'M9.25 6 14.75 12l-5.5 6';
        return '<span class="tsl-pager-glyph" aria-hidden="true">'
            + '<svg viewBox="0 0 24 24" width="20" height="20" focusable="false">'
            + '<path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="'
            + d + '"/></svg></span>';
    }

    /** Compact pager tap zones must not steal clicks from expand targets and other controls. */
    function isPagerTurnSuppressedTarget(el) {
        if (!el || !el.closest) {
            return false;
        }
        if (el.closest('img[data-tsl-expand-image], table[data-tsl-expand-table], pre[data-tsl-expand-code], [data-tsl-expand-comic-panel]')) {
            return true;
        }
        return !!el.closest('a, button, input, textarea, select, [contenteditable="true"], .tsl-expand');
    }

    function attachPagePager(root, pagesEl) {
        var state = {
            index: 0,
            activePage: null,
            lastView: '',
            scaleRaf: 0,
            stageW: -1,
            stageH: -1,
            scaling: false,
            coverFlipping: false,
            coverFlipAnimRef: null,
            coverFlipTimer: 0,
            coverFlipSwapTimer: 0
        };

        var wrap = document.createElement('div');
        wrap.className = 'tsl-pager-wrap';

        var pager = document.createElement('div');
        pager.className = 'tsl-pager';
        pager.setAttribute('data-tsl-pager', '');

        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'tsl-pager-arrow tsl-pager-arrow--prev';
        prevBtn.setAttribute('aria-label', 'Previous page');
        prevBtn.innerHTML = pagerArrowGlyph('prev');

        var viewport = document.createElement('div');
        viewport.className = 'tsl-pager-viewport';

        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'tsl-pager-arrow tsl-pager-arrow--next';
        nextBtn.setAttribute('aria-label', 'Next page');
        nextBtn.innerHTML = pagerArrowGlyph('next');

        var status = document.createElement('p');
        status.className = 'tsl-pager-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');

        pager.appendChild(viewport);
        pager.appendChild(prevBtn);
        pager.appendChild(nextBtn);
        wrap.appendChild(pager);
        wrap.appendChild(status);

        root.insertBefore(wrap, pagesEl);
        var coverRotateBtn = document.createElement('button');
        coverRotateBtn.type = 'button';
        coverRotateBtn.className = 'tsl-cover-rotate';
        coverRotateBtn.setAttribute('aria-label', 'Rotate to back cover');
        coverRotateBtn.hidden = true;
        coverRotateBtn.innerHTML = '<span class="tsl-cover-rotate-glyph" aria-hidden="true">'
            + '<svg viewBox="0 0 24 24" width="22" height="22" focusable="false">'
            + '<path fill="currentColor" d="M7.34 6.41 5.93 5 4.49 6.41 5.9 7.83zm-.99 8.5h2.49c.41 0 .75-.34.75-.75s-.34-.75-.75-.75H6.35v-1.26c0-.41-.34-.75-.75-.75s-.75.34-.75.75V14.6c0 .81.66 1.47 1.47 1.47h1.51c.41 0 .75-.34.75-.75s-.34-.75-.75-.75h-.99v-.01zM12 5.5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10.5c-2.48 0-4.5-2.02-4.5-4.5S9.52 7 12 7s4.5 2.02 4.5 4.5-2.02 4.5-4.5 4.5zM12 4v2.5c3.31 0 6 2.69 6 6h2.5c0-4.69-3.81-8.5-8.5-8.5V4z"/>'
            + '</svg></span>';

        viewport.appendChild(pagesEl);
        viewport.appendChild(coverRotateBtn);

        var bookFx = createBookPageFx(root, viewport);

        var COVER_TILT_FRONT_DEG = -28;
        var COVER_TILT_BACK_DEG = -24;
        var COVER_FLIP_MS = 1150;

        function visiblePages() {
            return Array.prototype.filter.call(
                pagesEl.querySelectorAll('.tsl-page'),
                function (p) { return !p.hasAttribute('aria-hidden'); }
            );
        }

        function spreadSteps() {
            return Array.prototype.filter.call(pagesEl.children, function (el) {
                return el.classList.contains('tsl-spread')
                    || (el.classList.contains('tsl-page') && !el.hasAttribute('aria-hidden'));
            });
        }

        function clearActive() {
            Array.prototype.forEach.call(pagesEl.querySelectorAll('.is-active'), function (el) {
                el.classList.remove('is-active');
            });
            if (!state.coverFlipping) {
                root.removeAttribute('data-tsl-cover-active');
            }
        }

        function coverPagesBothPresent() {
            return pagesEl.querySelector('[data-tsl-cover="front"]')
                && pagesEl.querySelector('[data-tsl-cover="back"]');
        }

        function coverStepIndex(which) {
            var steps = spreadSteps();
            var i;
            for (i = 0; i < steps.length; i += 1) {
                if (steps[i].getAttribute('data-tsl-cover') === which) {
                    return i;
                }
            }
            return -1;
        }

        function coverPoseTransform(degY) {
            return 'scale(0.94) rotateX(5deg) rotateY(' + degY + 'deg)';
        }

        function syncCoverRotateBtn() {
            var show = root.hasAttribute('data-tsl-book-style')
                && root.hasAttribute('data-tsl-cover-active')
                && coverPagesBothPresent()
                && !tslCompactPagerHost()
                && !root.hasAttribute('data-tsl-print-all');
            coverRotateBtn.hidden = !show;
            coverRotateBtn.disabled = !!state.coverFlipping;
            if (!show) {
                return;
            }
            if (root.getAttribute('data-tsl-cover-active') === 'front') {
                coverRotateBtn.setAttribute('aria-label', 'Rotate to back cover');
            } else {
                coverRotateBtn.setAttribute('aria-label', 'Rotate to front cover');
            }
        }

        function finishCoverFlip() {
            if (!state.coverFlipping) {
                return;
            }
            state.coverFlipping = false;
            window.clearTimeout(state.coverFlipTimer);
            state.coverFlipTimer = 0;
            var anim = state.coverFlipAnimRef;
            state.coverFlipAnimRef = null;
            pagesEl.style.transform = '';
            root.removeAttribute('data-tsl-cover-flipping');
            if (anim) {
                try {
                    anim.cancel();
                } catch (ignoreCancel) {
                }
            }
            syncCoverRotateBtn();
        }

        /** One turn, one direction: edge-on, swap cover, settle. No return trip. */
        function flipBetweenCovers() {
            var active = root.getAttribute('data-tsl-cover-active');
            if (!active || state.coverFlipping || !coverPagesBothPresent()) {
                return false;
            }
            var toSide = active === 'front' ? 'back' : 'front';
            var toIdx = coverStepIndex(toSide);
            if (toIdx < 0) {
                return false;
            }
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                bookFx.finish();
                return goToIndex(toIdx, { animate: false });
            }
            var fromY = active === 'front' ? COVER_TILT_FRONT_DEG : COVER_TILT_BACK_DEG;
            var toY = toSide === 'front' ? COVER_TILT_FRONT_DEG : COVER_TILT_BACK_DEG;
            var edgeOut = fromY > 0 ? 90 : -90;
            var edgeIn = -edgeOut;
            var half = Math.round(COVER_FLIP_MS / 2);
            var swapped = false;
            state.coverFlipping = true;
            bookFx.finish();
            root.setAttribute('data-tsl-cover-flipping', '1');
            syncCoverRotateBtn();
            function swapCoverStep() {
                if (swapped) {
                    return;
                }
                swapped = true;
                goToIndex(toIdx, { animate: false, coverFlip: true });
                pagesEl.style.transform = coverPoseTransform(edgeIn);
            }
            function settle() {
                if (!state.coverFlipping || swapped) {
                    return;
                }
                window.clearTimeout(state.coverFlipTimer);
                first.oncancel = null;
                try {
                    first.cancel();
                } catch (ignoreFirst) {
                }
                swapCoverStep();
                var second = pagesEl.animate([
                    { transform: coverPoseTransform(edgeIn) },
                    { transform: coverPoseTransform(toY) }
                ], {
                    duration: half,
                    easing: 'cubic-bezier(0.22, 0.06, 0.3, 1)',
                    fill: 'forwards'
                });
                state.coverFlipAnimRef = second;
                second.onfinish = finishCoverFlip;
                second.oncancel = finishCoverFlip;
                state.coverFlipTimer = window.setTimeout(finishCoverFlip, half + 80);
            }
            var first = pagesEl.animate([
                { transform: coverPoseTransform(fromY) },
                { transform: coverPoseTransform(edgeOut) }
            ], {
                duration: half,
                easing: 'cubic-bezier(0.55, 0.06, 0.68, 1)',
                fill: 'forwards'
            });
            state.coverFlipAnimRef = first;
            first.onfinish = settle;
            first.oncancel = finishCoverFlip;
            state.coverFlipTimer = window.setTimeout(function () {
                if (!swapped) {
                    settle();
                }
            }, half + 80);
            return true;
        }

        function fitContainerEl() {
            return root.closest('[data-tsl-fit-container]')
                || root.closest('[data-tsl-mount]')
                || wrap.parentElement
                || root;
        }

        function fitStageWidthPx() {
            if (tslCompactPagerHost()) {
                var budget = compactPagerStageBudget(status);
                if (budget.w > 0) {
                    return budget.w;
                }
            }
            /* The viewport is the box that clips. Measuring the mount ignores the root's
               side padding, so a centred spread is judged to fit and then cut off on the right.
               An unscaled spread can widen the viewport past the host; that width is not the stage. */
            var box = fitContainerEl();
            var boxW = 0;
            if (box) {
                var boxRect = box.getBoundingClientRect();
                if (boxRect.width > 0) {
                    boxW = Math.max(0, Math.floor(boxRect.width));
                }
            }
            var vpW = viewport && viewport.clientWidth > 0 ? viewport.clientWidth : 0;
            if (boxW > 0 && (vpW < 1 || vpW > boxW + 1)) {
                return boxW;
            }
            if (vpW > 0) {
                return vpW;
            }
            var vpRect = viewport.getBoundingClientRect();
            var w = viewport.clientWidth;
            if (w < 1) {
                w = vpRect.width;
            }
            return Math.max(0, w);
        }

        function containerWidthPx() {
            return fitStageWidthPx();
        }

        function nominalTrimPageSizePx() {
            var cs = getComputedStyle(root);
            return {
                w: parseCssLengthToPx(root, cs.getPropertyValue('--tsl-page-w')),
                h: parseCssLengthToPx(root, cs.getPropertyValue('--tsl-page-h'))
            };
        }

        function stepLayoutSizeMeasured(step) {
            var gap = 0;
            var w = 0;
            var h = 0;
            if (step.classList.contains('tsl-spread')) {
                var pages = step.querySelectorAll('.tsl-page');
                Array.prototype.forEach.call(pages, function (p) {
                    var sz = pageElementSize(p);
                    w += sz.w;
                    h = Math.max(h, sz.h);
                });
                if (pages.length > 1) {
                    gap = TSL_SPREAD_GAP_PX;
                }
            } else {
                var szOne = pageElementSize(step);
                w = szOne.w;
                h = szOne.h;
            }
            return { w: w + gap, h: h };
        }

        function stepLayoutSize(step) {
            if (tslCompactPagerHost()) {
                var nom = nominalTrimPageSizePx();
                if (nom.w >= 1 && nom.h >= 1) {
                    return { w: nom.w, h: nom.h };
                }
                return stepLayoutSizeMeasured(step);
            }
            var nom = nominalTrimPageSizePx();
            if (nom.w < 1 || nom.h < 1) {
                return stepLayoutSizeMeasured(step);
            }
            if (step.classList.contains('tsl-spread')) {
                /* Count the blank verso/recto pad too. It is aria-hidden, but it still
                   occupies a column; sizing the spread from the visible page alone
                   clips the pair down the middle. */
                var spreadPages = step.querySelectorAll('.tsl-page');
                var n = spreadPages.length;
                if (n < 1) {
                    spreadPages = step.querySelectorAll('.tsl-page');
                    n = spreadPages.length;
                }
                if (n < 1) {
                    n = 1;
                }
                return {
                    w: nom.w * Math.min(n, 2) + (n > 1 ? TSL_SPREAD_GAP_PX : 0),
                    h: nom.h
                };
            }
            return { w: nom.w, h: nom.h };
        }

        /** Hard ceiling: stage height never exceeds visible browser viewport (reader, not document scroll). */
        function readerBrowserViewportHeightPx() {
            if (typeof window === 'undefined') {
                return 0;
            }
            if (tslCompactPagerHost()) {
                return compactPagerStageBudget(status).h;
            }
            var pagerTop = viewport.getBoundingClientRect().top;
            var viewBottom = window.innerHeight;
            if (window.visualViewport) {
                viewBottom = window.visualViewport.offsetTop + window.visualViewport.height;
            }
            var budget = viewBottom - pagerTop;
            if (status.offsetHeight > 0) {
                budget -= status.offsetHeight;
            }
            return Math.max(0, Math.floor(budget));
        }

        /** Vertical budget for fit/scale: stable flex column size (not the viewport element we resize). */
        function pagerStageHeightPx() {
            var viewCap = readerBrowserViewportHeightPx();
            if (tslCompactPagerHost() && viewCap > 0) {
                return viewCap;
            }
            var h = 0;
            var mount = root.closest('[data-tsl-mount]');
            var box = fitContainerEl();
            if (mount && mount.clientHeight > 0) {
                h = mount.clientHeight;
            } else if (box && box.clientHeight > 0) {
                h = box.clientHeight;
            }
            if (status.offsetHeight > 0) {
                h = Math.max(0, h - status.offsetHeight);
            }
            if (h < 32 && wrap && wrap.clientHeight > 0) {
                h = wrap.clientHeight - (status.offsetHeight || 0);
            }
            if (viewCap > 0) {
                h = h > 0 ? Math.min(h, viewCap) : viewCap;
            }
            return Math.max(0, h);
        }

        /** Host-defined stage (data-tsl-fit-container): width from container; height from pager wrap. */
        function pagerStageSize() {
            var fit = getPageFit();
            var inset = (tslCompactPagerHost() && (fit === 'scale' || fit === 'fit'))
                ? 0
                : (8 + TSL_PAGER_STAGE_SLACK_PX);
            var w;
            var h;
            if (tslCompactPagerHost() && (fit === 'scale' || fit === 'fit')) {
                var budget = compactPagerStageBudget(status);
                w = budget.w;
                h = budget.h;
            } else {
                w = fitStageWidthPx();
                h = pagerStageHeightPx();
            }

            return {
                w: Math.max(0, Math.floor(w - inset)),
                h: Math.max(0, Math.floor(h - inset))
            };
        }

        function pageViewMode() {
            if (tslCompactPagerHost()) {
                return 'single';
            }
            var avail = containerWidthPx();
            if (avail < 1) {
                return 'spread';
            }
            var nom = nominalTrimPageSizePx();
            var fit = getPageFit();
            if (fit === 'native') {
                if (!pageFitsTwoUp(avail, nom.w)) {
                    return 'single';
                }
                return 'spread';
            }
            if (!spreadFitsStage(avail, nom.w)) {
                return 'single';
            }
            return 'spread';
        }

        function syncPagerStatusVisibility() {
            var hide = tslCompactPagerHost()
                && root.getAttribute('data-tsl-page-chrome-footer') === '1';
            status.hidden = hide;
            status.setAttribute('aria-hidden', hide ? 'true' : 'false');
        }

        function compactPagerMarginFraction() {
            return getReadingPrefs().readingRuler ? 0.12 : 0;
        }

        function compactPagerTapEdgePx(viewportWidth) {
            var w = viewportWidth > 0 ? viewportWidth : 1;
            return Math.min(TSL_COMPACT_PAGER_TAP_EDGE_PX, w * 0.22);
        }

        function compactPagerPointerInTurnZone(clientX) {
            var rect = viewport.getBoundingClientRect();
            var w = rect.width || viewport.clientWidth;
            if (w < 1) {
                return 0;
            }
            var x = clientX - rect.left;
            if (getReadingPrefs().readingRuler) {
                var rel = x / w;
                var margin = compactPagerMarginFraction();
                if (rel < margin) {
                    return -1;
                }
                if (rel > 1 - margin) {
                    return 1;
                }
                return 0;
            }
            var edge = compactPagerTapEdgePx(w);
            if (x < edge) {
                return -1;
            }
            if (x > w - edge) {
                return 1;
            }
            return 0;
        }

        function compactPagerTurnFromPointer(clientX) {
            var dir = compactPagerPointerInTurnZone(clientX);
            if (!dir) {
                return false;
            }
            go(dir);
            return true;
        }

        function swipeAllowedFromCenter(startClientX) {
            return compactPagerPointerInTurnZone(startClientX) !== 0;
        }

        function syncCompactPagerArrow(btn, compact) {
            if (compact && document.activeElement === btn) {
                btn.blur();
            }
            btn.hidden = false;
            btn.tabIndex = 0;
            btn.removeAttribute('aria-hidden');
        }

        function syncCompactPagerChrome() {
            var compact = tslCompactPagerHost();
            syncCompactPagerArrow(prevBtn, compact);
            syncCompactPagerArrow(nextBtn, compact);
        }

        function syncMobileCarousel(steps) {
            if (!tslCompactPagerHost()) {
                root.removeAttribute('data-tsl-pager-flow');
                root.style.removeProperty('--tsl-pager-index');
                root.style.removeProperty('--tsl-pager-steps');
                Array.prototype.forEach.call(
                    pagesEl.querySelectorAll('.tsl-page'),
                    function (p) {
                        p.style.removeProperty('--tsl-pager-slide-i');
                    }
                );
                return;
            }
            root.setAttribute('data-tsl-pager-flow', 'horizontal');
            var n = steps && steps.length ? steps.length : 1;
            root.style.setProperty('--tsl-pager-steps', String(n));
            root.style.setProperty('--tsl-pager-index', String(state.index));
            Array.prototype.forEach.call(steps, function (step, i) {
                step.style.setProperty('--tsl-pager-slide-i', String(i));
                var off = Math.abs(i - state.index);
                step.style.setProperty('--tsl-pager-slide-off', String(Math.min(off, 1)));
            });
        }

        function applyMobileHorizontalFit() {
            var steps = visiblePages();
            if (!steps.length) {
                return;
            }
            clearPagerZoomShells();
            var avail = pagerStageSize();
            root.removeAttribute('data-tsl-scale-unreasonable');
            root.removeAttribute('data-tsl-stage-cramped');
            steps.forEach(function (step) {
                step.style.width = '100%';
                step.style.height = '100%';
                step.style.maxWidth = 'none';
                step.style.maxHeight = 'none';
                step.style.marginLeft = '';
                step.style.marginRight = '';
                step.style.marginBottom = '';
            });
            var stepsForCarousel = stepsForView(pageViewMode());
            syncMobileCarousel(stepsForCarousel);
            pagesEl.style.width = '';
            pagesEl.style.height = '100%';
            root.style.setProperty('--tsl-viewport-scale', '1');
            viewport.style.overflowX = 'hidden';
            viewport.style.overflowY = 'hidden';
            viewport.style.alignItems = 'stretch';
            viewport.style.justifyContent = 'stretch';
            viewport.style.flex = '1 1 0';
            viewport.style.minHeight = '0';
            viewport.style.maxHeight = '100%';
            viewport.style.height = '';
        }

        /** Fit-width pages: clip micro overflow (shadows/subpx); cramped paths keep scroll. */
        function syncFitPagerOverflow() {
            if (getPageFit() === 'fit') {
                syncSpreadPagerLayoutForFitWidth();
            }
            if (root.hasAttribute('data-tsl-stage-cramped')
                || root.hasAttribute('data-tsl-scale-unreasonable')) {
                viewport.style.overflowX = 'auto';
                viewport.style.overflowY = 'auto';
                viewport.style.alignItems = 'flex-start';
                viewport.style.justifyContent = 'center';
                viewport.style.flex = '';
                viewport.style.minHeight = '';
                viewport.style.maxHeight = '';
                viewport.style.height = '';
                return;
            }
            viewport.style.overflowX = 'hidden';
            viewport.style.overflowY = 'hidden';
            viewport.style.alignItems = 'center';
            viewport.style.justifyContent = 'center';
            viewport.style.flex = '1 1 0';
            viewport.style.minHeight = '0';
            viewport.style.maxHeight = '100%';
            viewport.style.height = '';
        }

        /** Fit width: honor host box unless unreasonably small. */
        function applyFitWidthPolicy() {
            var fit = getPageFit();
            if (fit === 'native') {
                applyNativePrintSizePolicy();
                return;
            }
            var nom = nominalTrimPageSizePx();
            var availW = containerWidthPx();
            if (nom.w > 0 && availW > 0 && availW < nom.w * TSL_HOST_CRAMPED_RATIO) {
                root.setAttribute('data-tsl-stage-cramped', '1');
            } else {
                root.removeAttribute('data-tsl-stage-cramped');
            }
            root.removeAttribute('data-tsl-scale-unreasonable');
        }

        /** Actual size: print trim (--tsl-page-w/h), not container fit; scroll if the host is too small. */
        function applyNativePrintSizePolicy() {
            root.removeAttribute('data-tsl-stage-cramped');
            root.removeAttribute('data-tsl-scale-unreasonable');
            viewport.style.alignItems = 'flex-start';
            viewport.style.justifyContent = 'center';
            viewport.style.overflowX = 'auto';
            viewport.style.overflowY = 'auto';
            viewport.style.height = '';
            viewport.style.maxHeight = '';
            viewport.style.minHeight = '';
            viewport.style.flex = '';
        }

        function bailFitScreenToScroll(layout, avail) {
            root.setAttribute('data-tsl-scale-unreasonable', '1');
            applyFitWidthPolicy();
            syncSpreadPagerLayoutForFitWidth();
            viewport.style.alignItems = 'flex-start';
            viewport.style.justifyContent = 'center';
            viewport.style.overflowX = 'auto';
            viewport.style.overflowY = 'auto';
            viewport.style.height = '';
            viewport.style.maxHeight = '';
            viewport.style.minHeight = '';
            viewport.style.flex = '';
        }

        function stepsForView(view) {
            return view === 'spread' ? spreadSteps() : visiblePages();
        }

        function remapIndex(steps, view) {
            if (!state.activePage || !steps.length) {
                return;
            }
            var i;
            for (i = 0; i < steps.length; i += 1) {
                if (view === 'spread') {
                    if (steps[i] === state.activePage || steps[i].contains(state.activePage)) {
                        state.index = i;
                        return;
                    }
                } else if (steps[i] === state.activePage) {
                    state.index = i;
                    return;
                }
            }
        }

        function rememberActiveFromStep(step) {
            if (step.classList.contains('tsl-spread')) {
                state.activePage = step.querySelector('.tsl-page');
            } else {
                state.activePage = step;
            }
        }

        function refresh() {
            var view = pageViewMode();
            var viewChanged = view !== state.lastView;
            state.lastView = view;
            root.setAttribute('data-tsl-page-view', view);

            var steps = stepsForView(view);
            if (!steps.length) {
                clearActive();
                status.textContent = '';
                setArrowAtEnd(prevBtn, true);
                setArrowAtEnd(nextBtn, true);
                return;
            }

            if (viewChanged) {
                remapIndex(steps, view);
            }
            if (state.index >= steps.length) {
                state.index = steps.length - 1;
            }
            if (state.index < 0) {
                state.index = 0;
            }

            clearActive();
            var current = steps[state.index];
            current.classList.add('is-active');
            if (current.hasAttribute('data-tsl-cover') && !root.hasAttribute('data-tsl-paginating')) {
                root.setAttribute('data-tsl-cover-active', current.getAttribute('data-tsl-cover'));
            }
            rememberActiveFromStep(current);
            if (typeof root._tslRememberPage === 'function' && state.activePage) {
                var rememberedNo = parseInt(state.activePage.getAttribute('data-tsl-page-no'), 10);
                if (rememberedNo) {
                    root._tslRememberPage(rememberedNo);
                }
            }
            syncCoverRotateBtn();

            setArrowAtEnd(prevBtn, state.index <= 0);
            setArrowAtEnd(nextBtn, state.index >= steps.length - 1);
            if (typeof root._tslHintChrome === 'function') {
                root._tslHintChrome(status, prevBtn, nextBtn, setArrowAtEnd);
            } else {
                status.textContent = (view === 'spread' ? 'Spread ' : 'Page ')
                    + (state.index + 1)
                    + (root.hasAttribute('data-tsl-paginating')
                        ? ' \u00b7 loading more pages\u2026'
                        : ' of ' + steps.length);
            }
            syncPagerStatusVisibility();
            syncMobileCarousel(steps);
            syncCompactPagerChrome();
            if (!state.scaleRaf) {
                state.scaleRaf = requestAnimationFrame(function () {
                    state.scaleRaf = 0;
                    applyViewportScale();
                });
            }
            if (typeof root._tslPagerChangeFn === 'function') {
                root._tslPagerChangeFn();
            }
            if (typeof root._tslRulerClearBand === 'function') {
                root._tslRulerClearBand();
            }
            if (typeof root._tslPagerShowChrome === 'function') {
                root._tslPagerShowChrome();
            }
        }

        function clearPagerZoomShells() {
            Array.prototype.forEach.call(
                pagesEl.querySelectorAll('.tsl-pager-zoom-shell'),
                function (shell) {
                    var inner = shell.firstElementChild;
                    if (inner && shell.parentNode) {
                        shell.parentNode.insertBefore(inner, shell);
                    }
                    if (shell.parentNode) {
                        shell.parentNode.removeChild(shell);
                    }
                }
            );
        }

        function clearSpreadStageBox(step, opts) {
            opts = opts || {};
            if (!step || !step.classList || !step.classList.contains('tsl-spread')) {
                return;
            }
            step.style.removeProperty('width');
            step.style.removeProperty('height');
            step.style.removeProperty('max-width');
            if (!opts.keepTransform) {
                step.style.removeProperty('transform');
                step.style.removeProperty('transform-origin');
                step.style.removeProperty('margin-left');
                step.style.removeProperty('margin-right');
                step.style.removeProperty('margin-bottom');
            }
        }

        /** Fit width: spreads stay width:100% in CSS — no inline trim box (breaks column %). */
        function syncSpreadPagerLayoutForFitWidth() {
            Array.prototype.forEach.call(
                pagesEl.querySelectorAll('.tsl-spread'),
                function (el) {
                    clearSpreadStageBox(el);
                }
            );
        }

        function clearStepStageStyles() {
            clearPagerZoomShells();
            var keepCarousel = tslCompactPagerHost()
                && root.getAttribute('data-tsl-pager-flow') === 'horizontal';
            Array.prototype.forEach.call(
                pagesEl.querySelectorAll('.tsl-spread, .tsl-page'),
                function (el) {
                    if (el.classList.contains('tsl-spread')) {
                        clearSpreadStageBox(el);
                        if (!keepCarousel) {
                            el.style.removeProperty('--tsl-pager-slide-i');
                            el.style.removeProperty('--tsl-pager-slide-off');
                        }
                        return;
                    }
                    if (!keepCarousel) {
                        el.style.transform = '';
                        el.style.transformOrigin = '';
                        el.style.removeProperty('--tsl-pager-slide-i');
                        el.style.removeProperty('--tsl-pager-slide-off');
                    }
                    el.style.width = '';
                    el.style.height = '';
                    el.style.marginLeft = '';
                    el.style.marginRight = '';
                    el.style.marginBottom = '';
                }
            );
        }

        function clearPagerStageStyles() {
            viewport.style.height = '';
            viewport.style.minHeight = '';
            viewport.style.maxHeight = '';
            viewport.style.overflow = '';
            viewport.style.overflowX = '';
            viewport.style.overflowY = '';
            viewport.style.alignItems = '';
            viewport.style.justifyContent = '';
            pagesEl.style.width = '';
            pagesEl.style.height = '';
            pagesEl.style.transform = '';
            pagesEl.style.transformOrigin = '';
            pagesEl.style.marginLeft = '';
            pagesEl.style.marginRight = '';
            clearStepStageStyles();
            root.style.removeProperty('--tsl-viewport-scale');
        }

        function pageElementSize(pageEl) {
            if (!pageEl) {
                return { w: 0, h: 0 };
            }
            var w = Math.max(pageEl.offsetWidth, pageEl.getBoundingClientRect().width);
            var h = Math.max(pageEl.offsetHeight, pageEl.getBoundingClientRect().height);
            if (pageEl.getAttribute('data-tsl-full-bleed') === '1') {
                var body = pageEl.querySelector('.tsl-body');
                if (body) {
                    var inner = body.scrollHeight;
                    var header = pageEl.querySelector('.tsl-region--header');
                    var footer = pageEl.querySelector('.tsl-region--footer');
                    var stack = inner;
                    if (header) {
                        stack += header.offsetHeight;
                    }
                    if (footer) {
                        stack += footer.offsetHeight;
                    }
                    var cs = getComputedStyle(pageEl);
                    stack += parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
                    h = Math.max(h, stack);
                }
            }
            return { w: w, h: h };
        }

        function applyStepTransform(step, layout, scale, opts) {
            opts = opts || {};
            var contentW = layout.w;
            var pageH = layout.h;
            var scaledW = contentW * scale;
            var scaledH = pageH * scale;

            if (opts.compactFit) {
                var shell = document.createElement('div');
                shell.className = 'tsl-pager-zoom-shell';
                if (step.parentNode) {
                    step.parentNode.insertBefore(shell, step);
                    shell.appendChild(step);
                }
                step.style.width = contentW + 'px';
                step.style.height = pageH + 'px';
                step.style.transform = 'scale(' + scale + ')';
                step.style.transformOrigin = 'top left';
                step.style.marginLeft = '';
                step.style.marginRight = '';
                step.style.marginBottom = '';
                shell.style.width = Math.ceil(scaledW) + 'px';
                shell.style.height = Math.ceil(scaledH) + 'px';
                shell.style.maxWidth = '100%';
                shell.style.boxSizing = 'border-box';
                shell.style.marginLeft = 'auto';
                shell.style.marginRight = 'auto';
                shell.style.overflow = 'hidden';
                pagesEl.style.width = '';
                pagesEl.style.height = '100%';
                root.style.setProperty('--tsl-viewport-scale', String(scale));
                viewport.style.overflowX = 'hidden';
                viewport.style.overflowY = 'hidden';
                viewport.style.alignItems = 'center';
                viewport.style.justifyContent = 'center';
                viewport.style.flex = '1 1 0';
                viewport.style.minHeight = '0';
                viewport.style.maxHeight = '100%';
                if (opts.stageHeight > 0) {
                    viewport.style.height = Math.ceil(opts.stageHeight) + 'px';
                } else {
                    viewport.style.height = '';
                }
                return;
            }

            /* Scale from the top-left and shift with a real margin. A centre origin on a
               spread wider than the viewport leaves a gap on the left and clips the right page. */
            var viewW = viewport.clientWidth || scaledW;
            var shift = Math.max(0, Math.round((viewW - scaledW) / 2));
            step.style.width = contentW + 'px';
            step.style.height = pageH + 'px';
            step.style.transform = 'scale(' + scale + ')';
            step.style.transformOrigin = 'top left';
            step.style.marginLeft = shift + 'px';
            step.style.marginRight = '0';
            step.style.marginBottom = (scaledH - pageH) + 'px';
            root.style.setProperty('--tsl-viewport-scale', String(scale));
            if (opts.lockHeight) {
                viewport.style.overflowX = 'hidden';
                viewport.style.overflowY = 'hidden';
                viewport.style.alignItems = 'center';
                viewport.style.justifyContent = 'center';
                viewport.style.flex = '1 1 0';
                viewport.style.minHeight = '0';
                viewport.style.maxHeight = '100%';
                viewport.style.height = '';
            } else {
                var availSpread = pagerStageSize();
                viewport.style.overflowX = 'auto';
                viewport.style.overflowY = 'auto';
                viewport.style.alignItems = 'flex-start';
                viewport.style.justifyContent = 'center';
                viewport.style.height = '';
                viewport.style.maxHeight = '';
                viewport.style.minHeight = Math.ceil(Math.min(scaledH, availSpread.h)) + 'px';
            }
            return;
        }

        function applyViewportScale() {
            if (tslAuthorPrintLayout() || root.getAttribute('data-tsl-print-all') === '1') {
                root.setAttribute('data-tsl-page-fit', 'native');
                state.scaling = true;
                try {
                    clearPagerStageStyles();
                    applyNativePrintSizePolicy();
                } finally {
                    state.scaling = false;
                }
                return;
            }
            var fit = getPageFit();
            var wasCompact = root.getAttribute('data-tsl-compact-pager') === '1';
            var compact = tslCompactPagerHost();
            if (compact) {
                root.setAttribute('data-tsl-compact-pager', '1');
            } else {
                root.removeAttribute('data-tsl-compact-pager');
                root.removeAttribute('data-tsl-pager-flow');
                root.removeAttribute('data-tsl-pager-anim');
            }
            if (wasCompact !== compact) {
                root.dispatchEvent(new CustomEvent('tsl:bookmark-markers-refresh', { bubbles: true }));
            }
            syncCompactPagerChrome();
            root.setAttribute('data-tsl-page-fit', fit);
            state.scaling = true;
            try {
                clearPagerStageStyles();

                if (compact) {
                    applyMobileHorizontalFit();
                    return;
                }

                var view = root.getAttribute('data-tsl-page-view') || 'single';
                var steps = stepsForView(view);
                var current = steps[state.index];
                if (!current) {
                    return;
                }

                if (fit === 'native') {
                    viewport.style.alignItems = 'flex-start';
                    viewport.style.justifyContent = 'center';
                    viewport.style.overflowX = 'auto';
                    viewport.style.overflowY = 'auto';
                    applyNativePrintSizePolicy();
                    return;
                }

                function applyFitScreenScale() {
                    var layout = stepLayoutSize(current);
                    var avail = pagerStageSize();
                    if (layout.w < 1 || layout.h < 1) {
                        bailFitScreenToScroll(layout, avail);
                        return;
                    }
                    if (hostStageCramped(avail, layout)) {
                        bailFitScreenToScroll(layout, avail);
                        return;
                    }
                    var margin = 0.985;
                    var slack = TSL_PAGER_STAGE_SLACK_PX;
                    var s = Math.min(
                        Math.max(0, avail.w - slack) / layout.w,
                        Math.max(0, avail.h - slack) / layout.h
                    ) * margin;
                    if (s < TSL_MIN_FIT_SCREEN_SCALE) {
                        bailFitScreenToScroll(layout, avail);
                        return;
                    }
                    s = Math.min(Math.max(s, 0.05), 1);
                    var scaledH = layout.h * s;
                    var viewCap = readerBrowserViewportHeightPx();
                    if (viewCap > 0 && scaledH > viewCap + 1) {
                        s = Math.min(s, viewCap / layout.h);
                    }
                    root.removeAttribute('data-tsl-scale-unreasonable');
                    root.removeAttribute('data-tsl-stage-cramped');
                    applyStepTransform(current, layout, s, { lockHeight: true, stageHeight: avail.h });
                }

                if (fit === 'fit') {
                    applyFitWidthPolicy();
                    syncFitPagerOverflow();
                    return;
                }
                if (fit === 'scale') {
                    applyFitScreenScale();
                    syncFitPagerOverflow();
                    return;
                }
            } finally {
                state.scaling = false;
                var sz = pagerStageSize();
                state.stageW = sz.w;
                state.stageH = sz.h;
            }
        }

        function flushViewportScale() {
            if (state.scaleRaf) {
                cancelAnimationFrame(state.scaleRaf);
                state.scaleRaf = 0;
            }
            applyViewportScale();
        }

        function goToIndex(idx, opts) {
            opts = opts || {};
            var view = root.getAttribute('data-tsl-page-view') || 'single';
            var steps = stepsForView(view);
            if (!steps.length) {
                return false;
            }
            var i = Math.max(0, Math.min(steps.length - 1, idx));
            if (i === state.index) {
                if (!opts.coverFlip) {
                    refresh();
                }
                return true;
            }
            var playBookFx = null;
            if (opts.animate && !opts.coverFlip) {
                playBookFx = bookFx.prepare(steps[state.index], i > state.index ? 1 : -1);
            } else {
                bookFx.finish();
            }
            if (tslCompactPagerHost()) {
                root.setAttribute('data-tsl-pager-anim', '1');
                window.clearTimeout(root._tslPagerAnimTimer);
                root._tslPagerAnimTimer = window.setTimeout(function () {
                    root.removeAttribute('data-tsl-pager-anim');
                }, 450);
            }
            state.index = i;
            rememberActiveFromStep(steps[state.index]);
            refresh();
            /* Scale before paint. A deferred scale lets justified lines wrap at the
               unscaled width for one frame, then jump when the scale arrives. */
            flushViewportScale();
            if (playBookFx) {
                playBookFx(stepsForView(root.getAttribute('data-tsl-page-view') || 'single')[state.index]);
            }
            return true;
        }

        function go(delta) {
            if (typeof root._tslHintGo === 'function' && root._tslHintGo(delta)) {
                return true;
            }
            var view = root.getAttribute('data-tsl-page-view') || 'single';
            var steps = stepsForView(view);
            var next = state.index + delta;
            if (next < 0 || next >= steps.length) {
                return false;
            }
            return goToIndex(next, { animate: true });
        }

        function pagerInfo() {
            var view = root.getAttribute('data-tsl-page-view') || 'single';
            var steps = stepsForView(view);
            return {
                index: state.index,
                total: steps.length,
                view: view
            };
        }

        function stepForElement(el) {
            if (!el || !el.closest) {
                return -1;
            }
            var view = root.getAttribute('data-tsl-page-view') || 'single';
            var steps = stepsForView(view);
            var i;
            for (i = 0; i < steps.length; i += 1) {
                if (steps[i] === el || steps[i].contains(el)) {
                    return i;
                }
            }
            return -1;
        }

        function goToElement(el, opts) {
            if (!el) {
                return false;
            }
            var i = stepForElement(el);
            if (i < 0 && el.id) {
                var byId = findInDocumentAnchorTarget('#' + el.id, root);
                if (byId && byId !== el) {
                    i = stepForElement(byId);
                    el = byId;
                }
            }
            if (i < 0) {
                return false;
            }
            return goToIndex(i, opts);
        }

        function setArrowAtEnd(btn, atEnd) {
            btn.disabled = false;
            btn.classList.toggle('is-at-end', !!atEnd);
            btn.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
        }

        function chapterEntries() {
            var selectors = ['.tsl-pages h2', '.tsl-pages h1'];
            var s;
            for (s = 0; s < selectors.length; s += 1) {
                var list = [];
                root.querySelectorAll(selectors[s]).forEach(function (heading) {
                    if (heading.closest('.tsl-toc, .studio-lean-toc, .tsl-measure-page, [data-tsl-block-type="toc"]')) {
                        return;
                    }
                    if (!(heading.textContent || '').replace(/\s+/g, ' ').trim()) {
                        return;
                    }
                    var step = stepForElement(heading);
                    if (step < 0) {
                        return;
                    }
                    if (list.length && list[list.length - 1].step === step) {
                        return;
                    }
                    list.push({ step: step, el: heading });
                });
                if (list.length) {
                    return list;
                }
            }
            return [];
        }

        function chapterCursor(list) {
            var current = -1;
            var i;
            for (i = 0; i < list.length; i += 1) {
                if (list[i].step <= state.index) {
                    current = i;
                }
            }
            return current;
        }

        function showContentsPanel() {
            document.dispatchEvent(new CustomEvent('tsl:show-contents', { bubbles: true }));
        }

        function runPagerMenuAction(action) {
            if (typeof root._tslHintChapter === 'function' && root._tslHintChapter(action)) {
                return;
            }
            var list = chapterEntries();
            var current = chapterCursor(list);
            if (action === 'chapter-start' && current >= 0) {
                goToIndex(list[current].step, { animate: true });
                return;
            }
            if (action === 'chapter-prev' && current > 0) {
                goToIndex(list[current - 1].step, { animate: true });
                return;
            }
            if (action === 'chapter-next') {
                var next = current < 0 ? 0 : current + 1;
                if (next >= 0 && next < list.length) {
                    goToIndex(list[next].step, { animate: true });
                }
                return;
            }
            if (action === 'contents') {
                showContentsPanel();
            }
        }

        function headingInView(el) {
            if (!el || !el.getBoundingClientRect) {
                return false;
            }
            var rect = el.getBoundingClientRect();
            if (rect.width < 1 || rect.height < 1) {
                return false;
            }
            var bounds = viewport.getBoundingClientRect();
            var top = Math.max(rect.top, bounds.top);
            var bottom = Math.min(rect.bottom, bounds.bottom);
            return bottom - top > 8;
        }

        function syncPagerMenu(menu) {
            var list = chapterEntries();
            var current = chapterCursor(list);
            var startSeen = current >= 0
                && list[current].step === state.index
                && headingInView(list[current].el);
            menu.querySelectorAll('[data-tsl-pager-menu-action]').forEach(function (item) {
                var action = item.getAttribute('data-tsl-pager-menu-action');
                var off = false;
                if (action === 'chapter-start') {
                    off = current < 0 || startSeen;
                } else if (action === 'chapter-prev') {
                    off = current <= 0;
                } else if (action === 'chapter-next') {
                    off = current < 0 ? !list.length : current >= list.length - 1;
                }
                item.disabled = off;
            });
        }

        function closePagerMenus() {
            pager.querySelectorAll('[data-tsl-pager-menu]').forEach(function (menu) {
                menu.hidden = true;
            });
        }

        function openPagerMenu(menu) {
            closePagerMenus();
            syncPagerMenu(menu);
            menu.hidden = false;
        }

        var pagerHoldMs = 480;
        var pagerHoldTimer = 0;
        var pagerHoldOpened = false;
        var suppressPagerClick = false;

        function menuItemAt(x, y) {
            var el = document.elementFromPoint(x, y);
            if (!el || !el.closest) {
                return null;
            }
            return el.closest('.tsl-pager-menu-item');
        }

        function armMenuItem(item) {
            pager.querySelectorAll('.tsl-pager-menu-item.is-armed').forEach(function (armed) {
                if (armed !== item) {
                    armed.classList.remove('is-armed');
                }
            });
            if (item && !item.disabled) {
                item.classList.add('is-armed');
            }
        }

        function clearArmedMenuItems() {
            pager.querySelectorAll('.tsl-pager-menu-item.is-armed').forEach(function (armed) {
                armed.classList.remove('is-armed');
            });
        }

        function bindPagerHold(btn, menu) {
            function cancelHold() {
                if (pagerHoldTimer) {
                    window.clearTimeout(pagerHoldTimer);
                    pagerHoldTimer = 0;
                }
            }
            btn.addEventListener('pointerdown', function (ev) {
                if (ev.button != null && ev.button !== 0) {
                    return;
                }
                pagerHoldOpened = false;
                cancelHold();
                if (btn.setPointerCapture) {
                    try {
                        btn.setPointerCapture(ev.pointerId);
                    } catch (err) {
                        /* capture is optional; move and release still use the document */
                    }
                }
                pagerHoldTimer = window.setTimeout(function () {
                    pagerHoldTimer = 0;
                    pagerHoldOpened = true;
                    openPagerMenu(menu);
                }, pagerHoldMs);
            });
            btn.addEventListener('pointermove', function (ev) {
                if (!pagerHoldOpened) {
                    return;
                }
                armMenuItem(menuItemAt(ev.clientX, ev.clientY));
            });
            btn.addEventListener('pointerup', function (ev) {
                cancelHold();
                if (!pagerHoldOpened) {
                    return;
                }
                var item = menuItemAt(ev.clientX, ev.clientY);
                suppressPagerClick = true;
                pagerHoldOpened = false;
                clearArmedMenuItems();
                closePagerMenus();
                if (item && !item.disabled) {
                    runPagerMenuAction(item.getAttribute('data-tsl-pager-menu-action'));
                }
            });
            btn.addEventListener('pointercancel', function () {
                cancelHold();
                if (pagerHoldOpened) {
                    suppressPagerClick = true;
                    pagerHoldOpened = false;
                    clearArmedMenuItems();
                    closePagerMenus();
                }
            });
            btn.addEventListener('contextmenu', function (ev) {
                ev.preventDefault();
            });
            btn.addEventListener('click', function (ev) {
                if (suppressPagerClick || pagerHoldOpened) {
                    suppressPagerClick = false;
                    pagerHoldOpened = false;
                    ev.preventDefault();
                    return;
                }
                if (btn.getAttribute('aria-disabled') === 'true') {
                    return;
                }
                closePagerMenus();
                go(btn === prevBtn ? -1 : 1);
            });
        }

        function buildPagerMenu(side, actions) {
            var menu = document.createElement('div');
            menu.className = 'tsl-pager-menu';
            menu.setAttribute('data-tsl-pager-menu', side);
            menu.setAttribute('role', 'menu');
            menu.hidden = true;
            actions.forEach(function (action) {
                var item = document.createElement('button');
                item.type = 'button';
                item.className = 'tsl-pager-menu-item';
                item.setAttribute('role', 'menuitem');
                item.setAttribute('data-tsl-pager-menu-action', action.id);
                item.textContent = action.label;
                item.addEventListener('click', function () {
                    runPagerMenuAction(action.id);
                    closePagerMenus();
                });
                menu.appendChild(item);
            });
            pager.appendChild(menu);
            return menu;
        }

        var prevMenu = buildPagerMenu('prev', [
            { id: 'chapter-start', label: 'Start of Chapter' },
            { id: 'chapter-prev', label: 'Previous Chapter' },
            { id: 'contents', label: 'Contents' }
        ]);
        var nextMenu = buildPagerMenu('next', [
            { id: 'chapter-next', label: 'Next Chapter' },
            { id: 'contents', label: 'Contents' }
        ]);
        bindPagerHold(prevBtn, prevMenu);
        bindPagerHold(nextBtn, nextMenu);
        document.addEventListener('pointerdown', function (ev) {
            if (ev.target.closest && ev.target.closest('[data-tsl-pager-menu], .tsl-pager-arrow')) {
                return;
            }
            closePagerMenus();
        });
        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') {
                closePagerMenus();
            }
        });

        (function attachMobileSwipe() {
            var touchStartX = 0;
            var touchStartY = 0;
            var touchStartTarget = null;
            var lastTouchTurnAt = 0;
            viewport.addEventListener('touchstart', function (e) {
                if (!tslCompactPagerHost() || !e.touches || !e.touches.length) {
                    return;
                }
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
                touchStartTarget = e.target;
            }, { passive: true });
            viewport.addEventListener('touchend', function (e) {
                if (!tslCompactPagerHost() || !e.changedTouches || !e.changedTouches.length) {
                    return;
                }
                if (isPagerTurnSuppressedTarget(e.target) || isPagerTurnSuppressedTarget(touchStartTarget)) {
                    return;
                }
                var dx = e.changedTouches[0].clientX - touchStartX;
                var dy = e.changedTouches[0].clientY - touchStartY;
                if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                    if (!swipeAllowedFromCenter(touchStartX)) {
                        return;
                    }
                    lastTouchTurnAt = Date.now();
                    if (dx < 0) {
                        go(1);
                    } else {
                        go(-1);
                    }
                    return;
                }
                var rect = viewport.getBoundingClientRect();
                var w = rect.width || viewport.clientWidth;
                if (!compactPagerTurnFromPointer(e.changedTouches[0].clientX)) {
                    return;
                }
                lastTouchTurnAt = Date.now();
            }, { passive: true });
            viewport.addEventListener('click', function (e) {
                if (!tslCompactPagerHost()) {
                    return;
                }
                if (Date.now() - lastTouchTurnAt < 450) {
                    return;
                }
                if (isPagerTurnSuppressedTarget(e.target)) {
                    return;
                }
                compactPagerTurnFromPointer(e.clientX);
            });
        }());

        (function attachCompactPagerChromeFade() {
            var PAGER_CHROME_IDLE_MS = 3200;
            var pagerChromeIdleTimer = 0;

            function showPagerChrome() {
                if (!tslCompactPagerHost()) {
                    pager.classList.remove('is-chrome-collapsed');
                    clearTimeout(pagerChromeIdleTimer);
                    return;
                }
                pager.classList.remove('is-chrome-collapsed');
                clearTimeout(pagerChromeIdleTimer);
                pagerChromeIdleTimer = window.setTimeout(function () {
                    if (tslCompactPagerHost() && !pagerHoldOpened) {
                        pager.classList.add('is-chrome-collapsed');
                    }
                }, PAGER_CHROME_IDLE_MS);
            }

            root._tslPagerShowChrome = showPagerChrome;
            pager.addEventListener('pointerdown', showPagerChrome, true);
            viewport.addEventListener('pointerdown', showPagerChrome, { passive: true, capture: true });
            viewport.addEventListener('touchstart', showPagerChrome, { passive: true, capture: true });
            showPagerChrome();
        }());

        var resizeTimer;
        function schedulePagerRefresh() {
            if (state.scaling) {
                return;
            }
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                if (state.scaling) {
                    return;
                }
                var sz = pagerStageSize();
                var mountEl = root.closest('[data-tsl-mount]');
                if (tslCompactPagerHost()
                    && mountEl
                    && typeof mountEl._tslCompactRepaginate === 'function'
                    && state.stageW >= 0
                    && (Math.abs(sz.w - state.stageW) >= 24 || Math.abs(sz.h - state.stageH) >= 24)) {
                    mountEl._tslCompactRepaginate();
                    return;
                }
                if (root.getAttribute('data-tsl-page-view') !== pageViewMode()) {
                    refresh();
                    return;
                }
                if (state.stageW >= 0
                    && Math.abs(sz.w - state.stageW) < 3
                    && Math.abs(sz.h - state.stageH) < 3) {
                    return;
                }
                refresh();
            }, 160);
        }
        window.addEventListener('resize', schedulePagerRefresh);
        window.addEventListener('orientationchange', schedulePagerRefresh);
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', schedulePagerRefresh);
            window.visualViewport.addEventListener('scroll', schedulePagerRefresh);
        }

        if (typeof ResizeObserver !== 'undefined') {
            var pagerResizeObs = new ResizeObserver(schedulePagerRefresh);
            var fitObsEl = fitContainerEl();
            if (fitObsEl) {
                pagerResizeObs.observe(fitObsEl);
            }
            root._tslPagerResizeObs = pagerResizeObs;
        }

        document.addEventListener('keydown', function onPagerKey(e) {
            if (!root.isConnected || getTslLayout() !== 'pages') {
                return;
            }
            var t = e.target;
            if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) {
                return;
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                go(-1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                go(1);
            }
        });

        coverRotateBtn.addEventListener('click', function () {
            flipBetweenCovers();
        });

        function preparePagerForPrint() {
            if (state.coverFlipping) {
                finishCoverFlip();
            }
            bookFx.finish();
            if (state.scaleRaf) {
                cancelAnimationFrame(state.scaleRaf);
                state.scaleRaf = 0;
            }
            root.setAttribute('data-tsl-page-fit', 'native');
            root.setAttribute('data-tsl-print-all', '1');
            clearPagerStageStyles();
            applyNativePrintSizePolicy();
        }

        root._tslPagerRefresh = refresh;
        root._tslPagerClearStage = clearPagerStageStyles;
        root._tslPagerPreparePrint = preparePagerForPrint;
        root._tslPagerStep = go;
        root._tslPagerGoToIndex = goToIndex;
        root._tslPagerGoToElement = goToElement;
        root._tslPagerInfo = pagerInfo;
        root._tslPagerStepForElement = stepForElement;
        root._tslPagerBookFxPrepare = function (stepEl, dir) {
            return bookFx.prepare(stepEl, dir);
        };
        root._tslPagerBookFxFinish = function () {
            bookFx.finish();
        };
        root._tslPagerSetOnChange = function (fn) {
            root._tslPagerChangeFn = typeof fn === 'function' ? fn : null;
            if (root._tslPagerChangeFn) {
                root._tslPagerChangeFn();
            }
        };
        refresh();
        window.requestAnimationFrame(function () {
            refresh();
        });
        window.requestAnimationFrame(function () {
            applyViewportScale();
            if (tslCompactPagerHost()) {
                var mountEl = root.closest('[data-tsl-mount]');
                if (mountEl
                    && typeof mountEl._tslCompactRepaginate === 'function'
                    && !mountEl._tslCompactDidInitialRepaginate) {
                    mountEl._tslCompactDidInitialRepaginate = true;
                    var trim = nominalTrimPageSizePx();
                    var stage = compactPagerStageBudget(status);
                    if (Math.abs(stage.w - trim.w) >= 20 || Math.abs(stage.h - trim.h) >= 20) {
                        mountEl._tslCompactRepaginate();
                    }
                }
            }
        });
    }

    function normalizeTslParsed(parsed) {
        if (!parsed || !parsed.header) {
            return null;
        }
        var footnotes = pickFootnotesFromParsed(parsed);
        if (parsed.blocks) {
            parsed.footnotes = footnotes;
            return parsed;
        }
        if (parsed.document && parsed.document.blocks) {
            return { header: parsed.header, blocks: parsed.document.blocks, footnotes: footnotes };
        }
        return null;
    }

    /** Front cover is always first; back cover always last (editor position is ignored for layout). */
    function orderBookCoverBlocks(blocks) {
        if (!blocks || !blocks.length) {
            return blocks || [];
        }
        var front = [];
        var mid = [];
        var back = [];
        blocks.forEach(function (b) {
            if (!b || !b.type) {
                mid.push(b);
                return;
            }
            if (b.type === 'front-cover') {
                front.push(b);
            } else if (b.type === 'back-cover') {
                back.push(b);
            } else {
                mid.push(b);
            }
        });
        if (!front.length && !back.length) {
            return blocks;
        }
        return front.concat(mid, back);
    }

    function tslVersionLabelOk(v) {
        return /^\d+\.\d+$/.test(String(v || ''));
    }

    function tslCompareVersionLabels(a, b) {
        var pa = String(a || '0.0').split('.');
        var pb = String(b || '0.0').split('.');
        var maj = (parseInt(pa[0], 10) || 0) - (parseInt(pb[0], 10) || 0);
        if (maj) {
            return maj;
        }
        return (parseInt(pa[1], 10) || 0) - (parseInt(pb[1], 10) || 0);
    }

    function tslDocumentBaseVersion(header) {
        var raw = header && header.documentVersions;
        if (raw && tslVersionLabelOk(raw.base)) {
            return String(raw.base);
        }
        var labels = [];
        if (raw && Array.isArray(raw.labels)) {
            raw.labels.forEach(function (item) {
                var label = String(item || '').trim();
                if (tslVersionLabelOk(label) && labels.indexOf(label) === -1) {
                    labels.push(label);
                }
            });
        }
        if (labels.indexOf('0.0') !== -1) {
            return '0.0';
        }
        if (labels.indexOf('1.0') !== -1) {
            return '1.0';
        }
        if (labels.length) {
            labels.sort(tslCompareVersionLabels);
            return labels[0];
        }
        return '0.0';
    }

    function tslDocumentVersionState(header) {
        var raw = header && header.documentVersions;
        var base = tslDocumentBaseVersion(header);
        var labels = [base];
        if (raw && Array.isArray(raw.labels)) {
            raw.labels.forEach(function (item) {
                var label = String(item || '').trim();
                if (tslVersionLabelOk(label) && labels.indexOf(label) === -1) {
                    labels.push(label);
                }
            });
        }
        labels.sort(tslCompareVersionLabels);
        return { labels: labels, current: labels[labels.length - 1], base: base };
    }

    function tslLatestDocumentVersion(header) {
        return tslDocumentVersionState(header).current;
    }

    function tslDocumentIsVersioned(header, blocks) {
        if (header && header.versioned === true) {
            return true;
        }
        var list = Array.isArray(blocks) ? blocks : [];
        for (var i = 0; i < list.length; i += 1) {
            var block = list[i];
            if (block && block.version && block.of) {
                return true;
            }
        }
        return false;
    }

    function tslPublishedVersionLabel(header) {
        var raw = header && header.documentVersions;
        if (raw && tslVersionLabelOk(raw.current)) {
            return String(raw.current);
        }
        return tslLatestDocumentVersion(header);
    }

    function tslBlocksForDocumentVersion(blocks, header, version) {
        var list = Array.isArray(blocks) ? blocks : [];
        var view = tslVersionLabelOk(version) ? String(version) : tslLatestDocumentVersion(header);
        var base = tslDocumentBaseVersion(header);
        var variants = {};
        list.forEach(function (block) {
            if (!block || !tslVersionLabelOk(block.version) || !block.of) {
                return;
            }
            var baseId = String(block.of);
            if (!variants[baseId]) {
                variants[baseId] = [];
            }
            variants[baseId].push(block);
        });
        var out = [];
        list.forEach(function (block) {
            if (!block || (tslVersionLabelOk(block.version) && block.of)) {
                return;
            }
            var chosen = block;
            if (view !== base && variants[String(block.id)]) {
                variants[String(block.id)].forEach(function (variant) {
                    if (tslCompareVersionLabels(variant.version, view) > 0) {
                        return;
                    }
                    if (chosen === block || tslCompareVersionLabels(variant.version, chosen.version) > 0) {
                        chosen = variant;
                    }
                });
            }
            out.push(chosen);
        });
        return out;
    }

    function tslSetMountDocumentVersion(mount, version) {
        if (!mount || !tslVersionLabelOk(version)) {
            return;
        }
        mount._tslViewVersion = String(version);
        if (mount._tslParsed) {
            remountTslMount(mount, mount._tslParsed);
        }
    }

    function tslVersionBadgeAnchor(mount, root) {
        if (root && root.classList && root.classList.contains('tsl-root')) {
            var pagerWrap = root.querySelector('.tsl-pager-wrap');
            if (pagerWrap) {
                return pagerWrap;
            }
        }
        if (mount) {
            var leanShell = mount.querySelector('[data-tsl-lean-wrap]');
            if (leanShell) {
                return leanShell;
            }
        }
        return root || mount;
    }

    function tslVersionedBlockMap(blocks, header) {
        var map = {};
        var list = Array.isArray(blocks) ? blocks : [];
        var base = tslDocumentBaseVersion(header);
        list.forEach(function (block) {
            if (!block || !block.id) {
                return;
            }
            if (tslVersionLabelOk(block.version) && block.of) {
                map[String(block.id)] = String(block.version);
                map[String(block.of)] = map[String(block.of)] || base;
            }
        });
        return map;
    }

    function tslBlockVersionFamily(blocks, blockId, header) {
        var list = Array.isArray(blocks) ? blocks : [];
        var baseId = String(blockId || '');
        var found = null;
        list.forEach(function (block) {
            if (block && String(block.id) === baseId) {
                found = block;
            }
        });
        if (found && tslVersionLabelOk(found.version) && found.of) {
            baseId = String(found.of);
        }
        var base = null;
        var variants = [];
        list.forEach(function (block) {
            if (!block) {
                return;
            }
            if (String(block.id) === baseId && !(tslVersionLabelOk(block.version) && block.of)) {
                base = block;
            }
            if (tslVersionLabelOk(block.version) && String(block.of) === baseId) {
                variants.push(block);
            }
        });
        var versions = [];
        if (base) {
            versions.push({ label: tslDocumentBaseVersion(header), block: base });
        }
        variants.sort(function (a, b) {
            return tslCompareVersionLabels(a.version, b.version);
        }).forEach(function (block) {
            versions.push({ label: String(block.version), block: block });
        });
        return { baseId: baseId, versions: versions };
    }

    function tslVersionPreviewText(block) {
        var raw = String((block && (block.text || block.title || block.caption)) || '');
        return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function tslResolvePreviewText(mount, block, versionLabel) {
        var header = mount && mount._tslParsed && mount._tslParsed.header ? mount._tslParsed.header : {};
        var raw = tslVersionPreviewText(block);
        var resolved = resolveFields(raw, {
            values: mergeFieldValues(header),
            version: versionLabel || tslDocumentBaseVersion(header),
            keepVersionToken: false
        });
        return String(resolved || '').replace(/\s+/g, ' ').trim();
    }

    function tslToggleBlockVersionPreview(mount, el) {
        if (!mount || !el || !mount._tslParsed) {
            return;
        }
        var existing = el.querySelector('.tsl-version-preview');
        if (existing) {
            existing.remove();
            el.classList.remove('is-version-preview');
            return;
        }
        var id = el.getAttribute('data-tsl-block-id') || el.getAttribute('data-block-id') || '';
        var family = tslBlockVersionFamily(mount._tslParsed.blocks, id, mount._tslParsed.header);
        var shown = el.getAttribute('data-tsl-block-version') || mount._tslViewVersion || tslDocumentBaseVersion(mount._tslParsed.header);
        var others = family.versions.filter(function (item) {
            return item.label !== shown;
        });
        if (!others.length) {
            return;
        }
        var preview = document.createElement('div');
        preview.className = 'tsl-version-preview';
        preview.setAttribute('role', 'dialog');
        preview.setAttribute('aria-label', 'Other version of this block');
        function show(item) {
            preview.textContent = '';
            var label = document.createElement('div');
            label.className = 'tsl-version-preview-label';
            label.textContent = 'Version ' + item.label;
            var body = document.createElement('div');
            body.className = 'tsl-version-preview-body';
            body.textContent = tslResolvePreviewText(mount, item.block, item.label) || '(empty)';
            preview.appendChild(label);
            if (others.length > 1) {
                var picks = document.createElement('div');
                picks.className = 'tsl-version-preview-picks';
                others.forEach(function (choice) {
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.textContent = choice.label;
                    btn.addEventListener('click', function (ev) {
                        ev.preventDefault();
                        ev.stopPropagation();
                        show(choice);
                    });
                    picks.appendChild(btn);
                });
                preview.appendChild(picks);
            }
            preview.appendChild(body);
        }
        show(others[others.length - 1]);
        el.classList.add('is-version-preview');
        el.appendChild(preview);
        tslBindVersionPreviewDismiss();
    }

    function tslCloseVersionPreviews(except) {
        document.querySelectorAll('.tsl-version-preview').forEach(function (preview) {
            if (except && preview === except) {
                return;
            }
            var host = preview.parentElement;
            preview.remove();
            if (host) {
                host.classList.remove('is-version-preview');
            }
        });
    }

    function tslBindVersionPreviewDismiss() {
        if (document._tslVersionPreviewDismiss) {
            return;
        }
        document._tslVersionPreviewDismiss = true;
        document.addEventListener('mousedown', function (e) {
            if (!document.querySelector('.tsl-version-preview')) {
                return;
            }
            if (e.target.closest && (e.target.closest('.tsl-version-preview') || e.target.closest('.tsl-version-mark'))) {
                return;
            }
            tslCloseVersionPreviews();
        });
    }

    function tslPulseBlock(el) {
        if (!el) {
            return;
        }
        el.classList.remove('tsl-version-pulse');
        void el.offsetWidth;
        el.classList.add('tsl-version-pulse');
        window.setTimeout(function () {
            el.classList.remove('tsl-version-pulse');
        }, 1200);
    }

    function tslShowBlockVersionPreview(mount, el, versionLabel) {
        if (!mount || !el || !mount._tslParsed) {
            return;
        }
        var view = mount._tslViewVersion || tslDocumentBaseVersion(mount._tslParsed.header);
        if (!versionLabel || versionLabel === view) {
            tslCloseVersionPreviews();
            return;
        }
        tslCloseVersionPreviews();
        var id = el.getAttribute('data-tsl-block-id') || el.getAttribute('data-block-id') || '';
        var family = tslBlockVersionFamily(mount._tslParsed.blocks, id, mount._tslParsed.header);
        var item = null;
        family.versions.forEach(function (choice) {
            if (choice.label === versionLabel) {
                item = choice;
            }
        });
        if (!item) {
            return;
        }
        var preview = document.createElement('div');
        preview.className = 'tsl-version-preview';
        preview.setAttribute('role', 'dialog');
        var label = document.createElement('div');
        label.className = 'tsl-version-preview-label';
        label.textContent = 'Version ' + item.label;
        var body = document.createElement('div');
        body.className = 'tsl-version-preview-body';
        body.textContent = tslResolvePreviewText(mount, item.block, item.label) || '(empty)';
        preview.appendChild(label);
        preview.appendChild(body);
        el.classList.add('is-version-preview');
        el.appendChild(preview);
        tslBindVersionPreviewDismiss();
    }

    function tslCollectVersionChanges(blocks, header) {
        var list = Array.isArray(blocks) ? blocks : [];
        var values = mergeFieldValues(header || {});
        function changeText(block, versionLabel) {
            var raw = tslVersionPreviewText(block);
            var resolved = resolveFields(raw, {
                values: values,
                version: versionLabel || tslDocumentBaseVersion(header),
                keepVersionToken: false
            });
            return String(resolved || '').replace(/\s+/g, ' ').trim();
        }
        var bases = {};
        list.forEach(function (block) {
            if (block && block.id && !(tslVersionLabelOk(block.version) && block.of)) {
                bases[String(block.id)] = block;
            }
        });
        var groups = {};
        list.forEach(function (block) {
            if (!block || !tslVersionLabelOk(block.version) || !block.of) {
                return;
            }
            var label = String(block.version);
            if (!groups[label]) {
                groups[label] = [];
            }
            groups[label].push({
                id: String(block.of),
                text: changeText(block, label) || changeText(bases[String(block.of)], tslDocumentBaseVersion(header)) || 'Changed block'
            });
        });
        Object.keys(bases).forEach(function (baseId) {
            var hasVariant = list.some(function (block) {
                return block && tslVersionLabelOk(block.version) && String(block.of) === baseId;
            });
            if (!hasVariant) {
                return;
            }
            var baseLabel = tslDocumentBaseVersion(header);
            if (!groups[baseLabel]) {
                groups[baseLabel] = [];
            }
            groups[baseLabel].push({
                id: baseId,
                text: changeText(bases[baseId], baseLabel) || 'Changed block'
            });
        });
        return Object.keys(groups).sort(tslCompareVersionLabels).map(function (label) {
            return { version: label, items: groups[label] };
        });
    }

    function tslJumpToDocumentBlock(mount, blockId, versionLabel) {
        if (!mount || !blockId) {
            return false;
        }
        var family = mount._tslParsed ? tslBlockVersionFamily(mount._tslParsed.blocks, blockId, mount._tslParsed.header) : { baseId: String(blockId), versions: [] };
        var ids = [String(blockId), family.baseId];
        family.versions.forEach(function (item) {
            if (item.block && item.block.id) {
                ids.push(String(item.block.id));
            }
        });
        var target = null;
        ids.forEach(function (id) {
            if (target || !id) {
                return;
            }
            target = mount.querySelector('[data-tsl-block-id="' + id + '"], [data-block-id="' + id + '"]');
        });
        if (!target) {
            return false;
        }
        var jumped = false;
        if (typeof navigateToInDocumentAnchor === 'function') {
            var root = target.closest('.tsl-root') || mount.querySelector('.tsl-root') || mount;
            jumped = !!navigateToInDocumentAnchor(target, root, { animate: true });
        }
        if (!jumped && typeof scrollTslElementIntoView === 'function') {
            jumped = !!scrollTslElementIntoView(target, { behavior: 'smooth', block: 'center' });
        }
        if (!jumped) {
            target.scrollIntoView({ block: 'center' });
        }
        tslPulseBlock(target);
        tslShowBlockVersionPreview(mount, target, versionLabel);
        return true;
    }

    function tslDecorateVersionedBlocks(mount, root) {
        if (!mount || !root || !mount._tslParsed) {
            return;
        }
        var map = tslVersionedBlockMap(mount._tslParsed.blocks, mount._tslParsed.header);
        var view = mount._tslViewVersion || tslDocumentBaseVersion(mount._tslParsed.header);
        root.querySelectorAll('[data-tsl-block-id], [data-block-id]').forEach(function (el) {
            var id = el.getAttribute('data-tsl-block-id') || el.getAttribute('data-block-id') || '';
            if (!id || !map[id]) {
                return;
            }
            var shown = map[id] || view;
            (mount._tslParsed.blocks || []).forEach(function (item) {
                if (item && String(item.id) === String(id) && tslVersionLabelOk(item.version) && item.of) {
                    shown = String(item.version);
                }
            });
            el.setAttribute('data-tsl-versioned', '1');
            el.setAttribute('data-tsl-block-version', shown);
            if (el.querySelector('.tsl-version-mark')) {
                return;
            }
            var mark = document.createElement('button');
            mark.type = 'button';
            mark.className = 'tsl-version-mark';
            mark.setAttribute('title', 'Preview another version');
            mark.setAttribute('aria-label', 'Preview another version of this block');
            mark.textContent = '◇';
            mark.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                tslToggleBlockVersionPreview(mount, el);
            });
            el.appendChild(mark);
        });
    }

    function tslBuildVersionControl(mount, state, view) {
        var control = document.createElement('span');
        control.className = 'tsl-version-badge-control tsl-version-inline';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tsl-version-badge-btn';
        btn.setAttribute('aria-haspopup', 'listbox');
        btn.textContent = view;
        var menu = document.createElement('div');
        menu.className = 'tsl-version-badge-menu';
        menu.hidden = true;
        state.labels.forEach(function (label) {
            var item = document.createElement('button');
            item.type = 'button';
            item.textContent = label;
            item.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                tslSetMountDocumentVersion(mount, label);
            });
            menu.appendChild(item);
        });
        btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            menu.hidden = !menu.hidden;
        });
        control.appendChild(btn);
        control.appendChild(menu);
        return control;
    }

    function tslReplaceVersionTokens(mount, root, state, view) {
        if (!root) {
            return 0;
        }
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var texts = [];
        var node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue && /\[[Vv]ersion\]/.test(node.nodeValue)) {
                texts.push(node);
            }
        }
        var count = 0;
        texts.forEach(function (textNode) {
            var raw = String(textNode.nodeValue || '');
            var re = /\[[Vv]ersion\]/g;
            var frag = document.createDocumentFragment();
            var last = 0;
            var match;
            while ((match = re.exec(raw)) !== null) {
                if (match.index > last) {
                    frag.appendChild(document.createTextNode(raw.slice(last, match.index)));
                }
                frag.appendChild(tslBuildVersionControl(mount, state, view));
                last = match.index + match[0].length;
                count += 1;
            }
            if (last < raw.length) {
                frag.appendChild(document.createTextNode(raw.slice(last)));
            }
            if (textNode.parentNode) {
                textNode.parentNode.replaceChild(frag, textNode);
            }
        });
        return count;
    }

    function tslEnhanceVersionChrome(mount, root, header) {
        if (!mount || !root) {
            return;
        }
        var state = tslDocumentVersionState(header);
        var view = mount._tslViewVersion || state.current;
        var versioned = tslDocumentIsVersioned(header, mount._tslParsed && mount._tslParsed.blocks);
        tslDecorateVersionedBlocks(mount, root);
        var inlineCount = 0;
        if (versioned && state.labels.length > 1) {
            inlineCount = tslReplaceVersionTokens(mount, root, state, view);
            if (!inlineCount) {
                inlineCount = root.querySelectorAll('.tsl-version-inline').length;
            }
        }
        var anchor = tslVersionBadgeAnchor(mount, root);
        var badge = mount.querySelector('[data-tsl-version-badge]');
        if (versioned && state.labels.length > 1 && inlineCount === 0) {
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'tsl-version-badge';
                badge.setAttribute('data-tsl-version-badge', '1');
            }
            if (anchor && badge.parentNode !== anchor) {
                anchor.insertBefore(badge, anchor.firstChild);
            }
            badge.textContent = '';
            badge.appendChild(tslBuildVersionControl(mount, state, view));
        } else if (badge) {
            badge.remove();
        }
    }

    function render(mount, parsed) {
        parsed = normalizeTslParsed(parsed);
        if (!parsed) {
            return null;
        }
        var header = parsed.header;
        var versioned = tslDocumentIsVersioned(header, parsed.blocks);
        var viewVersion = versioned
            ? (mount && mount._tslViewVersion ? String(mount._tslViewVersion) : tslLatestDocumentVersion(header))
            : tslPublishedVersionLabel(header);
        if (mount) {
            mount._tslViewVersion = viewVersion;
        }
        var blocks = orderBookCoverBlocks(versioned
            ? tslBlocksForDocumentVersion(parsed.blocks, header, viewVersion)
            : parsed.blocks);
        beginFootnoteRender(blocks, parsed.footnotes);
        ensureHeadingNumbers(blocks, header);
        var page = header.page;
        var ty = header.typography;
        var layoutMode = layoutModeForDocument(header, blocks);
        page = pageSpecForPagination(header, blocks);
        var root = document.createElement('div');
        root.className = 'tsl-root';
        root.setAttribute('data-tsl-layout', layoutMode);
        root.setAttribute('data-tsl-theme', header.theme || 'default');
        if (documentHasPageFooterBlocks(blocks)) {
            root.setAttribute('data-tsl-page-chrome-footer', '1');
        }
        if (ty.hyphenation) {
            root.setAttribute('data-tsl-hyphenate', '1');
        }
        var pageLayout = pageReaderLayout(page);
        root.style.setProperty('--tsl-page-w', pageLayout.pageWidthMm + 'mm');
        root.style.setProperty('--tsl-page-h', pageLayout.pageHeightMm + 'mm');
        root.style.setProperty('--tsl-trim-w', page.trimMM.width + 'mm');
        root.style.setProperty('--tsl-trim-h', page.trimMM.height + 'mm');
        root.style.setProperty('--tsl-pad-t', pageLayout.padTopMm + 'mm');
        root.style.setProperty('--tsl-pad-b', pageLayout.padBottomMm + 'mm');
        root.style.setProperty('--tsl-pad-out', pageLayout.padOutsideMm + 'mm');
        root.style.setProperty('--tsl-pad-gutter', pageLayout.padGutterMm + 'mm');
        root.style.setProperty('--tsl-doc-font', ty.fontFamily);
        root.style.setProperty('--tsl-size-base', ty.sizePt + 'pt');
        root.style.setProperty('--tsl-lh', String(ty.lineHeight));
        root.style.setProperty('--tsl-text-align', ty.paragraphAlign);
        root.style.setProperty('--tsl-indent', ty.paragraphIndentIn > 0 ? ty.paragraphIndentIn + 'in' : '0');
        root.style.setProperty('--tsl-para-space', ty.paragraphSpacingPt > 0 ? ty.paragraphSpacingPt + 'pt' : '0.85em');
        root.style.setProperty('--tsl-row-gap', (page.rowGapMM != null ? page.rowGapMM : 2) + 'mm');
        root.style.setProperty('--tsl-bleed', pageLayout.bleedMm + 'mm');
        if (pageLayout.bleedMm > 0) {
            root.setAttribute('data-tsl-bleed', '1');
        } else {
            root.removeAttribute('data-tsl-bleed');
        }

        if (tslCompactPagerHost()) {
            root.setAttribute('data-tsl-compact-pager', '1');
        }

        var measurePage = document.createElement('section');
        measurePage.className = 'tsl-page tsl-measure-page';
        measurePage.setAttribute('data-tsl-side', 'any');
        measurePage.setAttribute('aria-hidden', 'true');
        var measureHeaderSlot = document.createElement('div');
        measureHeaderSlot.className = 'tsl-measure-chrome';
        var measureBody = document.createElement('div');
        measureBody.className = 'tsl-body';
        var measureFooterSlot = document.createElement('div');
        measureFooterSlot.className = 'tsl-measure-chrome';
        measurePage.appendChild(measureHeaderSlot);
        measurePage.appendChild(measureBody);
        measurePage.appendChild(measureFooterSlot);
        root.appendChild(measurePage);
        mount.innerHTML = '';
        mount.appendChild(root);
        applyReadingPrefs(root);
        var headerState = { any: null, left: null, right: null };
        var footerState = { any: null, left: null, right: null };

        function copySideChromeState(state) {
            return { any: state.any, left: state.left, right: state.right };
        }

        /** Running header/footer after each block index. Chrome starts empty and begins on the page that meets the block. */
        function buildRunningChromeTimeline(blockList) {
            var h = { any: null, left: null, right: null };
            var f = { any: null, left: null, right: null };
            var timeline = [];
            var i;
            for (i = 0; i < blockList.length; i += 1) {
                var blk = blockList[i];
                if (blk && blk.type === 'pageheader') {
                    h[blockChromeSide(blk)] = blk;
                }
                if (blk && blk.type === 'pagefooter') {
                    f[blockChromeSide(blk)] = blk;
                }
                timeline[i] = { header: copySideChromeState(h), footer: copySideChromeState(f) };
            }
            return timeline;
        }

        var runningChromeTimeline = buildRunningChromeTimeline(blocks);
        var bi = 0;

        function refreshCurrentPageChrome() {
            if (!current || current.fullBleed) {
                return;
            }
            current.header = pickSide(headerState, current.side);
            current.footer = pickSide(footerState, current.side);
        }

        function applyRunningChromeFromTimeline(pg) {
            if (!pg || pg.fullBleed) {
                return;
            }
            var idx = typeof pg.endBlockIndex === 'number' ? pg.endBlockIndex : (blocks.length - 1);
            idx = Math.max(0, Math.min(blocks.length - 1, idx));
            var snap = runningChromeTimeline[idx] || runningChromeTimeline[blocks.length - 1];
            if (!snap) {
                pg.header = pickSide(headerState, pg.side);
                pg.footer = pickSide(footerState, pg.side);
                return;
            }
            pg.header = pickSide(snap.header, pg.side);
            pg.footer = pickSide(snap.footer, pg.side);
        }
        var physical = 0;
        var pages = [];
        var blockPi = typeof WeakMap === 'function' ? new WeakMap() : null;
        var blockNest = typeof WeakMap === 'function' ? new WeakMap() : null;
        var pieceGroup = 1;
        var pageHints = [];
        var pageHintKey = '';
        var pageHintsFromCache = false;
        blocks.forEach(function (block, blockIndex) {
            if (block && blockPi) {
                blockPi.set(block, blockIndex);
            }
            if (block && block.type === 'column' && Array.isArray(block.blocks) && blockNest) {
                block.blocks.forEach(function (child, childIndex) {
                    if (child) {
                        blockNest.set(child, { i: blockIndex, n: childIndex });
                    }
                });
            }
        });
        function hintPieceBlock(piece) {
            var b = piece && blocks[piece.i];
            if (b && piece.n != null && b.type === 'column' && Array.isArray(b.blocks)) {
                return b.blocks[piece.n] || null;
            }
            return b || null;
        }
        function hintPieceIndex(block) {
            if (!block) {
                return null;
            }
            var idx = blockPi && blockPi.get(block);
            if (typeof idx === 'number') {
                return { i: idx };
            }
            var nest = blockNest && blockNest.get(block);
            if (nest && typeof nest.i === 'number') {
                return nest;
            }
            return null;
        }
        var values = mergeFieldValues(header);
        var readMode = header.readMode !== false;
        var runningHeader = '';
        var blockRenderCtx = { allBlocks: blocks, header: header };

        function chromeBlockIndex(block) {
            if (!block) {
                return -1;
            }
            var idx = blocks.indexOf(block);
            return typeof idx === 'number' ? idx : -1;
        }

        function laterChromeBlock(a, b) {
            if (!a) {
                return b || null;
            }
            if (!b) {
                return a;
            }
            return chromeBlockIndex(a) >= chromeBlockIndex(b) ? a : b;
        }

        /** side any applies to both pages; left/right override that side until a later applicable block. */
        function pickSide(state, side) {
            if (!state) {
                return null;
            }
            if (side === 'left' || side === 'right') {
                return laterChromeBlock(state[side], state.any);
            }
            if (state.any) {
                return state.any;
            }
            return laterChromeBlock(state.left, state.right);
        }

        function startPage(opts) {
            if (pages.length) {
                snapshotPageHint(pages[pages.length - 1]);
            }
            physical += 1;
            var side = pageSideForLayout(header, physical, layoutMode);
            var pg = {
                side: side,
                physical: physical,
                pageNo: displayPageNo(header, physical),
                fullBleed: !!(opts && opts.fullBleed),
                keepSpread: !!(opts && opts.keepSpread),
                cover: (opts && opts.cover) || '',
                endBlockIndex: typeof bi === 'number' ? Math.max(0, bi) : 0,
                body: document.createElement('div')
            };
            pg.body.className = 'tsl-body';
            pages.push(pg);
            applyRunningChromeFromTimeline(pg);
            return pg;
        }

        function collectPageHeadingTexts(body) {
            var texts = [];
            body.querySelectorAll('.tsl-block--title, .tsl-block--h1, .tsl-block--h2, .tsl-block--h3').forEach(function (el) {
                if (el.closest('.tsl-toc, .studio-lean-toc, .tsl-book-index, .tsl-image-index, .studio-lean-image-index, .studio-lean-list-title')) {
                    return;
                }
                var clone = el.cloneNode(true);
                clone.querySelectorAll('.tsl-subslot, .studio-lean-subtitle, .studio-lean-subheading').forEach(function (slot) {
                    slot.remove();
                });
                var t = (clone.textContent || '').trim();
                if (t) {
                    texts.push(t);
                }
            });
            return texts;
        }

        /** Verso: first heading on page; recto: last; otherwise carry from prior pages. */
        function resolveRunningHeadersOnPages(pageList) {
            var carry = '';
            pageList.forEach(function (pg) {
                var headings = collectPageHeadingTexts(pg.body);
                if (headings.length) {
                    if (pg.side === 'left') {
                        pg.resolvedRunningHeader = headings[0];
                    } else if (pg.side === 'right') {
                        pg.resolvedRunningHeader = headings[headings.length - 1];
                    } else {
                        pg.resolvedRunningHeader = headings[headings.length - 1];
                    }
                    carry = headings[headings.length - 1];
                } else {
                    pg.resolvedRunningHeader = carry;
                }
            });
        }

        function pageFieldRunningHeader(pg) {
            if (pg && pg.resolvedRunningHeader != null) {
                return pg.resolvedRunningHeader;
            }
            return '';
        }

        var current = null;
        var mmPx = 96 / 25.4;
        var trimWidthPxCache = 0;
        var bodyInnerWidthPxCache = { any: 0, left: 0, right: 0 };
        /* measureBody is shared by every probe; measureGen changes whenever it is cleared so
           the incremental page copy used by fitsOnPage knows when to rebuild. */
        var measureGen = 0;
        var measureChromeKey = null;
        var flowMeasure = null;

        /**
         * Body budget: trim page minus header/footer chrome (footer is the floor for flow).
         * Returns true when the measure page chrome changed (body budget may differ).
         */
        function syncMeasurePageForSide(side, pg) {
            var s = side || (pg && pg.side) || (current && current.side) || 'any';
            var keyPageNo = pg && pg.pageNo != null ? pg.pageNo : 1;
            var keyHdr = pg ? pg.header : pickSide(headerState, s);
            var keyFtr = pg ? pg.footer : pickSide(footerState, s);
            if (measureChromeKey
                && measureChromeKey.side === s
                && measureChromeKey.pageNo === keyPageNo
                && measureChromeKey.hdr === keyHdr
                && measureChromeKey.ftr === keyFtr
                && measureChromeKey.runningHeader === runningHeader) {
                return false;
            }
            measureChromeKey = { side: s, pageNo: keyPageNo, hdr: keyHdr, ftr: keyFtr, runningHeader: runningHeader };
            measurePage.setAttribute('data-tsl-side', s);
            measurePage.style.width = pageTrimWidthPx() + 'px';
            var layoutMm = pageReaderLayout(page);
            measurePage.style.height = layoutMm.pageHeightMm + 'mm';
            measurePage.style.minHeight = layoutMm.pageHeightMm + 'mm';
            measurePage.style.maxHeight = layoutMm.pageHeightMm + 'mm';
            measureHeaderSlot.innerHTML = '';
            measureFooterSlot.innerHTML = '';
            var draftCtx = {
                values: values,
                runningHeader: runningHeader,
                pageNo: pg && pg.pageNo != null ? pg.pageNo : 1,
                side: s,
                pageCount: 1,
                version: mount && mount._tslViewVersion ? mount._tslViewVersion : tslPublishedVersionLabel(header),
                keepVersionToken: versioned && tslDocumentVersionState(header).labels.length > 1
            };
            var hdr = pg ? pg.header : pickSide(headerState, s);
            var ftr = pg ? pg.footer : pickSide(footerState, s);
            if (hdr) {
                measureHeaderSlot.appendChild(renderRegion(hdr, 'header', page.headerRule, draftCtx, readMode));
            }
            if (ftr) {
                measureFooterSlot.appendChild(renderRegion(ftr, 'footer', page.footerRule, draftCtx, readMode));
            }
            var innerW = pageBodyInnerWidthPx(s);
            measureBody.style.width = innerW + 'px';
            measureBody.style.maxWidth = innerW + 'px';
            measureBody.style.overflow = 'hidden';
            return true;
        }

        function measureBodyBudgetPx(side, pg) {
            syncMeasurePageForSide(side, pg);
            measureBody.innerHTML = '';
            measureGen += 1;
            return Math.max(pageFlowMinBodyBudgetPx(), measureBody.clientHeight);
        }

        function prepareMeasureBodyStack(side, pg) {
            syncMeasurePageForSide(side, pg);
            measureBody.innerHTML = '';
            measureGen += 1;
            var budget = Math.max(pageFlowMinBodyBudgetPx(), measureBody.clientHeight);
            var stack = document.createElement('div');
            stack.className = 'tsl-measure-stack';
            stack.style.width = '100%';
            stack.style.maxWidth = '100%';
            stack.style.height = 'auto';
            stack.style.boxSizing = 'border-box';
            measureBody.appendChild(stack);
            return { budget: budget, stack: stack };
        }

        /**
         * Measure stack holding a copy of pg.body. Page bodies only grow while paginating,
         * so rows added since the last probe are appended instead of re-cloning the page.
         */
        function syncFlowMeasure(pg) {
            var nodes = pg.body.childNodes;
            var fm = flowMeasure;
            var valid = !syncMeasurePageForSide(pg.side, pg)
                && fm && fm.pg === pg && fm.gen === measureGen && fm.sources.length <= nodes.length;
            var i;
            if (valid) {
                for (i = 0; i < fm.sources.length; i += 1) {
                    if (fm.sources[i] !== nodes[i]) {
                        valid = false;
                        break;
                    }
                }
            }
            if (!valid) {
                var shell = prepareMeasureBodyStack(pg.side, pg);
                fm = flowMeasure = { pg: pg, gen: measureGen, sources: [], stack: shell.stack, budget: shell.budget };
            }
            for (i = fm.sources.length; i < nodes.length; i += 1) {
                fm.stack.appendChild(cloneForMeasure(nodes[i]));
                fm.sources.push(nodes[i]);
            }
            return fm;
        }

        /** True when existing page body plus optional row fits above the page footer. */
        function fitsOnPage(pg, extraRow) {
            if (!pg) {
                return true;
            }
            var fm = syncFlowMeasure(pg);
            var probe = extraRow || null;
            if (probe) {
                fm.stack.appendChild(probe);
            }
            lockColophonImageBoxes(fm.stack);
            var height = fm.stack.scrollHeight;
            if (probe) {
                fm.stack.removeChild(probe);
            }
            return pageFlowFitsHeight(height, fm.budget);
        }

        function measureRowHeight(row, side, pg) {
            var shell = prepareMeasureBodyStack(side, pg);
            shell.stack.appendChild(cloneForMeasure(row));
            return shell.stack.scrollHeight;
        }

        function pageTrimWidthPx() {
            if (trimWidthPxCache) {
                return trimWidthPxCache;
            }
            trimWidthPxCache = Math.max(120, parseCssLengthToPx(root, page.trimMM.width + 'mm'));
            return trimWidthPxCache;
        }

        function pageBodyInnerWidthPx(side) {
            var key = page.kind === 'print' && page.usePrintGutters ? (side || 'any') : 'any';
            if (key !== 'left' && key !== 'right') {
                key = 'any';
            }
            if (bodyInnerWidthPxCache[key]) {
                return bodyInnerWidthPxCache[key];
            }
            var trim = pageTrimWidthPx();
            var out = parseCssLengthToPx(root, page.marginsMM.outside + 'mm');
            var gut = parseCssLengthToPx(root, page.marginsMM.gutter + 'mm');
            var mirrored = page.kind === 'print' && page.usePrintGutters;
            bodyInnerWidthPxCache[key] = pageBodyInnerWidthPxPure(trim, out, gut, mirrored ? key : 'any');
            return bodyInnerWidthPxCache[key];
        }

        function measurePageContentWidthPx(side) {
            if (layoutMode === 'pages' || tslAuthorPrintLayout() || getPageFit() === 'native') {
                return pageBodyInnerWidthPx(side || (current && current.side) || 'any');
            }
            var nominal = pageTrimWidthPx();
            var mount = root.closest('[data-tsl-mount]') || root.parentElement;
            var mountW = mount && mount.clientWidth ? mount.clientWidth : 0;
            var scaledNominal = nominal * paginationReaderScale();
            if (mountW > 0) {
                return Math.max(120, Math.min(scaledNominal, mountW));
            }
            return Math.max(120, scaledNominal);
        }

        function ensurePage() {
            if (!current) {
                current = startPage();
            }
        }

        function appendBlockToColumn(col, b) {
            var type = b.type;
            if (type === 'bullet' || type === 'todo') {
                var listType = type === 'todo' ? 'todo' : resolveBlockRules(b).props.bulletStyle;
                var ul = col.querySelector('.tsl-list[data-list-type="' + listType + '"]');
                if (!ul) {
                    ul = document.createElement(type === 'todo' ? 'ul' : bulletListTag(listType));
                    ul.className = 'tsl-list' + (type === 'todo' ? ' tsl-list--todo' : '');
                    ul.setAttribute('data-list-type', listType);
                    if (type === 'bullet') {
                        applyBlockRules(ul, { type: 'bullet', bulletStyle: listType });
                        /* Each bullet block is its own flow row/column, so ordinal lists must
                           continue the count of the consecutive run (spec §6.9), as lean does. */
                        if (ul.tagName === 'OL') {
                            var runPos = bulletRunPosition(b, blocks, listType);
                            if (runPos > 1) {
                                ul.setAttribute('start', String(runPos));
                            }
                        }
                    }
                    col.appendChild(ul);
                }
                ul.appendChild(applyBlockRules(renderListItem(b, type), b));
                return;
            }
            col.appendChild(renderBlock(b, blockRenderCtx));
        }

        function cloneBlockShallow(b) {
            var c = {};
            Object.keys(b).forEach(function (k) {
                c[k] = b[k];
            });
            return c;
        }

        /**
         * One page fragment of a split block. Non-first fragments are continuations:
         * no drop cap (so no studio-has-dropcap flag) and tsl-block--continued (tsl.css
         * drops the first-line indent there).
         */
        function fragmentBlock(b, startSegment, inlineHtmlText) {
            var c = cloneBlockShallow(b);
            if (inlineHtmlText) {
                c._tslInlineHtml = true;
            }
            if (startSegment > 0) {
                c.dropCap = null;
                c._tslContinued = true;
            }
            return c;
        }

        function blockTypeIsSplittable(b) {
            if (!b || !b.type) {
                return false;
            }
            if (b.type === 'code') {
                return true;
            }
            return b.type === 'paragraph' || b.type === 'quote' || b.type === 'aside'
                || b.type === 'title' || b.type === 'h1' || b.type === 'h2' || b.type === 'h3';
        }

        function columnFlowTarget() {
            var flow = ensureReaderColFlow();
            return flow.side === 'right' ? flow.right : flow.left;
        }

        function appendColumnFlowRow(row) {
            columnFlowTarget().appendChild(row);
            measureGen += 1;
        }

        function columnFlowRowFits(row) {
            var col = columnFlowTarget();
            col.appendChild(row);
            measureGen += 1;
            var fits = fitsOnPage(current, null);
            col.removeChild(row);
            measureGen += 1;
            return fits;
        }

        function advanceColumnFlow() {
            var flow = current && current.colFlow;
            if (flow && flow.side !== 'right') {
                flow.side = 'right';
                return;
            }
            if (flow && flow.wrap && flow.wrap.parentNode && !flow.left.childNodes.length && !flow.right.childNodes.length) {
                flow.wrap.parentNode.removeChild(flow.wrap);
            }
            if (current) {
                current.colFlow = null;
            }
            current = startPage();
        }

        function appendSplittableSegments(b, rowClass, segments, joinFn, inlineHtmlText) {
            if (!segments.length) {
                ensurePage();
                if (readerUsesColumnFlow(b)) {
                    appendColumnFlowRow(buildFlowRow([b], 'full'));
                } else {
                    current.body.appendChild(buildFlowRow([b], rowClass));
                }
                return;
            }
            var si = 0;
            while (si < segments.length) {
                ensurePage();
                var inCols = readerUsesColumnFlow(b);
                if (!inCols) {
                    while (current.body.childNodes.length && !current._flowFits && !fitsOnPage(current, null)) {
                        current = startPage();
                    }
                    inCols = readerUsesColumnFlow(b);
                } else {
                    var overflowGuard = 0;
                    while (overflowGuard < 8 && current.colFlow && columnFlowTarget().childNodes.length && !fitsOnPage(current, null)) {
                        overflowGuard += 1;
                        advanceColumnFlow();
                        ensurePage();
                    }
                }
                var remain = segments.length - si;
                var useClass = inCols ? 'full' : rowClass;
                var fullTrial = fragmentBlock(b, si, inlineHtmlText);
                fullTrial.text = joinFn(segments.slice(si, si + remain));
                var fullRow = buildFlowRow([fullTrial], useClass);
                var fullFits = inCols ? columnFlowRowFits(fullRow) : fitsOnPage(current, fullRow);
                if (fullFits) {
                    noteSlice(b, si, si + remain, useClass, segments.length, inlineHtmlText ? 'w' : 'l');
                    if (inCols) {
                        appendColumnFlowRow(fullRow);
                    } else {
                        current.body.appendChild(fullRow);
                        current._flowFits = true;
                    }
                    si += remain;
                    continue;
                }
                var lo = 1;
                var hi = remain - 1;
                var best = 0;
                while (lo <= hi) {
                    var mid = Math.floor((lo + hi) / 2);
                    var trial = fragmentBlock(b, si, inlineHtmlText);
                    trial.text = joinFn(segments.slice(si, si + mid));
                    var trialRow = buildFlowRow([trial], useClass);
                    var trialFits = inCols ? columnFlowRowFits(trialRow) : fitsOnPage(current, trialRow);
                    if (trialFits) {
                        best = mid;
                        lo = mid + 1;
                    } else {
                        hi = mid - 1;
                    }
                }
                if (best < 1) {
                    if (inCols) {
                        if (columnFlowTarget().childNodes.length) {
                            advanceColumnFlow();
                            continue;
                        }
                    } else if (current.body.childNodes.length) {
                        // Nothing fits here: re-measure this fragment on a fresh page instead
                        // of forcing a one-word fragment (which would drop a cap on one word).
                        current = startPage();
                        continue;
                    }
                    best = 1;
                    current._flowFits = false;
                } else if (!inCols) {
                    current._flowFits = true;
                }
                var placedFrom = si;
                var chunkBlock = fragmentBlock(b, si, inlineHtmlText);
                chunkBlock.text = joinFn(segments.slice(si, si + best));
                noteSlice(b, placedFrom, placedFrom + best, useClass, segments.length, inlineHtmlText ? 'w' : 'l');
                var chunkRow = buildFlowRow([chunkBlock], useClass);
                if (inCols) {
                    appendColumnFlowRow(chunkRow);
                } else {
                    current.body.appendChild(chunkRow);
                }
                si += best;
            }
        }

        function appendSplittableTextBlock(b, rowClass) {
            if (b.type === 'code') {
                appendSplittableSegments(b, rowClass, String(b.text || '').split('\n'), function (lines) {
                    return lines.join('\n');
                });
                return;
            }
            // Split at word boundaries but carry the inline HTML runs (bold, italic, links…).
            var src = inlineWordRanges(blockInlineHtml(b));
            if (!src.words.length) {
                ensurePage();
                current.body.appendChild(buildFlowRow([b], rowClass));
                noteSlice(b, 0, 0, rowClass, 0, '');
                return;
            }
            appendSplittableSegments(b, rowClass, src.words, function (words) {
                return sliceInlineWords(src.root, words[0], words[words.length - 1]);
            }, true);
        }

        function flowColInnerWidthPx(rowClass, side) {
            var full = pageBodyInnerWidthPx(side);
            if (rowClass === 'full') {
                return full;
            }
            var gapRaw = getComputedStyle(root).getPropertyValue('--tsl-col-gap').trim();
            if (!gapRaw) {
                gapRaw = getComputedStyle(root).getPropertyValue('--tsl-row-gap').trim();
            }
            var gap = gapRaw ? parseCssLengthToPx(root, gapRaw) : 24;
            if (gap < 1) {
                gap = 24;
            }
            return Math.max(80, (full - gap) / 2);
        }

        function measureTableCellWidthPx(text, colInnerW, side, pg) {
            var shell = prepareMeasureBodyStack(side, pg);
            var col = document.createElement('div');
            col.className = 'tsl-col';
            col.style.width = colInnerW + 'px';
            col.style.maxWidth = colInnerW + 'px';
            var table = document.createElement('table');
            table.className = 'tsl-block tsl-block--table';
            table.style.tableLayout = 'auto';
            table.style.width = 'auto';
            var tr = document.createElement('tr');
            var td = document.createElement('td');
            td.style.whiteSpace = 'nowrap';
            td.textContent = text || '\u00a0';
            tr.appendChild(td);
            table.appendChild(tr);
            col.appendChild(table);
            shell.stack.appendChild(col);
            return table.offsetWidth + 2;
        }

        function planTableColWidthsMeasured(cells, headerRow, colInnerW, side, pg) {
            return planTableColWidthsMeasuredWith(cells, headerRow, colInnerW, function (text) {
                return measureTableCellWidthPx(text, colInnerW, side, pg);
            });
        }

        function buildTableFlowRow(block, rowClass, slice, plan) {
            var chunk = cloneBlockShallow(block);
            chunk._tslTableSlice = slice;
            chunk._tslTableColPlan = plan;
            if (slice.start > (resolveBlockRules(block).props.header ? 1 : 0)) {
                chunk._tslContinued = true;
            }
            return buildFlowRow([chunk], rowClass);
        }

        function appendPaginatedTableBlock(b, rowClass) {
            var cells = tableNormalizedCells(b.cells);
            if (!cells.length) {
                ensurePage();
                current.body.appendChild(buildFlowRow([b], rowClass));
                if (current) {
                    current.endBlockIndex = bi;
                }
                return;
            }
            var headerRow = resolveBlockRules(b).props.header;
            var dataStart = headerRow ? 1 : 0;
            if (cells.length <= dataStart) {
                ensurePage();
                current.body.appendChild(buildFlowRow([b], rowClass));
                if (current) {
                    current.endBlockIndex = bi;
                }
                return;
            }
            /* One <table> per page *fragment*, but pack as many rows as fit (not one row per table).
               Binary search row count like appendSplittableSegments. */
            var rowIdx = dataStart;
            while (rowIdx < cells.length) {
                ensurePage();
                while (current.body.childNodes.length && !fitsOnPage(current, null)) {
                    current = startPage();
                }
                var colW = flowColInnerWidthPx(rowClass, current.side);
                var plan = planTableColWidthsMeasured(cells, headerRow, colW, current.side, current);
                var remain = cells.length - rowIdx;
                var fullSlice = { start: rowIdx, end: cells.length };
                var fullRow = buildTableFlowRow(b, rowClass, fullSlice, plan);
                if (fitsOnPage(current, fullRow)) {
                    noteSlice(b, rowIdx, cells.length, rowClass, cells.length, 'tbl');
                    current.body.appendChild(fullRow);
                    break;
                }
                var lo = 1;
                var hi = remain - 1;
                var best = 0;
                while (lo <= hi) {
                    var mid = Math.floor((lo + hi) / 2);
                    var trySlice = { start: rowIdx, end: rowIdx + mid };
                    var trialRow = buildTableFlowRow(b, rowClass, trySlice, plan);
                    if (fitsOnPage(current, trialRow)) {
                        best = mid;
                        lo = mid + 1;
                    } else {
                        hi = mid - 1;
                    }
                }
                if (best < 1) {
                    if (current.body.childNodes.length) {
                        current = startPage();
                        continue;
                    }
                    /* Even a single row overshoots the body budget; place it anyway to avoid looping. */
                    best = 1;
                }
                var slice = { start: rowIdx, end: rowIdx + best };
                noteSlice(b, slice.start, slice.end, rowClass, cells.length, 'tbl');
                current.body.appendChild(buildTableFlowRow(b, rowClass, slice, plan));
                rowIdx += best;
            }
            if (current) {
                current.endBlockIndex = bi;
            }
        }

        function buildFlowRow(blocksInRow, rowClass) {
            var row = document.createElement('div');
            row.className = 'tsl-row tsl-row--' + rowClass;
            blocksInRow.forEach(function (pb) {
                var col = document.createElement('div');
                col.className = 'tsl-col';
                appendBlockToColumn(col, pb);
                row.appendChild(col);
            });
            return row;
        }

        function layoutMeasureImages(container) {
            if (!container || !container.querySelectorAll) {
                return;
            }
            container.querySelectorAll('img').forEach(function (im) {
                if (im.src) {
                    void im.offsetHeight;
                }
            });
        }

        function clearImageMaxHeightPx(img) {
            if (!img) {
                return;
            }
            img.style.maxHeight = '';
            img.style.objectFit = '';
            img.removeAttribute('data-tsl-image-fit');
        }

        function applyImageMaxHeightPx(img, px) {
            if (!img || px < 1) {
                return;
            }
            img.style.maxHeight = px + 'px';
            img.style.width = 'auto';
            img.style.maxWidth = '100%';
            img.style.height = 'auto';
            img.style.objectFit = 'contain';
            img.setAttribute('data-tsl-image-fit', 'page');
        }

        function clearImageRowPageFit(row) {
            if (!row) {
                return;
            }
            row.querySelectorAll('figure.tsl-block--image img, figure.tsl-block--colophon img').forEach(clearImageMaxHeightPx);
        }

        function measureFlowStackHeight(pg, extraRow, imageMaxHeights) {
            var shell = prepareMeasureBodyStack(pg.side, pg);
            Array.prototype.forEach.call(pg.body.childNodes, function (node) {
                shell.stack.appendChild(cloneForMeasure(node));
            });
            if (extraRow) {
                var row = cloneForMeasure(extraRow);
                if (imageMaxHeights && imageMaxHeights.length) {
                    var figs = row.querySelectorAll('figure.tsl-block--image, figure.tsl-block--colophon');
                    imageMaxHeights.forEach(function (mh, i) {
                        if (!mh || mh < 1) {
                            return;
                        }
                        var img = figs[i] && figs[i].querySelector('img');
                        if (img) {
                            applyImageMaxHeightPx(img, mh);
                        }
                    });
                }
                shell.stack.appendChild(row);
            }
            layoutMeasureImages(shell.stack);
            lockColophonImageBoxes(shell.stack);
            return { height: shell.stack.scrollHeight, budget: shell.budget };
        }

        function constrainImageRowToPage(pg, row) {
            if (!pg || !row) {
                return;
            }
            var figs = row.querySelectorAll('figure.tsl-block--image, figure.tsl-block--colophon');
            if (!figs.length) {
                return;
            }
            clearImageRowPageFit(row);
            var n = figs.length;
            var limits = [];
            var fi;
            for (fi = 0; fi < n; fi += 1) {
                limits[fi] = 0;
            }
            var probe = measureFlowStackHeight(pg, row, limits);
            if (pageFlowFitsHeight(probe.height, probe.budget)) {
                return;
            }
            /* One correction from the measured overflow. The binary search below is only
               the fallback, so a large illustration is not laid out a dozen times. */
            var overflowPx = probe.height - Math.max(0, probe.budget - TSL_PAGE_FLOW_SLACK_PX);
            var measuredImgs = measureBody.querySelectorAll('figure.tsl-block--image img, figure.tsl-block--colophon img');
            var fast = limits.slice();
            var usedFast = false;
            for (fi = 0; fi < n; fi += 1) {
                var naturalH = measuredImgs[fi] ? measuredImgs[fi].offsetHeight : 0;
                if (naturalH > 32 && overflowPx > 0) {
                    fast[fi] = Math.max(32, Math.floor(naturalH - overflowPx));
                    overflowPx = 0;
                    usedFast = true;
                }
            }
            if (usedFast) {
                var fastProbe = measureFlowStackHeight(pg, row, fast);
                if (pageFlowFitsHeight(fastProbe.height, fastProbe.budget)) {
                    for (fi = 0; fi < n; fi += 1) {
                        if (fast[fi] > 0) {
                            applyImageMaxHeightPx(figs[fi].querySelector('img'), fast[fi]);
                        }
                    }
                    return;
                }
            }
            for (fi = 0; fi < n; fi += 1) {
                var lo = 32;
                var hi = 8000;
                var best = lo;
                var capTry = limits.slice();
                capTry[fi] = hi;
                var fitsLoose = measureFlowStackHeight(pg, row, capTry);
                if (pageFlowFitsHeight(fitsLoose.height, fitsLoose.budget)) {
                    limits[fi] = 0;
                    continue;
                }
                while (lo <= hi) {
                    var mid = Math.floor((lo + hi) / 2);
                    var trialCaps = limits.slice();
                    trialCaps[fi] = mid;
                    var measured = measureFlowStackHeight(pg, row, trialCaps);
                    if (pageFlowFitsHeight(measured.height, measured.budget)) {
                        best = mid;
                        lo = mid + 1;
                    } else {
                        hi = mid - 1;
                    }
                }
                limits[fi] = best;
            }
            for (fi = 0; fi < n; fi += 1) {
                if (limits[fi] > 0) {
                    applyImageMaxHeightPx(figs[fi].querySelector('img'), limits[fi]);
                }
            }
        }

        function appendFlowRow(blocksInRow, rowClass) {
            if (blocksInRow.length === 1 && blocksInRow[0].type === 'table') {
                appendPaginatedTableBlock(blocksInRow[0], rowClass);
                return;
            }
            if (blocksInRow.length === 1 && blockTypeIsSplittable(blocksInRow[0])) {
                appendSplittableTextBlock(blocksInRow[0], rowClass);
                if (current) {
                    current.endBlockIndex = bi;
                }
                return;
            }
            ensurePage();
            var row = buildFlowRow(blocksInRow, rowClass);
            var hasImage = blocksInRow.some(function (b) { return b && b.type === 'image'; });
            var hasColophon = blocksInRow.some(function (b) { return b && b.type === 'colophon'; });

            function prepareImageRowForPage() {
                if (!hasImage) {
                    return;
                }
                clearImageRowPageFit(row);
                constrainImageRowToPage(current, row);
            }

            /* A colophon keeps its own height. If that height does not fit the room left
               on this page, it moves to the next page instead of being scaled or clipped. */
            if (hasColophon && !hasImage) {
                clearImageRowPageFit(row);
                while (!fitsOnPage(current, row)) {
                    if (current.body.childNodes.length) {
                        current = startPage();
                        clearImageRowPageFit(row);
                    } else {
                        constrainImageRowToPage(current, row);
                        break;
                    }
                }
            } else {
                prepareImageRowForPage();
                while (!fitsOnPage(current, row)) {
                    if (current.body.childNodes.length) {
                        current = startPage();
                        prepareImageRowForPage();
                    } else {
                        prepareImageRowForPage();
                        break;
                    }
                }
            }
            if (current) {
                current.endBlockIndex = bi;
            }
            current.body.appendChild(row);
            noteRow(blocksInRow, rowClass);
            lockColophonImageBoxes(row);
        }

        function measureTocNavRowHeight(block, entries, pageByBlockId, side, showTitle) {
            var nav = buildTocNavElement(block, entries, pageByBlockId, showTitle);
            var row = document.createElement('div');
            row.className = 'tsl-row tsl-row--full';
            var col = document.createElement('div');
            col.className = 'tsl-col';
            col.appendChild(nav);
            row.appendChild(col);
            return measureRowHeight(row, side || (current && current.side) || 'any', current);
        }

        function appendTocNavRowToPage(block, entries, pageByBlockId, showTitle) {
            var nav = buildTocNavElement(block, entries, pageByBlockId, showTitle);
            var row = document.createElement('div');
            row.className = 'tsl-row tsl-row--full';
            var col = document.createElement('div');
            col.className = 'tsl-col';
            col.appendChild(nav);
            row.appendChild(col);
            current.body.appendChild(row);
        }

        /** Split long TOC lists across pages (matches Studio print pagination). */
        function beginFreshPageIfOccupied() {
            ensurePage();
            if (current && current.body && current.body.childNodes.length > 0) {
                current = startPage();
            }
        }

        function appendPaginatedTocBlock(b) {
            beginFreshPageIfOccupied();
            var allEntries = collectTocEntries(blocks, b);
            if (!allEntries.length) {
                ensurePage();
                current.tocSlice = { block: b, start: 0, end: 0 };
                appendTocNavRowToPage(b, [], null, true);
                return;
            }
            var dummyPageBy = {};
            allEntries.forEach(function (e) {
                dummyPageBy[e.id] = 888;
            });
            var entryIdx = 0;
            while (entryIdx < allEntries.length) {
                ensurePage();
                if (current.body.childNodes.length > 0) {
                    current = startPage();
                }
                var maxH = measureBodyBudgetPx(current.side, current);
                var remain = allEntries.length - entryIdx;
                var best = entryIdx + 1;
                var lo = 1;
                var hi = remain;
                while (lo <= hi) {
                    var n = Math.floor((lo + hi) / 2);
                    var trySlice = allEntries.slice(entryIdx, entryIdx + n);
                    var tryBy = {};
                    trySlice.forEach(function (e) {
                        tryBy[e.id] = dummyPageBy[e.id];
                    });
                    var h = measureTocNavRowHeight(b, trySlice, tryBy, current.side, entryIdx === 0 || b.repeatTitle === true);
                    if (pageFlowFitsHeight(h, maxH)) {
                        best = entryIdx + n;
                        lo = n + 1;
                    } else {
                        hi = n - 1;
                    }
                }
                var chunk = allEntries.slice(entryIdx, best);
                appendTocNavRowToPage(b, chunk, null, entryIdx === 0 || b.repeatTitle === true);
                noteNavSlice(b, 'toc', entryIdx, best, entryIdx === 0 || b.repeatTitle === true);
                current.tocSlice = { block: b, start: entryIdx, end: best };
                entryIdx = best;
            }
        }

        function measureIndexNavRowHeight(block, lines, side, showTitle) {
            var section = renderBookIndexNav(block, blocks, {}, showTitle, lines);
            var row = document.createElement('div');
            row.className = 'tsl-row tsl-row--full';
            var col = document.createElement('div');
            col.className = 'tsl-col';
            col.appendChild(section);
            row.appendChild(col);
            return measureRowHeight(row, side || (current && current.side) || 'any', current);
        }

        function appendIndexNavRowToPage(block, lines, showTitle) {
            var section = renderBookIndexNav(block, blocks, {}, showTitle, lines);
            var row = document.createElement('div');
            row.className = 'tsl-row tsl-row--full';
            var col = document.createElement('div');
            col.className = 'tsl-col';
            col.appendChild(section);
            row.appendChild(col);
            current.body.appendChild(row);
        }

        /** Split a long index across pages. Title stays on the first page unless repeatTitle is set. */
        function appendPaginatedBookIndex(b) {
            var lines = collectBookIndexLines(b, blocks, {});
            if (!lines.length) {
                return;
            }
            beginFreshPageIfOccupied();
            var entryIdx = 0;
            while (entryIdx < lines.length) {
                ensurePage();
                if (current.body.childNodes.length > 0) {
                    current = startPage();
                }
                var showTitle = entryIdx === 0 || b.repeatTitle === true;
                var maxH = measureBodyBudgetPx(current.side, current);
                var remain = lines.length - entryIdx;
                var best = entryIdx + 1;
                var lo = 1;
                var hi = remain;
                while (lo <= hi) {
                    var n = Math.floor((lo + hi) / 2);
                    var h = measureIndexNavRowHeight(b, lines.slice(entryIdx, entryIdx + n), current.side, showTitle);
                    if (pageFlowFitsHeight(h, maxH)) {
                        best = entryIdx + n;
                        lo = n + 1;
                    } else {
                        hi = n - 1;
                    }
                }
                appendIndexNavRowToPage(b, lines.slice(entryIdx, best), showTitle);
                noteNavSlice(b, 'index', entryIdx, best, showTitle);
                current.bookIndexSlice = { block: b, start: entryIdx, end: best };
                entryIdx = best;
            }
        }

        function documentIsAcademic() {
            if (!header) {
                return false;
            }
            if (header.documentMode === 'academic') {
                return true;
            }
            return !!(header.typography && header.typography.presetId === 'academic');
        }

        function readerAcademicBody(block) {
            if (!block || !block.type || breaksColRun(block)) {
                return false;
            }
            if (block.type === 'title' || /^h[1-3]$/.test(block.type)) {
                return false;
            }
            return true;
        }

        var placingReaderColumnChildren = false;
        var readerColumnBlockFlow = false;

        function readerUsesColumnFlow(block) {
            var physical = current && current.physical ? current.physical : 1;
            var academic = documentIsAcademic();
            if (placingReaderColumnChildren) {
                return true;
            }
            if (block && block.type === 'column') {
                return true;
            }
            if (academic && physical <= 1) {
                return false;
            }
            if (blockLayoutCols(block) === 1) {
                return true;
            }
            if (academic && physical >= 2 && readerAcademicBody(block) && Number(block.cols) !== 2) {
                return true;
            }
            return false;
        }

        function closeReaderColFlow() {
            if (current) {
                current.colFlow = null;
            }
            readerColumnBlockFlow = false;
        }

        function ensureReaderColFlow() {
            ensurePage();
            if (current.colFlow && current.colFlow.wrap && current.colFlow.wrap.parentNode === current.body) {
                return current.colFlow;
            }
            var wrap = document.createElement('div');
            wrap.className = 'tsl-colflow';
            var left = document.createElement('div');
            left.className = 'tsl-colflow-col';
            var right = document.createElement('div');
            right.className = 'tsl-colflow-col';
            wrap.appendChild(left);
            wrap.appendChild(right);
            current.body.appendChild(wrap);
            current.colFlow = { wrap: wrap, left: left, right: right, side: 'left' };
            return current.colFlow;
        }

        function readerColumnPageIsClean() {
            if (!current || !current.body) {
                return true;
            }
            if (readerColumnBlockFlow && current.colFlow && current.colFlow.wrap && current.colFlow.wrap.parentNode === current.body) {
                return true;
            }
            return current.body.childNodes.length === 0;
        }

        function paginateReaderChildBlock(child) {
            if (!child) {
                return;
            }
            if (readerUsesColumnFlow(child)) {
                if (blockTypeIsSplittable(child)) {
                    appendSplittableTextBlock(child, 'full');
                } else {
                    appendColumnFlowBlock(child);
                }
                return;
            }
            closeReaderColFlow();
            appendFlowRow([child], 'full');
        }

        function appendFlattenedColumnChildren(block) {
            readerColumnBlockFlow = false;
            var kids = Array.isArray(block.blocks) ? block.blocks : [];
            kids.forEach(paginateReaderChildBlock);
        }

        function appendReaderColumnBlock(block) {
            readerColumnBlockFlow = true;
            var want = block && block.side === 'right' ? 'right' : 'left';
            var guard = 0;
            ensureReaderColFlow();
            while (guard < 6 && current && current.colFlow && current.colFlow.side !== want) {
                guard += 1;
                advanceColumnFlow();
                ensureReaderColFlow();
            }
            var kids = Array.isArray(block.blocks) ? block.blocks : [];
            placingReaderColumnChildren = true;
            try {
                kids.forEach(function (child) {
                    if (!child) {
                        return;
                    }
                    if (blockTypeIsSplittable(child)) {
                        appendSplittableTextBlock(child, 'full');
                    } else {
                        appendColumnFlowBlock(child);
                    }
                });
            } finally {
                placingReaderColumnChildren = false;
            }
        }

        function appendColumnFlowBlock(block) {
            var guard = 0;
            while (guard < 8) {
                guard += 1;
                var col = columnFlowTarget();
                var hadKids = col.childNodes.length > 0;
                var row = buildFlowRow([block], 'full');
                col.appendChild(row);
                measureGen += 1;
                if (fitsOnPage(current, null) || !hadKids) {
                    noteSlice(block, 0, 0, 'full', 1, '');
                    current.endBlockIndex = bi;
                    return;
                }
                col.removeChild(row);
                measureGen += 1;
                advanceColumnFlow();
            }
            appendFlowRow([block], 'full');
        }

        /** Flow blocks onto pages; returns false when shouldYield() asks to pause (resume later). */
        function paginateBlocks(shouldYield) {
            while (bi < blocks.length) {
                if (shouldYield && shouldYield()) {
                    return false;
                }
                var b = blocks[bi];
                if (!b || !b.type) {
                    bi += 1;
                    continue;
                }
                var type = b.type;
                if (type !== 'pageheader' && type !== 'pagefooter' && !readerUsesColumnFlow(b)) {
                    closeReaderColFlow();
                }
                if (type === 'pageheader') {
                    headerState[blockChromeSide(b)] = b;
                    ensurePage();
                    current.endBlockIndex = bi;
                    refreshCurrentPageChrome();
                    applyRunningChromeFromTimeline(current);
                    bi += 1;
                    continue;
                }
                if (type === 'pagefooter') {
                    footerState[blockChromeSide(b)] = b;
                    ensurePage();
                    current.endBlockIndex = bi;
                    refreshCurrentPageChrome();
                    applyRunningChromeFromTimeline(current);
                    bi += 1;
                    continue;
                }
                if (type === 'newpage') {
                    current = startPage();
                    var breakTo = resolveBlockRules(b).props.breakTo;
                    var isRecto = function (pg) {
                        return !!(pg && pg.side === 'right');
                    };
                    var leaveBlankSheet = function () {
                        if (current) current.blank = true;
                        current = startPage();
                    };
                    if (breakTo === 'verso') {
                        if (isRecto(current)) leaveBlankSheet();
                    } else if (breakTo === 'recto') {
                        if (!isRecto(current)) leaveBlankSheet();
                    } else if (breakTo === 'spread') {
                        /* Start on the recto of the next spread. If the next page is still
                           this spread's recto, leave it blank; then leave the next verso blank. */
                        if (isRecto(current)) leaveBlankSheet();
                        if (!isRecto(current)) leaveBlankSheet();
                    }
                    bi += 1;
                    continue;
                }
                if (type === 'front-cover' || type === 'back-cover' || type === 'full-page' || type === 'comic-page') {
                    var pageOpts = {
                        fullBleed: type === 'front-cover' || type === 'back-cover' || type === 'comic-page',
                        /* A comic page is one side of the spread. Pulling it out as a solo page
                           collapses the view to 1-up until the next step. */
                        keepSpread: type === 'comic-page',
                        cover: type === 'front-cover' ? 'front' : (type === 'back-cover' ? 'back' : '')
                    };
                    /* A preceding pageheader/pagefooter opens a page with empty body. Reuse it
                       so the full-page text is not pushed onto the next sheet behind a blank. */
                    if (current && current.body && current.body.childNodes.length === 0 && !current.blank) {
                        current.fullBleed = !!pageOpts.fullBleed;
                        current.keepSpread = !!pageOpts.keepSpread;
                        current.cover = pageOpts.cover || '';
                    } else {
                        current = startPage(pageOpts);
                    }
                    var bleedRow = document.createElement('div');
                    bleedRow.className = 'tsl-row tsl-row--full';
                    var bleedCol = document.createElement('div');
                    bleedCol.className = 'tsl-col';
                    bleedCol.appendChild(renderBlock(b, blockRenderCtx));
                    bleedRow.appendChild(bleedCol);
                    current.body.appendChild(bleedRow);
                    noteSlice(b, 0, 0, 'full', 0, '');
                    current = null;
                    bi += 1;
                    continue;
                }
                if (type === 'toc') {
                    appendPaginatedTocBlock(b);
                    bi += 1;
                    continue;
                }
                if (type === 'index') {
                    appendPaginatedBookIndex(b);
                    bi += 1;
                    continue;
                }
                if (type === 'image-index') {
                    beginFreshPageIfOccupied();
                    appendFlowRow([b], 'full');
                    var imageIndexPage = pages[pages.length - 1];
                    if (imageIndexPage) {
                        imageIndexPage.imageIndexBlock = b;
                    }
                    bi += 1;
                    continue;
                }
                if (type === 'manuscript-title') {
                    appendFlowRow([b], 'full');
                    bi += 1;
                    continue;
                }
                if (type === 'paywall') {
                    appendFlowRow([b], 'full');
                    bi += 1;
                    continue;
                }
                if (type === 'document') {
                    bi += 1;
                    continue;
                }
                if (/^h[1-3]$/.test(type) || type === 'title') {
                    var ht = plainText(b.text);
                    if (ht) {
                        runningHeader = ht;
                    }
                }

                if (readerUsesColumnFlow(b)) {
                    if (type === 'column') {
                        if (documentIsAcademic() && current && current.physical <= 1 && current.body && current.body.childNodes.length) {
                            current = startPage();
                        }
                        if (!readerColumnPageIsClean()) {
                            appendFlattenedColumnChildren(b);
                        } else {
                            appendReaderColumnBlock(b);
                        }
                    } else if (blockTypeIsSplittable(b)) {
                        appendSplittableTextBlock(b, 'full');
                    } else {
                        appendColumnFlowBlock(b);
                    }
                    bi += 1;
                    continue;
                }

                closeReaderColFlow();
                appendFlowRow([b], 'full');
                bi += 1;
            }
            return true;
        }

        /** Page sections (running chrome, spreads) for laid-out pages; pageCount fills [PageCount]. */
        function appendComposedPage(pagesEl, pg, spreadEl, pageCount) {
                var section = document.createElement('section');
                section.className = 'tsl-page';
                section.setAttribute('data-tsl-side', pg.side);
                if (pg.pageNo != null) {
                    section.setAttribute('data-tsl-page-no', String(pg.pageNo));
                }
                if (pg.fullBleed) {
                    section.setAttribute('data-tsl-full-bleed', '1');
                }
                if (pg.blank) {
                    section.setAttribute('data-tsl-blank', '1');
                }
                if (pg.cover) {
                    section.setAttribute('data-tsl-cover', pg.cover);
                    section.setAttribute('data-tsl-spine-text', coverSpineText(values));
                }
                var ctx = {
                    pageNo: pg.pageNo,
                    pageCount: pageCount,
                    side: pg.side,
                    values: values,
                    runningHeader: pageFieldRunningHeader(pg),
                    version: mount && mount._tslViewVersion ? mount._tslViewVersion : tslPublishedVersionLabel(header),
                    keepVersionToken: versioned && tslDocumentVersionState(header).labels.length > 1
                };
                if (pg.header && !pg.fullBleed) {
                    section.appendChild(renderRegion(pg.header, 'header', page.headerRule, ctx, readMode));
                }
                section.appendChild(pg.body);
                if (readMode) {
                    resolveFieldsIn(pg.body, ctx);
                }
                if (pg.footer && !pg.fullBleed) {
                    section.appendChild(renderRegion(pg.footer, 'footer', page.footerRule, ctx, readMode));
                }
                if (pg.cover) {
                    var coverStack = document.createElement('span');
                    coverStack.setAttribute('data-tsl-cover-stack', pg.cover);
                    coverStack.setAttribute('aria-hidden', 'true');
                    section.appendChild(coverStack);
                }
                if (pg.fullBleed && !pg.keepSpread) {
                    spreadEl = null;
                    section.classList.add('tsl-page-solo');
                    pagesEl.appendChild(section);
                } else if (layoutMode === 'pages' && (pg.side === 'left' || pg.side === 'right')) {
                    if (pg.side === 'left' || !spreadEl) {
                        spreadEl = document.createElement('div');
                        spreadEl.className = 'tsl-spread';
                        pagesEl.appendChild(spreadEl);
                    }
                    if (pg.side === 'right' && spreadEl.childElementCount === 0) {
                        var pad = document.createElement('div');
                        pad.className = 'tsl-page tsl-page-blank';
                        pad.setAttribute('data-tsl-side', 'left');
                        pad.setAttribute('data-tsl-blank', '1');
                        pad.setAttribute('aria-hidden', 'true');
                        spreadEl.appendChild(pad);
                    }
                    spreadEl.appendChild(section);
                    if (pg.side === 'right') {
                        spreadEl = null;
                    }
                } else {
                    spreadEl = null;
                    pagesEl.appendChild(section);
                }
                return spreadEl;
        }

        function composePagesEl(pageList, pageCount) {
            var pagesEl = document.createElement('div');
            pagesEl.className = 'tsl-pages';
            var spreadEl = null;
            pageList.forEach(function (pg) {
                spreadEl = appendComposedPage(pagesEl, pg, spreadEl, pageCount);
            });
            return pagesEl;
        }

        function bindPagedRoot(targetRoot, pagesEl) {
            targetRoot.appendChild(pagesEl);
            applyReadingPrefs(targetRoot);
            if (layoutMode === 'pages') {
                attachPagePager(targetRoot, pagesEl);
                if (tslCompactPagerHost()) {
                    attachCompactRepaginateHook(mount, targetRoot);
                }
            }
            bindInDocumentAnchorClicks(targetRoot);
            bindFootnoteClicks(targetRoot);
            bindTslExpandOverlays(targetRoot);
            updateTslPrintPageRule(targetRoot);
            bindTslPrintLifecycle();
            syncMountHostLayout(mount);
        }

        function finishPagination(targetRoot, stepIndex) {
            if (pages.length) {
                snapshotPageHint(pages[pages.length - 1]);
            }
            pages = pages.filter(function (p) { return p.blank || p.body.childNodes.length > 0; });
            pageHints = pageHints.filter(function (h) {
                return h && (h.blank || (h.pieces && h.pieces.length));
            });
            writePageHintRecord(true);
            if (mount) {
                mount._tslLayoutHints = pageHintRecordPayload(true);
            }
            pages.forEach(function (pg) {
                applyRunningChromeFromTimeline(pg);
            });
            resolveRunningHeadersOnPages(pages);
            refreshIndexBlocksInPages(pages, blocks);
            targetRoot.removeAttribute('data-tsl-paginating');
            bindPagedRoot(targetRoot, composePagesEl(pages, pages.length));
            if (stepIndex > 0 && typeof targetRoot._tslPagerGoToIndex === 'function') {
                targetRoot._tslPagerGoToIndex(stepIndex, { animate: false });
            }
            notifyTslRender(mount, 'complete', targetRoot);
            if (window.location.hash) {
                navigateTslDocumentHash(window.location.hash, targetRoot);
            }
            if (mount._tslCompactRepaginatePending && typeof mount._tslCompactRepaginate === 'function') {
                mount._tslCompactRepaginatePending = false;
                mount._tslCompactRepaginate();
            }
            return targetRoot;
        }

        var flowJob = {};
        mount._tslFlowImagesJob = flowJob;
        preloadTslFlowImages(blocks, function () {
            if (mount._tslFlowImagesJob !== flowJob || !root.isConnected) {
                return;
            }
            beginPagedLayout();
        });
        return root;

        function pageHintLayoutSignature() {
            var prefs = getReadingPrefs();
            var trim = page.trimMM || {};
            var margins = page.marginsMM || {};
            return [
                layoutMode,
                prefs.size,
                prefs.font,
                prefs.dyslexiaFont ? 1 : 0,
                prefs.highContrast ? 1 : 0,
                prefs.theme || 'light',
                trim.width,
                trim.height,
                margins.top,
                margins.bottom,
                margins.outside,
                margins.gutter,
                ty.lineHeight,
                ty.sizePt,
                ty.paragraphAlign,
                ty.paragraphIndentIn,
                ty.paragraphSpacingPt,
                ty.hyphenation ? 1 : 0,
                page.usePrintGutters ? 1 : 0,
                getPageFit(),
                prefs.pageTurn || 'off',
                root.getAttribute('data-tsl-page-view') || 'single',
                layoutHintDefaults ? 0 : (tslCompactPagerHost() ? 1 : 0),
                mount && mount._tslViewVersion ? mount._tslViewVersion : '',
                newpageBreakSignature(blocks)
            ].join('|');
        }

        function newpageBreakSignature(list) {
            return (list || []).map(function (blk) {
                if (!blk || blk.type !== 'newpage') {
                    return '';
                }
                var v = blk.breakTo;
                return v === 'verso' || v === 'recto' || v === 'spread' ? v : 'page';
            }).join(',');
        }

        function pageHintStorageKey() {
            var first = blocks[0] && blocks[0].id ? blocks[0].id : '';
            var last = blocks.length ? blocks[blocks.length - 1] : null;
            var lastId = last && last.id ? last.id : '';
            return 'tsl:page-hints:v' + TSL_PAGE_HINTS_RECORD_VERSION + ':' + [
                blocks.length,
                first,
                lastId,
                blockHintSignature(blocks),
                pageHintLayoutSignature()
            ].join('|');
        }

        function pageHintRecordPayload(done) {
            return {
                v: TSL_PAGE_HINTS_RECORD_VERSION,
                done: !!done,
                fingerprint: layoutFingerprint(header, blocks.length),
                layoutSig: pageHintLayoutSignature(),
                blockSig: blockHintSignature(blocks),
                pages: pageHints
            };
        }

        function storedPageHintsUsable(stored) {
            if (!stored || !stored.pages || !stored.pages.length) {
                return false;
            }
            if (stored.v !== TSL_PAGE_HINTS_RECORD_VERSION) {
                return false;
            }
            if (stored.fingerprint !== layoutFingerprint(header, blocks.length)) {
                return false;
            }
            if (stored.blockSig !== blockHintSignature(blocks)) {
                return false;
            }
            if (stored.layoutSig && stored.layoutSig !== pageHintLayoutSignature()) {
                return false;
            }
            return true;
        }

        function noteSlice(block, a, bEnd, rowClass, wordCount, kind) {
            if (!current || !blockPi) {
                return;
            }
            var loc = hintPieceIndex(block);
            if (!loc) {
                return;
            }
            current.pieces = current.pieces || [];
            var full = a === 0 && bEnd >= wordCount;
            var piece = {
                i: loc.i,
                f: full ? 1 : 0,
                a: full ? 0 : a,
                b: full ? 0 : bEnd,
                r: rowClass || 'full',
                g: pieceGroup++,
                k: kind || ''
            };
            if (loc.n != null) {
                piece.n = loc.n;
            }
            if (current.colFlow && current.colFlow.wrap && current.colFlow.wrap.parentNode === current.body) {
                piece.c = current.colFlow.side === 'right' ? 'r' : 'l';
            }
            current.pieces.push(piece);
        }

        function noteRow(blocksInRow, rowClass) {
            if (!current) {
                return;
            }
            var g = pieceGroup++;
            current.pieces = current.pieces || [];
            blocksInRow.forEach(function (pb) {
                var loc = hintPieceIndex(pb);
                if (!loc) {
                    return;
                }
                var rowPiece = { i: loc.i, f: 1, a: 0, b: 0, r: rowClass || 'full', g: g, k: '' };
                if (loc.n != null) {
                    rowPiece.n = loc.n;
                }
                if (current.colFlow && current.colFlow.wrap && current.colFlow.wrap.parentNode === current.body) {
                    rowPiece.c = current.colFlow.side === 'right' ? 'r' : 'l';
                }
                current.pieces.push(rowPiece);
            });
        }

        function noteNavSlice(block, kind, a, bEnd, showTitle) {
            if (!current || !blockPi) {
                return;
            }
            var loc = hintPieceIndex(block);
            if (!loc) {
                return;
            }
            current.pieces = current.pieces || [];
            var navPiece = {
                i: loc.i,
                f: 0,
                a: a,
                b: bEnd,
                r: 'full',
                g: pieceGroup++,
                k: kind,
                t: showTitle ? 1 : 0
            };
            if (loc.n != null) {
                navPiece.n = loc.n;
            }
            current.pieces.push(navPiece);
        }

        function snapshotPageHint(pg) {
            if (!pg || pg._hinted || pageHintsFromCache) {
                return;
            }
            pg._hinted = true;
            var pieces = pg.pieces || [];
            var startRef = '';
            var endRef = '';
            if (pieces.length) {
                var firstBlock = hintPieceBlock(pieces[0]);
                var lastBlock = hintPieceBlock(pieces[pieces.length - 1]);
                startRef = firstBlock && firstBlock.id ? String(firstBlock.id) : '';
                endRef = lastBlock && lastBlock.id ? String(lastBlock.id) : '';
            }
            pageHints.push({
                n: pg.pageNo,
                side: pg.side,
                ph: pg.physical,
                blank: pg.blank ? 1 : 0,
                bleed: pg.fullBleed ? 1 : 0,
                keep: pg.keepSpread ? 1 : 0,
                cover: pg.cover || '',
                startRef: startRef,
                endRef: endRef,
                e: typeof pg.endBlockIndex === 'number' ? pg.endBlockIndex : 0,
                pieces: pieces
            });
            if (pageHints.length % 25 === 0) {
                writePageHintRecord(false);
            }
        }

        function writePageHintRecord(done) {
            if (!pageHintKey || pageHintsFromCache) {
                return;
            }
            saveStored(pageHintKey, pageHintRecordPayload(done));
        }

        function hintsCoverBook(hintPages) {
            var last = -1;
            var clean = true;
            hintPages.forEach(function (h) {
                (h.pieces || []).forEach(function (p) {
                    if (p.i > last) {
                        last = p.i;
                        clean = !!p.f || p.k === 'toc' || p.k === 'index';
                    } else if (p.i === last && !p.f && p.k !== 'toc' && p.k !== 'index') {
                        clean = false;
                    }
                });
            });
            var end = blocks.length - 1;
            while (end >= 0 && blocks[end] && (blocks[end].type === 'pageheader' || blocks[end].type === 'pagefooter' || blocks[end].type === 'newpage')) {
                end -= 1;
            }
            if (clean && last >= 0 && blocks[last] && blocks[last].type === 'column') {
                var lastKids = Array.isArray(blocks[last].blocks) ? blocks[last].blocks : [];
                var lastNest = -1;
                hintPages.forEach(function (h) {
                    (h.pieces || []).forEach(function (p) {
                        if (p.i === last && p.n != null && p.n > lastNest) {
                            lastNest = p.n;
                        }
                    });
                });
                if (lastKids.length && lastNest < lastKids.length - 1) {
                    return false;
                }
            }
            return clean && last >= end;
        }

        function resumeBlockIndex(hintPages) {
            var last = -1;
            var clean = true;
            hintPages.forEach(function (h) {
                (h.pieces || []).forEach(function (p) {
                    if (p.i > last) {
                        last = p.i;
                        clean = !!p.f;
                    } else if (p.i === last && !p.f) {
                        clean = false;
                    }
                });
            });
            if (!clean || last < 0) {
                return -1;
            }
            if (blocks[last] && blocks[last].type === 'column') {
                var lastKids = Array.isArray(blocks[last].blocks) ? blocks[last].blocks : [];
                var lastNest = -1;
                hintPages.forEach(function (h) {
                    (h.pieces || []).forEach(function (p) {
                        if (p.i === last && p.n != null && p.n > lastNest) {
                            lastNest = p.n;
                        }
                    });
                });
                if (lastKids.length && lastNest < lastKids.length - 1) {
                    return -1;
                }
            }
            return last + 1;
        }

        function appendReplayPiece(pg, piece) {
            var b = hintPieceBlock(piece);
            if (!b) {
                return;
            }
            if (piece.k === 'toc') {
                var entries = collectTocEntries(blocks, b).slice(piece.a, piece.b);
                appendTocNavRowToPage(b, entries, null, !!piece.t);
                return;
            }
            if (piece.k === 'index') {
                var lines = collectBookIndexLines(b, blocks, {}).slice(piece.a, piece.b);
                appendIndexNavRowToPage(b, lines, !!piece.t);
                return;
            }
            if (piece.k === 'tbl') {
                pg.body.appendChild(buildTableFlowRow(b, piece.r || 'full', { start: piece.a, end: piece.b }, null));
                return;
            }
            if (!piece.f) {
                var frag = fragmentBlock(b, piece.a, piece.k !== 'l');
                if (piece.k === 'l') {
                    frag.text = String(b.text || '').split('\n').slice(piece.a, piece.b).join('\n');
                } else {
                    var src = inlineWordRanges(blockInlineHtml(b));
                    var w0 = src.words[piece.a];
                    var w1 = src.words[piece.b - 1];
                    if (!w0 || !w1) {
                        return;
                    }
                    frag.text = sliceInlineWords(src.root, w0, w1);
                }
                replayAppendRow(pg, buildFlowRow([frag], piece.r || 'full'), piece.c);
                return;
            }
            var rowBlocks = [b];
            pg._replayGroup = piece.g;
            pg._replayRow = rowBlocks;
            pg._replayClass = piece.r || 'full';
        }

        function replayColHost(pg, side) {
            if (side !== 'l' && side !== 'r') {
                return pg.body;
            }
            if (!pg._replayFlow) {
                var wrap = document.createElement('div');
                wrap.className = 'tsl-colflow';
                var left = document.createElement('div');
                left.className = 'tsl-colflow-col';
                var right = document.createElement('div');
                right.className = 'tsl-colflow-col';
                wrap.appendChild(left);
                wrap.appendChild(right);
                pg.body.appendChild(wrap);
                pg._replayFlow = { left: left, right: right };
            }
            return side === 'r' ? pg._replayFlow.right : pg._replayFlow.left;
        }

        function replayAppendRow(pg, row, side) {
            replayColHost(pg, side).appendChild(row);
        }

        function flushReplayGroup(pg) {
            if (pg._replayRow && pg._replayRow.length) {
                replayAppendRow(pg, buildFlowRow(pg._replayRow, pg._replayClass || 'full'), pg._replayCol);
            }
            pg._replayRow = null;
            pg._replayCol = '';
        }

        function pageFromHint(h) {
            var pg = {
                side: h.side,
                physical: h.ph,
                pageNo: h.n,
                fullBleed: !!h.bleed,
                keepSpread: !!h.keep,
                cover: h.cover || '',
                blank: !!h.blank,
                endBlockIndex: typeof h.e === 'number' ? h.e : 0,
                body: document.createElement('div'),
                _hinted: true
            };
            pg.body.className = 'tsl-body';
            var pieces = h.pieces || [];
            if (typeof h.e !== 'number' && pieces.length) {
                pg.endBlockIndex = pieces[pieces.length - 1].i;
            }
            var gi;
            for (gi = 0; gi < pieces.length; gi += 1) {
                var piece = pieces[gi];
                if (piece.f && piece.k !== 'toc' && piece.k !== 'index' && piece.k !== 'tbl') {
                    if (!pg._replayRow || pg._replayGroup !== piece.g) {
                        flushReplayGroup(pg);
                        pg._replayGroup = piece.g;
                        pg._replayClass = piece.r || 'full';
                        pg._replayCol = piece.c || '';
                        pg._replayRow = [];
                    }
                    var block = hintPieceBlock(piece);
                    if (block) {
                        pg._replayRow.push(block);
                    }
                } else {
                    flushReplayGroup(pg);
                    var saved = current;
                    current = pg;
                    appendReplayPiece(pg, piece);
                    current = saved;
                }
            }
            flushReplayGroup(pg);
            applyRunningChromeFromTimeline(pg);
            return pg;
        }

        function blockIndexFromHash(hash) {
            var id = String(hash || '').replace(/^#/, '');
            var m = id.match(/^(?:tsl-)?h-(.+)$/);
            if (m) {
                id = m[1];
            }
            var i;
            for (i = 0; i < blocks.length; i += 1) {
                if (blocks[i] && String(blocks[i].id || '') === id) {
                    return i;
                }
                if (blocks[i] && blocks[i].type === 'column' && Array.isArray(blocks[i].blocks)) {
                    var ci;
                    for (ci = 0; ci < blocks[i].blocks.length; ci += 1) {
                        if (blocks[i].blocks[ci] && String(blocks[i].blocks[ci].id || '') === id) {
                            return i;
                        }
                    }
                }
            }
            return -1;
        }

        function hintIndexForBlock(hintPages, blockIndex) {
            var i;
            var p;
            for (i = 0; i < hintPages.length; i += 1) {
                var pieces = hintPages[i].pieces || [];
                for (p = 0; p < pieces.length; p += 1) {
                    if (pieces[p].i === blockIndex) {
                        return i;
                    }
                }
                if (hintPages[i].startRef && blocks[blockIndex] && String(blocks[blockIndex].id || '') === hintPages[i].startRef) {
                    return i;
                }
            }
            return -1;
        }

        function hintIndexForPageNo(hintPages, pageNo) {
            var i;
            for (i = 0; i < hintPages.length; i += 1) {
                if (hintPages[i].n === pageNo) {
                    return i;
                }
            }
            return -1;
        }

        function filterEmptyHintPages(hintPages) {
            return (hintPages || []).filter(function (h) {
                return h && (h.blank || (h.pieces && h.pieces.length));
            });
        }

        function installCachedPager(hintPages, pagesEl) {
            var logical = 0;
            function stepSize() {
                return (root.getAttribute('data-tsl-page-view') || 'single') === 'spread' ? 2 : 1;
            }
            function hintIsSolo(h) {
                return !!(h && h.cover) || !!(h && h.bleed && !h.keep);
            }
            function showAt(pageIndex, opts) {
                opts = opts || {};
                var prevLogical = logical;
                logical = Math.max(0, Math.min(hintPages.length - 1, pageIndex));
                var dir = logical > prevLogical ? 1 : (logical < prevLogical ? -1 : 0);
                var animate = !!opts.animate && dir !== 0 && pagerPageTurnAnimEnabled(root);
                var playFx = null;
                if (animate && typeof root._tslPagerBookFxPrepare === 'function') {
                    var oldStep = pagerTurnStepFromPagesEl(pagesEl);
                    if (oldStep) {
                        playFx = root._tslPagerBookFxPrepare(oldStep, dir);
                    }
                } else if (typeof root._tslPagerBookFxFinish === 'function') {
                    root._tslPagerBookFxFinish();
                }
                var size = stepSize();
                var start = logical;
                var end = logical + 1;
                if (size === 2) {
                    /* Keep the facing page. A window that stops on a left page
                       leaves that spread with one page, which reads as 1-up. */
                    if (hintPages[logical].side === 'right' && start > 0
                        && hintPages[start - 1].side === 'left'
                        && !hintIsSolo(hintPages[logical])
                        && !hintIsSolo(hintPages[start - 1])) {
                        start -= 1;
                    }
                    if (hintPages[logical].side === 'left' && end < hintPages.length
                        && hintPages[end].side === 'right'
                        && !hintIsSolo(hintPages[logical])
                        && !hintIsSolo(hintPages[end])) {
                        end += 1;
                    }
                    start = Math.max(0, start - size);
                    end = Math.min(hintPages.length, end + size);
                    if (start > 0 && hintPages[start].side === 'right' && !hintIsSolo(hintPages[start])) {
                        start -= 1;
                    }
                    if (end < hintPages.length && hintPages[end - 1].side === 'left' && !hintIsSolo(hintPages[end - 1])) {
                        end += 1;
                    }
                } else {
                    start = Math.max(0, logical - 1);
                    end = Math.min(hintPages.length, logical + 2);
                }
                var list = [];
                var i;
                for (i = start; i < end; i += 1) {
                    list.push(pageFromHint(hintPages[i]));
                }
                pagesEl.textContent = '';
                var spreadEl = null;
                list.forEach(function (pg) {
                    spreadEl = appendComposedPage(pagesEl, pg, spreadEl, hintPages.length);
                });
                if (typeof root._tslExpandRestamp === 'function') {
                    root._tslExpandRestamp();
                } else {
                    tslExpandRestampForHost(root);
                }
                var pageNo = hintPages[logical].n;
                var el = pagesEl.querySelector('[data-tsl-page-no="' + pageNo + '"]');
                var step = typeof root._tslPagerStepForElement === 'function'
                    ? root._tslPagerStepForElement(el)
                    : 0;
                if (typeof root._tslPagerGoToIndex === 'function') {
                    root._tslPagerGoToIndex(step < 0 ? 0 : step, { animate: false });
                }
                if (playFx) {
                    var newStep = pagerTurnStepFromPagesEl(pagesEl);
                    if (newStep) {
                        playFx(newStep);
                    } else if (typeof root._tslPagerBookFxFinish === 'function') {
                        root._tslPagerBookFxFinish();
                    }
                }
                saveStored(pageHintKey + ':at', pageNo);
            }
            root._tslHintGo = function (delta) {
                var next = logical + (delta * stepSize());
                if (next < 0) {
                    if (logical <= 0) {
                        return true;
                    }
                    next = 0;
                } else if (next >= hintPages.length) {
                    if (logical >= hintPages.length - 1) {
                        return true;
                    }
                    next = hintPages.length - 1;
                }
                showAt(next, { animate: true });
                return true;
            };
            root._tslHintChrome = function (status, prevBtn, nextBtn, setArrowAtEnd) {
                var pageNo = hintPages[logical] ? hintPages[logical].n : logical + 1;
                status.textContent = 'Page ' + pageNo + ' of ' + hintPages[hintPages.length - 1].n;
                setArrowAtEnd(prevBtn, logical <= 0);
                setArrowAtEnd(nextBtn, logical >= hintPages.length - 1);
            };
            root._tslHintChapter = function (action) {
                var headings = [];
                hintPages.forEach(function (h, index) {
                    (h.pieces || []).forEach(function (p) {
                        var b = blocks[p.i];
                        if (!b || !/^h[12]$/.test(b.type || '')) {
                            return;
                        }
                        if (!headings.length || headings[headings.length - 1].i !== index) {
                            headings.push({ i: index });
                        }
                    });
                });
                if (!headings.length) {
                    return false;
                }
                var current = 0;
                var c;
                for (c = 0; c < headings.length; c += 1) {
                    if (headings[c].i <= logical) {
                        current = c;
                    }
                }
                if (action === 'chapter-prev' && current > 0) {
                    showAt(headings[current - 1].i, { animate: true });
                    return true;
                }
                if (action === 'chapter-next' && current < headings.length - 1) {
                    showAt(headings[current + 1].i, { animate: true });
                    return true;
                }
                if (action === 'chapter-start') {
                    showAt(headings[current].i, { animate: true });
                    return true;
                }
                return false;
            };
            root._tslShowHash = function (hash) {
                var idx = blockIndexFromHash(hash);
                if (idx < 0) {
                    return false;
                }
                var at = hintIndexForBlock(hintPages, idx);
                if (at < 0) {
                    return false;
                }
                showAt(at, { animate: true });
                return true;
            };
            root._tslMaterializeAllHints = function () {
                root._tslHintGo = null;
                root._tslHintChrome = null;
                pagesEl.textContent = '';
                var spreadEl = null;
                hintPages.forEach(function (h) {
                    spreadEl = appendComposedPage(pagesEl, pageFromHint(h), spreadEl, hintPages.length);
                });
                if (typeof root._tslExpandRestamp === 'function') {
                    root._tslExpandRestamp();
                } else {
                    tslExpandRestampForHost(root);
                }
                if (typeof root._tslPagerRefresh === 'function') {
                    root._tslPagerRefresh();
                }
            };
            var target = 0;
            if (window.location.hash) {
                var hashed = hintIndexForBlock(hintPages, blockIndexFromHash(window.location.hash));
                if (hashed >= 0) {
                    target = hashed;
                }
            }
            if (!target) {
                var savedNo = loadStored(pageHintKey + ':at', null);
                var savedAt = hintIndexForPageNo(hintPages, savedNo);
                if (savedAt >= 0) {
                    target = savedAt;
                }
            }
            showAt(target);
        }

        function beginPagedLayout() {
        dropObsoletePageHintRecords();
        pageHintKey = layoutMode === 'pages' ? pageHintStorageKey() : '';
        root._tslRememberPage = function (pageNo) {
            if (pageHintKey && pageNo != null) {
                saveStored(pageHintKey + ':at', pageNo);
            }
        };
        var optimisePass = mount.getAttribute('data-tsl-optimise') === '1';
        if (pageHintKey && !tslAuthorPrintLayout() && !optimisePass) {
            var fileHints = tslDocumentIsVersioned(header, parsed.blocks)
                ? null
                : layoutHintsFromHeader(header, blocks.length, blocks);
            if (fileHints) {
                var cachedPagesEl = document.createElement('div');
                cachedPagesEl.className = 'tsl-pages';
                root.removeAttribute('data-tsl-paginating');
                bindPagedRoot(root, cachedPagesEl);
                installCachedPager(filterEmptyHintPages(fileHints.pages), cachedPagesEl);
                notifyTslRender(mount, 'complete', root);
                return root;
            }
        }
        if (pageHintKey && !tslAuthorPrintLayout() && !optimisePass) {
            var storedHints = loadStored(pageHintKey, null);
            if (storedHints && storedHints.done && storedPageHintsUsable(storedHints)) {
                var cachedPagesEl = document.createElement('div');
                cachedPagesEl.className = 'tsl-pages';
                root.removeAttribute('data-tsl-paginating');
                bindPagedRoot(root, cachedPagesEl);
                installCachedPager(filterEmptyHintPages(storedHints.pages), cachedPagesEl);
                notifyTslRender(mount, 'complete', root);
                return root;
            }
            if (storedHints && !storedPageHintsUsable(storedHints) && pageHintKey) {
                saveStored(pageHintKey, null);
                saveStored(pageHintKey + ':at', null);
            }
            if (storedHints && storedHints.pages) {
                storedHints.pages = filterEmptyHintPages(storedHints.pages);
            }
            var resumeAt = storedHints && storedPageHintsUsable(storedHints) && storedHints.pages
                ? resumeBlockIndex(storedHints.pages) : -1;
            if (resumeAt > 0) {
                pageHintsFromCache = true;
                storedHints.pages.forEach(function (h) {
                    var seeded = pageFromHint(h);
                    pages.push(seeded);
                    if (seeded.physical > physical) {
                        physical = seeded.physical;
                    }
                });
                pageHintsFromCache = false;
                pageHints = storedHints.pages.slice();
                bi = resumeAt;
                var hi;
                runningHeader = '';
                for (hi = 0; hi < bi && hi < blocks.length; hi += 1) {
                    var hb = blocks[hi];
                    if (hb && hb.type === 'pageheader') {
                        headerState[blockChromeSide(hb)] = hb;
                    }
                    if (hb && hb.type === 'pagefooter') {
                        footerState[blockChromeSide(hb)] = hb;
                    }
                    if (hb && (/^h[1-3]$/.test(hb.type) || hb.type === 'title')) {
                        var ht = plainText(hb.text);
                        if (ht) {
                            runningHeader = ht;
                        }
                    }
                }
            }
        }
        if (!tslMountProgressive(mount)) {
            paginateBlocks(null);
            return finishPagination(root, 0);
        }

        /* Progressive: show the first pages as soon as they are laid out, paginate the
           rest in time slices, then swap in a root with the complete pager. */
        var job = {};
        mount._tslRenderJob = job;
        if (mount.getAttribute('aria-busy') !== 'true') {
            notifyTslRender(mount, 'start', root);
        }
        var fnState = snapshotFootnoteRender();

        function closedPages() {
            return pages.filter(function (p) { return p !== current && p.body.childNodes.length > 0; });
        }

        function clonePageForPublish(pg) {
            return {
                side: pg.side,
                physical: pg.physical,
                pageNo: pg.pageNo,
                fullBleed: pg.fullBleed,
                keepSpread: pg.keepSpread,
                cover: pg.cover,
                blank: pg.blank,
                resolvedRunningHeader: pg.resolvedRunningHeader,
                header: pg.header,
                footer: pg.footer,
                body: pg.body.cloneNode(true)
            };
        }

        /* Cover plus the facing pages, including the next illustrations.
           Stop only once the last real page is not a left page waiting for its partner. */
        function previewReady() {
            var closed = closedPages();
            if (closed.length < 4) {
                return false;
            }
            var i = closed.length - 1;
            while (i >= 0 && closed[i].fullBleed && !closed[i].keepSpread) {
                i -= 1;
            }
            if (i >= 0 && closed[i].side === 'left') {
                return false;
            }
            return true;
        }

        if (paginateBlocks(previewReady)) {
            return finishPagination(root, 0);
        }

        var previewSource = closedPages();
        resolveRunningHeadersOnPages(previewSource);
        var previewPages = previewSource.map(clonePageForPublish);
        refreshIndexBlocksInPages(previewPages, blocks);
        root.setAttribute('data-tsl-paginating', '1');
        var previewEl = composePagesEl(previewPages, '\u2026');
        bindPagedRoot(root, previewEl);
        notifyTslRender(mount, 'preview', root);
        var publishedCount = previewPages.length;
        var publishSpread = null;
        var lastSpread = previewEl.lastElementChild;
        if (lastSpread && lastSpread.classList.contains('tsl-spread')
            && !lastSpread.querySelector('.tsl-page[data-tsl-side="right"]')) {
            publishSpread = lastSpread;
        }

        function publishClosedPages() {
            var pagesEl = root.querySelector('.tsl-pages');
            if (!pagesEl || !root.isConnected) {
                return;
            }
            var closed = closedPages();
            if (closed.length <= publishedCount) {
                return;
            }
            resolveRunningHeadersOnPages(closed);
            var i;
            for (i = publishedCount; i < closed.length; i += 1) {
                publishSpread = appendComposedPage(pagesEl, clonePageForPublish(closed[i]), publishSpread, '\u2026');
            }
            publishedCount = closed.length;
            if (typeof root._tslPagerRefresh === 'function') {
                root._tslPagerRefresh();
            }
        }

        function continuePagination() {
            if (mount._tslRenderJob !== job || !root.isConnected) {
                return;
            }
            restoreFootnoteRender(fnState);
            var deadline = tslNow() + TSL_PAGINATE_SLICE_MS;
            var finished;
            try {
                finished = paginateBlocks(function () { return tslNow() >= deadline; });
            } catch (err) {
                root.removeAttribute('data-tsl-paginating');
                notifyTslRender(mount, 'complete', root);
                throw err;
            }
            publishClosedPages();
            if (!finished) {
                setTimeout(continuePagination, 0);
                return;
            }
            var stepIndex = typeof root._tslPagerInfo === 'function' ? root._tslPagerInfo().index : 0;
            if (root._tslPagerResizeObs) {
                root._tslPagerResizeObs.disconnect();
            }
            if (root._tslRulerCleanup) {
                root._tslRulerCleanup();
            }
            var finalRoot = root.cloneNode(false);
            mount.replaceChild(finalRoot, root);
            finishPagination(finalRoot, stepIndex);
            var article = mount.closest && mount.closest('[data-reader-article]');
            if (article && article._tslPlayer && article._tslPlayer.root === root) {
                article._tslPlayer.root = finalRoot;
            }
            if (mount.dispatchEvent) {
                mount.dispatchEvent(new CustomEvent('tsl:pager-replaced', { bubbles: true }));
            }
        }
        setTimeout(continuePagination, 0);
        return root;
        }
    }

    var READER_PREFS_KEY = 'reader:prefs';
    var TSL_LAYOUT_KEY = 'tsl:layout';
    var READER_SIZES = [14, 16, 18, 20, 24];
    var READER_DEFAULT_PREFS = {
        font: 'serif',
        size: 18,
        theme: 'light',
        width: 'medium',
        pageFit: 'scale',
        dyslexiaFont: false,
        highContrast: false,
        readingRuler: false,
        bookStyle: false,
        pageTurn: 'off',
        paper: 'off'
    };

    var READER_PAGE_TURNS = ['off', 'turn', 'slide', 'fade'];
    var READER_PAPERS = ['off', 'cotton', 'fine', 'laid'];
    /** Tile width in mm so each sheet's grain stays life-size on any trim. */
    var READER_PAPER_TILE_MM = {
        cotton: 112,
        fine: 88,
        laid: 96
    };

    function readerDefaultLayout() {
        return tslCompactPagerHost() ? 'scroll' : 'pages';
    }

    function readerDefaultPrefs() {
        var prefs = Object.assign({}, READER_DEFAULT_PREFS);
        delete prefs.pageFit;
        return prefs;
    }

    function saveReadingPrefsToStorage(p) {
        var out = Object.assign({}, p);
        if (!readingPrefsStoredPageFitChosen()) {
            delete out.pageFit;
        }
        saveStored(READER_PREFS_KEY, out);
    }

    function loadStoredReadingPrefsObject() {
        var o = loadStored(READER_PREFS_KEY, null);
        return o && typeof o === 'object' ? o : null;
    }

    /** True when the reader has saved an explicit page-size choice (Fit width / Fit screen / Actual). */
    function readingPrefsStoredPageFitChosen() {
        var o = loadStoredReadingPrefsObject();
        return !!(o && Object.prototype.hasOwnProperty.call(o, 'pageFit'));
    }
    var READER_FONT_STACK = {
        serif: 'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, "Times New Roman", serif',
        sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    };
    var tslPrintPageStyleEl = null;
    var tslPrintBound = false;

    function tslPrefsStorage() {
        var api = global.__TalesmithTslStorage;
        if (api && typeof api.getItem === 'function' && typeof api.setItem === 'function') {
            return api;
        }
        return null;
    }

    function loadStored(key, fallback) {
        var store = tslPrefsStorage();
        if (!store) {
            return fallback;
        }
        try {
            var raw = store.getItem(key);
            if (raw === null || raw === undefined) {
                return fallback;
            }
            var v = JSON.parse(raw);
            return v === null || v === undefined ? fallback : v;
        } catch (e) {
            return fallback;
        }
    }

    function saveStored(key, value) {
        var store = tslPrefsStorage();
        if (!store) {
            return;
        }
        try {
            store.setItem(key, JSON.stringify(value));
        } catch (e) { /* private mode */ }
    }

    function dropObsoletePageHintRecords() {
        var store = tslPrefsStorage();
        if (!store || typeof store.keys !== 'function' || typeof store.removeItem !== 'function') {
            return;
        }
        try {
            store.keys().forEach(function (k) {
                var m = k && /^tsl:page-hints:v(\d+):/.exec(k);
                if (m && Number(m[1]) !== TSL_PAGE_HINTS_RECORD_VERSION) {
                    store.removeItem(k);
                }
            });
        } catch (e) { /* private mode */ }
    }

    /**
     * Query params override the .tsl file and saved reader prefs for this visit,
     * and the lab T menu reads the same values. layout=pages|paged|scroll is the
     * layout switch; font, size, theme, width, pageFit, dyslexia, contrast, ruler
     * match the menu. A layout param also overrides header.allowScrollMode.
     */
    var urlRenderState = null;

    function urlFlag(value) {
        if (value === '1' || value === 'true' || value === 'on' || value === 'yes') {
            return true;
        }
        if (value === '0' || value === 'false' || value === 'off' || value === 'no') {
            return false;
        }
        return null;
    }

    function parseUrlRenderOverrides() {
        var empty = { values: {}, keys: {} };
        if (typeof window === 'undefined' || !window.location || typeof URLSearchParams !== 'function') {
            return empty;
        }
        var params;
        try {
            params = new URLSearchParams(window.location.search);
        } catch (e) {
            return empty;
        }
        var values = {};
        var keys = {};
        function take(paramName, key, normalize) {
            if (keys[key] || !params.has(paramName)) {
                return;
            }
            var raw = params.get(paramName);
            var next = normalize(raw == null ? '' : String(raw).trim().toLowerCase());
            if (next == null) {
                return;
            }
            values[key] = next;
            keys[key] = paramName;
        }
        take('layout', 'layout', function (v) {
            if (v === 'scroll') {
                return 'scroll';
            }
            if (v === 'pages' || v === 'paged' || v === 'page') {
                return 'pages';
            }
            return null;
        });
        take('font', 'font', function (v) {
            return v === 'serif' || v === 'sans' || v === 'mono' ? v : null;
        });
        take('size', 'size', function (v) {
            var n = parseInt(v, 10);
            return READER_SIZES.indexOf(n) >= 0 ? n : null;
        });
        take('theme', 'theme', function (v) {
            return v === 'light' || v === 'sepia' || v === 'dark' ? v : null;
        });
        take('width', 'width', function (v) {
            return v === 'narrow' || v === 'medium' || v === 'wide' ? v : null;
        });
        take('pageFit', 'pageFit', function (v) {
            if (v === 'actual') {
                return 'native';
            }
            return v === 'fit' || v === 'scale' || v === 'native' ? v : null;
        });
        function takeFlag(paramName, key) {
            take(paramName, key, urlFlag);
        }
        takeFlag('dyslexia', 'dyslexiaFont');
        takeFlag('dyslexiaFont', 'dyslexiaFont');
        takeFlag('contrast', 'highContrast');
        takeFlag('highContrast', 'highContrast');
        take('contrast', 'highContrast', function (v) {
            if (v === 'high') {
                return true;
            }
            if (v === 'normal') {
                return false;
            }
            return urlFlag(v);
        });
        take('highContrast', 'highContrast', function (v) {
            if (v === 'high') {
                return true;
            }
            if (v === 'normal') {
                return false;
            }
            return urlFlag(v);
        });
        takeFlag('ruler', 'readingRuler');
        takeFlag('readingRuler', 'readingRuler');
        return { values: values, keys: keys };
    }

    function urlRenderStateNow() {
        if (!urlRenderState) {
            urlRenderState = parseUrlRenderOverrides();
        }
        return urlRenderState;
    }

    function urlForcedLayout() {
        var layout = urlRenderStateNow().values.layout;
        return layout === 'scroll' || layout === 'pages' ? layout : '';
    }

    function applyUrlReaderPrefs(prefs) {
        var values = urlRenderStateNow().values;
        if (values.font) {
            prefs.font = values.font;
        }
        if (values.size) {
            prefs.size = values.size;
        }
        if (values.theme) {
            prefs.theme = values.theme;
        }
        if (values.width) {
            prefs.width = values.width;
        }
        if (values.pageFit) {
            prefs.pageFit = values.pageFit;
        }
        if (values.dyslexiaFont != null) {
            prefs.dyslexiaFont = values.dyslexiaFont;
        }
        if (values.highContrast != null) {
            prefs.highContrast = values.highContrast;
        }
        if (values.readingRuler != null) {
            prefs.readingRuler = values.readingRuler;
        }
        return prefs;
    }

    function replaceUrlRenderParam(name, value) {
        if (!name || typeof window === 'undefined' || !window.history || !window.location
            || typeof window.history.replaceState !== 'function' || typeof URLSearchParams !== 'function') {
            return;
        }
        var params = new URLSearchParams(window.location.search);
        if (value == null || value === '') {
            params.delete(name);
        } else {
            params.set(name, String(value));
        }
        var qs = params.toString();
        window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
    }

    function noteUrlRenderPref(key, value) {
        var state = urlRenderStateNow();
        if (!state.keys[key]) {
            return;
        }
        state.values[key] = value;
        var written = value;
        if (key === 'dyslexiaFont' || key === 'highContrast' || key === 'readingRuler') {
            written = value ? '1' : '0';
        }
        replaceUrlRenderParam(state.keys[key], written);
    }

    function clearUrlRenderOverrides() {
        var state = urlRenderStateNow();
        Object.keys(state.keys).forEach(function (key) {
            replaceUrlRenderParam(state.keys[key], null);
        });
        urlRenderState = { values: {}, keys: {} };
    }

    function getStoredReadingPrefs() {
        var storedPrefs = loadStored(READER_PREFS_KEY, null);
        var p = storedPrefs == null
            ? readerDefaultPrefs()
            : Object.assign({}, READER_DEFAULT_PREFS, storedPrefs);
        if (READER_SIZES.indexOf(p.size) < 0) {
            p.size = 18;
        }
        p.dyslexiaFont = !!p.dyslexiaFont;
        p.highContrast = !!p.highContrast;
        p.readingRuler = !!p.readingRuler;
        p.bookStyle = !!p.bookStyle;
        if (p.paper === true) {
            p.paper = 'cotton';
        }
        if (READER_PAPERS.indexOf(p.paper) < 0) {
            p.paper = 'off';
        }
        if (READER_PAGE_TURNS.indexOf(p.pageTurn) < 0) {
            p.pageTurn = 'off';
        }
        return p;
    }

    var layoutHintDefaults = false;

    function getReadingPrefs() {
        if (layoutHintDefaults) {
            var defaults = readerDefaultPrefs();
            defaults.font = 'serif';
            defaults.size = 18;
            defaults.dyslexiaFont = false;
            return defaults;
        }
        return applyUrlReaderPrefs(Object.assign({}, getStoredReadingPrefs()));
    }

    function getPageFit() {
        if (layoutHintDefaults) {
            return 'scale';
        }
        var urlFit = urlRenderStateNow().values.pageFit;
        if (urlFit === 'native' || urlFit === 'scale' || urlFit === 'fit') {
            return urlFit;
        }
        if (getTslLayout() === 'pages' && !readingPrefsStoredPageFitChosen()) {
            return 'scale';
        }
        var v = getReadingPrefs().pageFit;
        return v === 'native' || v === 'scale' ? v : 'fit';
    }

    function pageBleedMm(page) {
        var bleed = page && page.bleed;
        if (!bleed) {
            return 0;
        }
        if (bleed === true) {
            return 3;
        }
        if (typeof bleed === 'number' && isFinite(bleed)) {
            return bleed > 0 ? bleed : 0;
        }
        var n = bleed.topMM != null ? bleed.topMM : (bleed.top != null ? bleed.top : bleed.mm);
        n = Number(n);
        return isFinite(n) && n > 0 ? n : 3;
    }

    /** Screen pagination: media box = trim + bleed; pads include bleed so body size is unchanged. */
    function pageReaderLayout(page) {
        var trim = (page && page.trimMM) || { width: 210, height: 297 };
        var margins = (page && page.marginsMM) || { top: 12, bottom: 12, outside: 15, gutter: 15 };
        var bleed = pageBleedMm(page);
        var outsideMm = (Number(margins.outside) || 0) + bleed;
        var gutterMm = (Number(margins.gutter) || 0) + bleed;
        if (!(page && page.kind === 'print' && page.usePrintGutters)) {
            gutterMm = outsideMm;
        }
        return {
            pageWidthMm: Number(trim.width) + bleed * 2,
            pageHeightMm: Number(trim.height) + bleed * 2,
            padTopMm: (Number(margins.top) || 0) + bleed,
            padBottomMm: (Number(margins.bottom) || 0) + bleed,
            padOutsideMm: outsideMm,
            padGutterMm: gutterMm,
            bleedMm: bleed
        };
    }

    function expandPrintSizeForBleed(size, page) {
        var bleed = pageBleedMm(page);
        if (!size || bleed <= 0) {
            return size;
        }
        function grow(len) {
            var m = /^([\d.]+)\s*(mm|in)$/i.exec(String(len).trim());
            if (!m) {
                return len;
            }
            var extra = m[2].toLowerCase() === 'in' ? bleed / 25.4 : bleed;
            return (Math.round((parseFloat(m[1]) + extra * 2) * 100) / 100) + m[2];
        }
        return { w: grow(size.w), h: grow(size.h) };
    }

    function tslPrintTrimFromPage(page) {
        if (!page || typeof page !== 'object') {
            return null;
        }
        var trimMM = page.trimMM;
        if (trimMM && typeof trimMM === 'object'
            && trimMM.width != null && trimMM.height != null
            && isFinite(Number(trimMM.width)) && isFinite(Number(trimMM.height))) {
            return { w: Number(trimMM.width) + 'mm', h: Number(trimMM.height) + 'mm' };
        }
        var trimIn = page.trimIn;
        if (trimIn && typeof trimIn === 'object') {
            var iw = trimIn.width != null ? trimIn.width : trimIn.w;
            var ih = trimIn.height != null ? trimIn.height : trimIn.h;
            if (iw != null && ih != null && isFinite(Number(iw)) && isFinite(Number(ih))) {
                return { w: Number(iw) + 'in', h: Number(ih) + 'in' };
            }
        }
        return null;
    }

    function tslPrintTrimFromRoot(root) {
        if (!root) {
            return null;
        }
        var host = root.parentElement;
        while (host) {
            if (host._tslParsed && host._tslParsed.header && host._tslParsed.header.page) {
                var fromHost = tslPrintTrimFromPage(host._tslParsed.header.page);
                if (fromHost) {
                    return fromHost;
                }
            }
            if (host._tslParsedEnvelope && host._tslParsedEnvelope.header
                && host._tslParsedEnvelope.header.page) {
                var fromEnv = tslPrintTrimFromPage(host._tslParsedEnvelope.header.page);
                if (fromEnv) {
                    return fromEnv;
                }
            }
            host = host.parentElement;
        }
        if (typeof getComputedStyle === 'function') {
            var styles = getComputedStyle(root);
            var cw = (styles.getPropertyValue('--tsl-page-w') || '').trim();
            var ch = (styles.getPropertyValue('--tsl-page-h') || '').trim();
            if (cw && ch) {
                return { w: cw, h: ch };
            }
        }
        return null;
    }

    function resolveTslPrintPageSize(root) {
        var fromRoot = tslPrintTrimFromRoot(root);
        if (fromRoot) {
            return fromRoot;
        }
        var header = getActiveTslHeader();
        var fromHeader = header && header.page ? tslPrintTrimFromPage(header.page) : null;
        if (fromHeader) {
            return fromHeader;
        }
        return { w: '210mm', h: '297mm' };
    }

    /**
     * Inject a top-level @page size from the document trim. Chrome/Edge are more
     * likely to honour size when this is set as a bare @page rule immediately
     * before window.print() (not only nested under @media print).
     */
    function updateTslPrintPageRule(root) {
        if (typeof document === 'undefined') {
            return null;
        }
        var pageRoot = root || document.querySelector('.tsl-root');
        var size = resolveTslPrintPageSize(pageRoot);
        var mount = pageRoot && pageRoot.closest ? pageRoot.closest('[data-tsl-mount]') : null;
        var page = mount && mount._tslParsed && mount._tslParsed.header
            ? mount._tslParsed.header.page
            : null;
        size = expandPrintSizeForBleed(size, page);
        if (!tslPrintPageStyleEl) {
            tslPrintPageStyleEl = document.createElement('style');
            tslPrintPageStyleEl.setAttribute('data-tsl-print-page', '');
            document.head.appendChild(tslPrintPageStyleEl);
        }
        tslPrintPageStyleEl.textContent = '@page{size:' + size.w + ' ' + size.h + ';margin:0;}';
        tslPrintPageStyleEl.setAttribute('data-tsl-print-w', size.w);
        tslPrintPageStyleEl.setAttribute('data-tsl-print-h', size.h);
        return size;
    }

    function prepareTslPrint() {
        if (typeof document === 'undefined') {
            return null;
        }
        document.documentElement.setAttribute('data-tsl-printing', '1');
        var roots = document.querySelectorAll ? document.querySelectorAll('.tsl-root') : [];
        Array.prototype.forEach.call(roots, function (hintRoot) {
            if (typeof hintRoot._tslMaterializeAllHints === 'function') {
                hintRoot._tslMaterializeAllHints();
            }
        });
        var primary = roots[0] || null;
        var size = updateTslPrintPageRule(primary);
        Array.prototype.forEach.call(roots, function (root) {
            root.setAttribute('data-tsl-print-all', '1');
            updateTslPrintPageRule(root);
            if (typeof root._tslPagerPreparePrint === 'function') {
                root._tslPagerPreparePrint();
            } else if (typeof root._tslPagerClearStage === 'function') {
                root._tslPagerClearStage();
            }
            var viewport = root.querySelector('.tsl-pager-viewport');
            if (viewport) {
                viewport.scrollTop = 0;
                viewport.scrollLeft = 0;
            }
        });
        if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
            window.scrollTo(0, 0);
        }
        return size;
    }

    function tslPrintLayoutPending() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return false;
        }
        var pending = false;
        document.querySelectorAll('.tsl-root').forEach(function (root) {
            if (root.getAttribute('data-tsl-paginating') === '1') {
                pending = true;
            }
        });
        document.querySelectorAll('[data-tsl-mount]').forEach(function (mount) {
            if (mount.getAttribute('aria-busy') === 'true') {
                pending = true;
            }
        });
        return pending;
    }

    function whenTslPrintReady(done) {
        var started = Date.now();
        function tick() {
            if (!tslPrintLayoutPending() || Date.now() - started > 30000) {
                prepareTslPrint();
                done();
                return;
            }
            setTimeout(tick, 40);
        }
        tick();
    }

    var tslPrintMarginsWereForced = false;

    function printNeedsMarginRemount() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return false;
        }
        var need = false;
        document.querySelectorAll('[data-tsl-mount]').forEach(function (mount) {
            var page = mount._tslParsed && mount._tslParsed.header && mount._tslParsed.header.page;
            if (page && page.kind === 'print' && !page.usePrintGutters) {
                need = true;
            }
        });
        return need;
    }

    /** Lay out the whole document, then open the print dialog. */
    function printDocument() {
        document.documentElement.setAttribute('data-tsl-printing', '1');
        var marginsForced = printNeedsMarginRemount();
        if (marginsForced) {
            tslPrintMarginsWereForced = true;
        }
        if (marginsForced || anyMountNeedsPrintRemount() || tslPrintLayoutPending()) {
            rerenderAllTslMounts();
            return new Promise(function (resolve) {
                whenTslPrintReady(function () {
                    if (typeof window !== 'undefined' && typeof window.print === 'function') {
                        window.print();
                    }
                    resolve(true);
                });
            });
        }
        /* Keep window.print() in the click turn so the browser allows the dialog. */
        prepareTslPrint();
        if (typeof window !== 'undefined' && typeof window.print === 'function') {
            window.print();
        }
        return true;
    }

    function bindTslPrintLifecycle() {
        if (tslPrintBound || typeof window === 'undefined') {
            return;
        }
        tslPrintBound = true;
        var tslPrintJobRemounted = false;
        window.addEventListener('beforeprint', function () {
            /* Ctrl/Cmd+P and host print buttons: lock @page size before layout. */
            tslPrintJobRemounted = false;
            var marginsForced = printNeedsMarginRemount();
            if (marginsForced) {
                tslPrintMarginsWereForced = true;
            }
            prepareTslPrint();
            if (marginsForced || anyMountNeedsPrintRemount()) {
                tslPrintJobRemounted = true;
                rerenderAllTslMounts();
                prepareTslPrint();
            } else if (document.querySelectorAll) {
                document.querySelectorAll('.tsl-root').forEach(function (root) {
                    applyReadingPrefs(root);
                });
            }
        });
        window.addEventListener('afterprint', function () {
            document.documentElement.removeAttribute('data-tsl-printing');
            if (document.querySelectorAll) {
                document.querySelectorAll('.tsl-root[data-tsl-print-all]').forEach(function (root) {
                    root.removeAttribute('data-tsl-print-all');
                });
            }
            if (tslPrintJobRemounted || tslPrintMarginsWereForced) {
                tslPrintJobRemounted = false;
                tslPrintMarginsWereForced = false;
                rerenderAllTslMounts();
                return;
            }
            if (document.querySelectorAll) {
                document.querySelectorAll('.tsl-root').forEach(function (root) {
                    applyReadingPrefs(root);
                });
            }
        });
    }

    function ensureLeanBackupFromParsed(readerArticle, parsed) {
        if (!readerArticle || readerArticle._tslLeanBackup || !parsed) {
            return;
        }
        var tmp = document.createElement('div');
        mountLeanHtml(tmp, parsed);
        readerArticle._tslLeanBackup = tmp.innerHTML;
    }

    function restoreLeanScrollWrap(wrap, readerArticle) {
        if (!wrap) {
            return null;
        }
        wrap.classList.remove('tsl-reader-player-mount');
        wrap.removeAttribute('data-tsl-mount');
        if (readerArticle._tslLeanBackup) {
            wrap.innerHTML = readerArticle._tslLeanBackup;
        } else if (readerArticle._tslParsedEnvelope) {
            mountLeanHtml(wrap, readerArticle._tslParsedEnvelope);
        }
        return findTslLeanArticle(wrap);
    }

    /** Mounts opt in to progressive paging with data-tsl-progressive; printing always lays out in full. */
    function tslMountProgressive(mount) {
        return !!(mount && mount.hasAttribute && mount.hasAttribute('data-tsl-progressive'))
            && !tslAuthorPrintLayout();
    }

    /**
     * Render lifecycle on a mount: aria-busy while laying out, and a bubbling tsl:render
     * event with detail.phase 'start' | 'preview' | 'complete' for host chrome.
     */
    function notifyTslRender(mount, phase, root) {
        if (!mount || !mount.setAttribute) {
            return;
        }
        if (phase === 'start') {
            mount.setAttribute('aria-busy', 'true');
        } else if (phase === 'complete') {
            mount.removeAttribute('aria-busy');
            if (root && mount._tslParsed && mount._tslParsed.header) {
                tslEnhanceVersionChrome(mount, root, mount._tslParsed.header);
            }
        }
        if (typeof CustomEvent !== 'function' || !mount.dispatchEvent) {
            return;
        }
        mount.dispatchEvent(new CustomEvent('tsl:render', {
            bubbles: true,
            detail: { phase: phase, root: root || null }
        }));
    }

    /** Mark the mount busy, let the browser paint, then relayout (latest request wins). */
    function remountTslMountDeferred(mount) {
        var job = {};
        mount._tslRenderJob = job;
        notifyTslRender(mount, 'start', null);
        requestAnimationFrame(function () {
            setTimeout(function () {
                if (mount._tslRenderJob === job && mount._tslParsed) {
                    remountTslMount(mount, mount._tslParsed);
                }
            }, 0);
        });
    }

    function layoutModeForDocument(header, blocks) {
        /* render() is only used for paginated output; measure/breaks must use page trim. */
        return 'pages';
    }

    function emptyDocStyle() {
        return {
            useTypography: false,
            presetId: '',
            typography: null,
            usePage: false,
            pageFormatId: '',
            usePrintMargins: false,
            printMargins: false
        };
    }

    function getDocStyle() {
        var stored = loadStored(DOC_STYLE_KEY, null);
        var base = emptyDocStyle();
        if (!stored || typeof stored !== 'object') {
            return base;
        }
        base.useTypography = !!stored.useTypography;
        base.presetId = typeof stored.presetId === 'string' ? stored.presetId : '';
        base.usePage = !!stored.usePage;
        base.pageFormatId = typeof stored.pageFormatId === 'string' ? stored.pageFormatId : '';
        base.usePrintMargins = !!stored.usePrintMargins;
        base.printMargins = !!stored.printMargins;
        if (stored.typography && typeof stored.typography === 'object') {
            base.typography = stored.typography;
        }
        return base;
    }

    function docStyleActive() {
        var style = getDocStyle();
        return !!(style.useTypography || style.usePage || style.usePrintMargins);
    }

    function stylePresetById(id) {
        var i;
        for (i = 0; i < STYLE_PRESETS.length; i += 1) {
            if (STYLE_PRESETS[i].id === id) {
                return STYLE_PRESETS[i];
            }
        }
        return null;
    }

    function pageFromFormatId(formatId, basePage) {
        var page = Object.assign({}, basePage || {});
        page.marginsMM = Object.assign({}, (basePage && basePage.marginsMM) || {});
        page.trimMM = Object.assign({}, (basePage && basePage.trimMM) || {});
        if (formatId === 'web') {
            page.formatId = 'web';
            page.kind = 'web';
            page.trimMM = { width: 210, height: 297 };
            page.marginsMM = { top: 12, bottom: 12, outside: 15, gutter: 15 };
            page.headerTopMM = 3;
            page.footerBottomMM = 3;
            page.usePrintGutters = false;
            return page;
        }
        var preset = PAGE_FORMATS[formatId];
        if (!preset) {
            return page;
        }
        page.formatId = formatId;
        page.kind = 'print';
        page.trimIn = { width: preset[0], height: preset[1] };
        page.trimMM = { width: Math.round(preset[0] * IN * 100) / 100, height: Math.round(preset[1] * IN * 100) / 100 };
        page.marginsMM = {
            top: Math.round(preset[2] * IN * 100) / 100,
            bottom: Math.round(preset[3] * IN * 100) / 100,
            outside: Math.round(preset[4] * IN * 100) / 100,
            gutter: Math.round(preset[5] * IN * 100) / 100
        };
        page.usePrintGutters = !!(basePage && basePage.usePrintGutters);
        applyPrintMarginsMode(page, page.usePrintGutters);
        return page;
    }

    /** Print margins mirror a wider inside edge. Fixed margins use the outside value on both sides. */
    function applyPrintMarginsMode(page, printMargins) {
        if (!page) {
            return page;
        }
        var margins = page.marginsMM || {};
        var outside = margins.outside != null ? margins.outside : 15;
        var inside = margins.gutter != null ? margins.gutter : outside;
        var on = !!printMargins && page.kind === 'print';
        page.usePrintGutters = on;
        var inner = on ? inside : outside;
        page.sidesMM = {
            left: { left: outside, right: inner },
            right: { left: inner, right: outside }
        };
        return page;
    }

    function typographyFromDocStyle(style, baseTy) {
        var src = style.typography || {};
        var preset = stylePresetById(style.presetId);
        if (preset && style.presetId !== 'custom') {
            src = preset;
        }
        var fontId = FONTS[src.fontId] ? src.fontId : (baseTy.fontId || 'book-serif');
        var quoteStyle = src.quoteStyle === 'straight' || src.quoteStyle === 'curly'
            ? src.quoteStyle
            : quoteStyleForPresetId(style.presetId || (baseTy.presetId || ''));
        return {
            presetId: style.presetId || 'custom',
            fontId: fontId,
            fontFamily: FONTS[fontId],
            sizePt: clampNum(src.sizePt, 6, 36, baseTy.sizePt || 11),
            lineHeight: clampNum(src.lineHeight, 1, 3, baseTy.lineHeight || 1.45),
            paragraphAlign: ['left', 'center', 'right', 'justify'].indexOf(src.paragraphAlign) >= 0
                ? src.paragraphAlign : (baseTy.paragraphAlign || 'left'),
            paragraphIndentIn: clampNum(src.paragraphIndentIn, 0, 2, baseTy.paragraphIndentIn || 0),
            paragraphSpacingPt: clampNum(src.paragraphSpacingPt, 0, 36, baseTy.paragraphSpacingPt || 0),
            quoteStyle: quoteStyle,
            hyphenation: src.hyphenation !== false
        };
    }

    /** Reader override of author typography and page format. Source envelope stays intact. */
    function applyDocStyle(parsed) {
        var style = getDocStyle();
        if (!parsed || !parsed.header || (!style.useTypography && !style.usePage && !style.usePrintMargins)) {
            return parsed;
        }
        var header = Object.assign({}, parsed.header);
        header.page = Object.assign({}, parsed.header.page || {});
        header.typography = Object.assign({}, parsed.header.typography || {});
        if (style.usePage && (style.pageFormatId === 'web' || PAGE_FORMATS[style.pageFormatId])) {
            header.page = pageFromFormatId(style.pageFormatId, header.page);
        }
        if (style.usePrintMargins) {
            applyPrintMarginsMode(header.page, style.printMargins);
        }
        if (style.useTypography) {
            header.typography = typographyFromDocStyle(style, header.typography);
        }
        return {
            header: header,
            blocks: parsed.blocks,
            footnotes: parsed.footnotes,
            document: parsed.document
        };
    }

    function saveDocStyle(style) {
        saveStored(DOC_STYLE_KEY, style);
    }

    function clearDocStyle() {
        saveDocStyle(emptyDocStyle());
    }

    function remountTslMount(mount, parsed) {
        parsed = normalizeTslParsed(parsed);
        if (!mount || !parsed) {
            return null;
        }
        if (!parsed._tslDocStyleApplied) {
            mount._tslSourceParsed = parsed;
        }
        parsed = applyDocStyle(mount._tslSourceParsed || parsed);
        if (parsed !== mount._tslSourceParsed) {
            parsed._tslDocStyleApplied = true;
        }
        if (typeof document !== 'undefined'
            && document.documentElement.hasAttribute('data-tsl-printing')
            && parsed.header && parsed.header.page && parsed.header.page.kind === 'print') {
            parsed = {
                header: Object.assign({}, parsed.header, {
                    page: applyPrintMarginsMode(Object.assign({}, parsed.header.page), true)
                }),
                blocks: parsed.blocks,
                document: parsed.document
            };
            parsed._tslDocStyleApplied = true;
        }
        mount._tslParsed = parsed;
        stampTslReadingCapabilities(parsed.header, mount);
        var laidOut;
        var layout = getTslLayout();
        var readerArticle = mount.closest && mount.closest('[data-reader-article]');
        if (readerArticle) {
            var owned = urlForcedLayout() || readerArticle.getAttribute('data-tsl-layout');
            if (owned === 'scroll' || owned === 'pages') {
                layout = owned;
            }
        }
        if (layout === 'scroll') {
            laidOut = mountLeanHtml(mount, parsed);
        } else {
            laidOut = render(mount, parsed);
            if (laidOut && tslCompactPagerHost()) {
                attachCompactRepaginateHook(mount, laidOut);
            }
        }
        syncDocStyleUI();
        return laidOut;
    }

    function attachCompactRepaginateHook(mount, root) {
        if (!mount || !root) {
            return;
        }
            mount._tslCompactRepaginate = function () {
            if (!tslCompactPagerHost() || !mount._tslParsed || mount._tslCompactRepaginating) {
                return;
            }
            /* A second layout here drops the root that is still paginating, so Next
               stays disabled on the cover preview. Finish this pass, then run once. */
            if (mount.querySelector('.tsl-root[data-tsl-paginating="1"]')) {
                mount._tslCompactRepaginatePending = true;
                return;
            }
            mount._tslCompactRepaginating = true;
            var liveRoot = mount.querySelector('.tsl-root');
            var idx = 0;
            if (liveRoot && liveRoot._tslPagerInfo && typeof liveRoot._tslPagerInfo === 'function') {
                idx = liveRoot._tslPagerInfo().index;
            }
            var nextRoot = remountTslMount(mount, mount._tslParsed);
            mount._tslCompactRepaginating = false;
            if (nextRoot && idx > 0 && typeof nextRoot._tslPagerGoToIndex === 'function') {
                nextRoot._tslPagerGoToIndex(idx);
            }
        };
    }

    function tslHeaderAllowsScroll(header) {
        if (!header || header.allowScrollMode === undefined) {
            return true;
        }
        return header.allowScrollMode !== false;
    }

    function getActiveTslHeader() {
        if (typeof document === 'undefined' || !document.querySelector) {
            return null;
        }
        var mount = document.querySelector('[data-tsl-mount]');
        if (mount && mount._tslParsed && mount._tslParsed.header) {
            return mount._tslParsed.header;
        }
        var art = document.querySelector('[data-reader-article]');
        if (art && art._tslParsedEnvelope && art._tslParsedEnvelope.header) {
            return art._tslParsedEnvelope.header;
        }
        if (art && art.getAttribute('data-tsl-allow-scroll') === '0') {
            return { allowScrollMode: false };
        }
        var lean = document.querySelector('[data-tsl-header-b64]');
        if (lean && typeof leanHtmlToEnvelope === 'function') {
            try {
                return leanHtmlToEnvelope(lean.outerHTML).header;
            } catch (e) { /* ignore */ }
        }
        return null;
    }

    function getTslReadingCapabilities(header) {
        var allow = tslHeaderAllowsScroll(header || getActiveTslHeader());
        if (urlRenderStateNow().keys.layout) {
            allow = true;
        }
        return { allowScrollMode: allow };
    }

    function stampTslReadingCapabilities(header, root) {
        var allow = tslHeaderAllowsScroll(header);
        if (urlRenderStateNow().keys.layout) {
            allow = true;
        }
        var flag = allow ? '1' : '0';
        var art = null;
        if (root) {
            if (root.matches && root.matches('[data-reader-article]')) {
                art = root;
            } else if (root.closest) {
                art = root.closest('[data-reader-article]');
            }
            if (root.setAttribute) {
                root.setAttribute('data-tsl-allow-scroll', flag);
            }
        }
        if (art) {
            art.setAttribute('data-tsl-allow-scroll', flag);
            if (!allow && !urlForcedLayout() && art.getAttribute('data-tsl-layout') === 'scroll') {
                art.setAttribute('data-tsl-layout', 'pages');
            }
            var shell = art.querySelector('.document-tsl');
            if (shell) {
                shell.setAttribute('data-tsl-allow-scroll', flag);
            }
        }
        if (!allow && !urlForcedLayout() && loadStored(TSL_LAYOUT_KEY, 'pages') === 'scroll') {
            saveStored(TSL_LAYOUT_KEY, 'pages');
        }
    }

    function getTslLayout() {
        var forced = urlForcedLayout();
        if (forced) {
            return forced;
        }
        if (!getTslReadingCapabilities().allowScrollMode) {
            return 'pages';
        }
        var layoutStored = loadStored(TSL_LAYOUT_KEY, null);
        var stored = layoutStored == null
            ? readerDefaultLayout()
            : (layoutStored === 'scroll' ? 'scroll' : 'pages');
        if (typeof document !== 'undefined' && document.querySelector) {
            var readerArticle = document.querySelector('[data-reader-article][data-tsl-layout]');
            if (readerArticle) {
                var owned = readerArticle.getAttribute('data-tsl-layout');
                if (owned === 'scroll' || owned === 'pages') {
                    return owned;
                }
            }
        }
        return stored;
    }

    /** Identity of each block for page-hint reuse. A title turned into a copyright page keeps the same count and end ids. */
    function blockHintSignature(list) {
        return (list || []).map(function (blk) {
            if (!blk) {
                return '';
            }
            var text = blk.text != null ? String(blk.text) : '';
            var deck = blk.subheading != null ? String(blk.subheading)
                : (blk.subtitle != null ? String(blk.subtitle) : '');
            var kids = '';
            if (blk.type === 'column' && Array.isArray(blk.blocks)) {
                kids = blockHintSignature(blk.blocks);
            }
            return [
                blk.id || '',
                blk.type || '',
                blk.layout || '',
                blk.breakTo || '',
                blk.cols != null ? blk.cols : '',
                blk.side || '',
                text.length,
                blk.sink || '',
                blk.vAlign || '',
                blk.hAlign || '',
                blk.type === 'poetry' ? String(blk.src || '').length : '',
                blk.type === 'poetry' ? [blk.align || '', blk.textX || '', blk.textY || '', blk.textW || '', blk.textH || '', blk.textBg || '', blk.textColor || '', blk.imageView ? [blk.imageView.x, blk.imageView.y, blk.imageView.scale].join(',') : ''].join('/') : '',
                blk.type === 'image' && blk.imageView ? [blk.imageView.x, blk.imageView.y, blk.imageView.scale].join(',') : '',
                blk.type === 'full-page' && blk.layout === 'vignette' ? String(blk.src || '').length + '/' + (blk.width || '') : '',
                blk.type === 'h1' ? String(blk.headpiece || '').length + '/' + (blk.headpieceWidth || '') : '',
                deck.length,
                kids
            ].join(':');
        }).join(',');
    }

    function layoutFingerprint(header, blockCount) {
        var page = header && header.page ? header.page : {};
        var ty = header && header.typography ? header.typography : {};
        var trim = page.trimMM || {};
        var margins = page.marginsMM || {};
        function n(v) {
            var x = Number(v);
            return isFinite(x) ? Math.round(x * 100) / 100 : 0;
        }
        return [
            n(trim.width), n(trim.height),
            n(margins.top), n(margins.bottom), n(margins.outside), n(margins.gutter),
            page.usePrintGutters ? 1 : 0,
            n(ty.sizePt), n(ty.lineHeight), ty.paragraphAlign || '',
            n(ty.paragraphIndentIn), n(ty.paragraphSpacingPt),
            ty.hyphenation ? 1 : 0,
            blockCount
        ].join('|');
    }

    function readerAtLayoutHintDefaults() {
        if (layoutHintDefaults) {
            return true;
        }
        if (tslCompactPagerHost()) {
            return false;
        }
        if (getPageFit() !== 'scale') {
            return false;
        }
        var prefs = getReadingPrefs();
        return prefs.size === 18 && (prefs.font || 'serif') === 'serif' && !prefs.dyslexiaFont;
    }

    function layoutHintsFromHeader(header, blockCount, blocks) {
        var hints = header && header.layoutHints;
        if (!hints || hints.v !== 1 || !hints.pages || !hints.pages.length || !hints.done) {
            return null;
        }
        if (!readerAtLayoutHintDefaults()) {
            return null;
        }
        if (hints.fingerprint !== layoutFingerprint(header, blockCount)) {
            return null;
        }
        if (!hints.blockSig || (blocks && hints.blockSig !== blockHintSignature(blocks))) {
            return null;
        }
        return hints;
    }

    function collectDefaultLayoutHints(parsed) {
        return new Promise(function (resolve, reject) {
            if (!parsed) {
                resolve(null);
                return;
            }
            layoutHintDefaults = true;
            var mount = document.createElement('div');
            mount.setAttribute('data-tsl-mount', '');
            mount.setAttribute('data-tsl-progressive', '1');
            mount.setAttribute('data-tsl-optimise', '1');
            mount.style.cssText = 'position:absolute;left:-12000px;top:0;width:900px;height:1200px;overflow:hidden;';
            document.body.appendChild(mount);
            function finish(hints, err) {
                layoutHintDefaults = false;
                mount.removeEventListener('tsl:render', onRender);
                if (mount.parentNode) {
                    mount.parentNode.removeChild(mount);
                }
                if (err) {
                    reject(err);
                    return;
                }
                resolve(hints || null);
            }
            function onRender(event) {
                if (!event.detail || event.detail.phase !== 'complete') {
                    return;
                }
                finish(mount._tslLayoutHints, null);
            }
            mount.addEventListener('tsl:render', onRender);
            try {
                render(mount, parsed);
            } catch (err) {
                finish(null, err);
            }
        });
    }

    function readerSizeScale(sizePx) {
        var n = parseInt(sizePx, 10);
        if (READER_SIZES.indexOf(n) < 0) {
            n = 18;
        }
        return n / 18;
    }

    function readerFontStack(fontId) {
        if (fontId === 'sans') {
            return READER_FONT_STACK.sans;
        }
        if (fontId === 'mono') {
            return READER_FONT_STACK.mono;
        }
        return READER_FONT_STACK.serif;
    }

    /** Reading face from the T menu (Style tab). Overrides Advanced typography presets. */
    function readerTypographyBaseFace(p) {
        var font = (p && p.font) || 'serif';
        return readerFontStack(font);
    }

    function readerTypographyFontStack(p) {
        var base = readerTypographyBaseFace(p);
        if (p && p.dyslexiaFont) {
            return '"OpenDyslexic", ' + base;
        }
        return base;
    }

    function stampReaderTypography(el, prefs, scale) {
        if (!el || !el.style) {
            return;
        }
        var p = prefs || getReadingPrefs();
        var font = p.font || 'serif';
        el.setAttribute('data-tsl-reader-font', font);
        el.setAttribute('data-tsl-reader-size', String(p.size || 18));
        el.setAttribute('data-tsl-reader-dyslexia', p.dyslexiaFont ? '1' : '0');
        el.setAttribute('data-tsl-reader-contrast', p.highContrast ? 'high' : 'normal');
        el.removeAttribute('data-tsl-doc-style');
        var docFace = '';
        if (getDocStyle().useTypography) {
            el.setAttribute('data-tsl-doc-typography', '1');
            docFace = (el.style.getPropertyValue('--tsl-doc-font') || '').trim();
            if (!docFace && el.querySelector) {
                var faceHost = el.querySelector('[style*="--tsl-doc-font"]') || el.closest('.tsl-root');
                if (faceHost && faceHost.style) {
                    docFace = (faceHost.style.getPropertyValue('--tsl-doc-font') || '').trim();
                }
            }
        } else {
            el.removeAttribute('data-tsl-doc-typography');
        }
        var baseFace = docFace || readerTypographyBaseFace(p);
        el.style.setProperty('--tsl-font-base', baseFace);
        el.style.setProperty('--tsl-font', p.dyslexiaFont ? ('"OpenDyslexic", ' + baseFace) : baseFace);
        var basePt = effectiveTypeSizePt();
        el.style.setProperty('--tsl-size-base', basePt + 'pt');
        el.style.setProperty('--tsl-size-pt', basePt + 'pt');
        el.style.setProperty('--tsl-reader-scale', String(scale));
    }

    function caretRangeFromClient(x, y) {
        if (typeof document === 'undefined') {
            return null;
        }
        if (document.caretRangeFromPoint) {
            return document.caretRangeFromPoint(x, y);
        }
        if (document.caretPositionFromPoint) {
            var pos = document.caretPositionFromPoint(x, y);
            if (!pos) {
                return null;
            }
            var range = document.createRange();
            range.setStart(pos.offsetNode, pos.offset);
            range.collapse(true);
            return range;
        }
        return null;
    }

    function lineHeightPxFromRange(lineRange, boundary) {
        if (!lineRange) {
            return 20;
        }
        var node = lineRange.startContainer;
        if (node && node.nodeType === 3) {
            node = node.parentElement;
        }
        while (node && node !== boundary) {
            if (node.nodeType === 1 && typeof getComputedStyle === 'function') {
                var cs = getComputedStyle(node);
                var lhRaw = cs.lineHeight;
                var lh = parseFloat(lhRaw);
                if (lhRaw === 'normal' || !(lh > 0) || !isFinite(lh)) {
                    var fs = parseFloat(cs.fontSize);
                    if (fs > 0) {
                        return fs * 1.45;
                    }
                } else if (lh > 0 && isFinite(lh)) {
                    return lh;
                }
            }
            node = node.parentElement;
        }
        var rect = lineRange.getBoundingClientRect();
        return Math.max(18, rect && rect.height ? rect.height : 20);
    }

    function readingRulerPagesInView(root) {
        if (!root) {
            return [];
        }
        var spread = root.querySelector('.tsl-spread.is-active');
        if (spread) {
            return Array.prototype.filter.call(
                spread.querySelectorAll('.tsl-page:not([aria-hidden="true"])'),
                function (p) { return true; }
            );
        }
        var page = root.querySelector('.tsl-page.is-active:not([aria-hidden="true"])');
        return page ? [page] : [];
    }

    function readingRulerTargetAt(root, clientX, clientY) {
        var pages = readingRulerPagesInView(root);
        var i;
        for (i = 0; i < pages.length; i += 1) {
            var r = pages[i].getBoundingClientRect();
            if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
                return pages[i].querySelector('.tsl-body') || pages[i];
            }
        }
        if (!pages.length) {
            return root.querySelector('.document-tsl')
                || root.querySelector('.tsl-body')
                || root;
        }
        return null;
    }

    function readingRulerElement(range) {
        var node = range && range.startContainer;
        if (node && node.nodeType === 3) {
            node = node.parentElement;
        }
        return node && node.nodeType === 1 ? node : null;
    }

    /** Top of the line grid inside the block that holds the caret. */
    function readingRulerBlockTop(el, boundary) {
        var node = el;
        while (node && node !== boundary) {
            if (node.nodeType === 1) {
                var display = getComputedStyle(node).display;
                if (display === 'block' || display === 'list-item' || display === 'flow-root'
                    || display === 'table-cell' || display === 'flex' || display === 'grid') {
                    var rect = node.getBoundingClientRect();
                    var cs = getComputedStyle(node);
                    return rect.top
                        + (parseFloat(cs.borderTopWidth) || 0)
                        + (parseFloat(cs.paddingTop) || 0);
                }
            }
            node = node.parentElement;
        }
        return boundary.getBoundingClientRect().top;
    }

    /**
     * Line under the pointer, from the caret box only. Does not change the selection
     * or the text, so the page cannot scroll or reflow while the ruler moves.
     */
    function readingRulerAtClient(root, clientX, clientY) {
        var target = readingRulerTargetAt(root, clientX, clientY);
        if (!target) {
            return null;
        }
        var box = target.getBoundingClientRect();
        if (box.width < 8 || box.height < 8) {
            return null;
        }
        if (clientY < box.top || clientY > box.bottom || clientX < box.left || clientX > box.right) {
            return null;
        }
        var x = Math.min(Math.max(clientX, box.left + 2), box.right - 2);
        var y = Math.min(Math.max(clientY, box.top + 1), box.bottom - 1);
        var range = caretRangeFromClient(x, y);
        if (!range || !target.contains(range.startContainer)) {
            return null;
        }
        var lineH = lineHeightPxFromRange(range, target);
        if (!(lineH > 4)) {
            lineH = 22;
        }
        var rects = range.getClientRects();
        var rect = rects && rects.length ? rects[0] : range.getBoundingClientRect();
        var top;
        if (rect && rect.height >= lineH * 0.55 && rect.height <= lineH * 1.45) {
            top = rect.top;
        } else {
            var origin = readingRulerBlockTop(readingRulerElement(range) || target, target);
            var idx = Math.floor((y - origin) / lineH);
            if (idx < 0) {
                idx = 0;
            }
            top = origin + idx * lineH;
        }
        if (top < box.top) {
            top = box.top;
        }
        if (top + lineH > box.bottom) {
            top = Math.max(box.top, box.bottom - lineH);
        }
        return {
            lineH: lineH,
            lineTop: top,
            pad: Math.max(10, Math.round(lineH * 0.72)),
            left: box.left,
            width: box.width
        };
    }

    /** Drop spans left by the old ruler so they cannot keep shifting lines. */
    function unwrapReadingRulerSpans(scope) {
        if (!scope || !scope.querySelectorAll) {
            return;
        }
        scope.querySelectorAll('.tsl-reading-ruler-line').forEach(function (span) {
            var parent = span.parentNode;
            if (!parent) {
                return;
            }
            while (span.firstChild) {
                parent.insertBefore(span.firstChild, span);
            }
            parent.removeChild(span);
            if (parent.normalize) {
                parent.normalize();
            }
        });
    }

    function syncReadingRuler(root) {
        if (!root) {
            return;
        }
        if (root._tslRulerCleanup) {
            root._tslRulerCleanup();
            root._tslRulerCleanup = null;
        }
        unwrapReadingRulerSpans(root);
        var active = !!getReadingPrefs().readingRuler;
        if (!active) {
            root.removeAttribute('data-tsl-reading-ruler');
            return;
        }
        root.setAttribute('data-tsl-reading-ruler', '1');
        var ruler = document.createElement('div');
        ruler.className = 'tsl-reading-ruler';
        ruler.hidden = true;
        ruler.style.pointerEvents = 'none';
        ruler.setAttribute('aria-hidden', 'true');
        ruler.setAttribute('data-tsl-reader-theme', root.getAttribute('data-tsl-reader-theme') || 'light');
        ruler.setAttribute('data-tsl-reader-contrast', root.getAttribute('data-tsl-reader-contrast') || 'normal');
        var slot = document.createElement('div');
        slot.className = 'tsl-reading-ruler-slot';
        slot.style.pointerEvents = 'none';
        var linebar = document.createElement('div');
        linebar.className = 'tsl-reading-ruler-linebar';
        linebar.style.pointerEvents = 'none';
        slot.appendChild(linebar);
        ruler.appendChild(slot);
        document.body.appendChild(ruler);
        var lastKey = '';
        var lastTop = null;
        var lastX = 0;
        var lastY = 0;
        var hasPoint = false;

        function hideRuler() {
            ruler.hidden = true;
            lastKey = '';
            lastTop = null;
        }

        function placeRuler(hit) {
            if (!hit || hit.width < 8) {
                hideRuler();
                return;
            }
            var top = Math.round(hit.lineTop);
            if (lastTop != null && Math.abs(top - lastTop) < hit.lineH * 0.45) {
                top = lastTop;
            } else {
                lastTop = top;
            }
            var key = top + ':' + Math.round(hit.lineH) + ':' + Math.round(hit.left) + ':' + Math.round(hit.width);
            if (key === lastKey && !ruler.hidden) {
                return;
            }
            lastKey = key;
            var pad = hit.pad;
            ruler.setAttribute('data-tsl-reader-theme', root.getAttribute('data-tsl-reader-theme') || 'light');
            ruler.setAttribute('data-tsl-reader-contrast', root.getAttribute('data-tsl-reader-contrast') || 'normal');
            ruler.hidden = false;
            slot.style.top = Math.round(top - pad) + 'px';
            slot.style.left = Math.round(hit.left) + 'px';
            slot.style.width = Math.round(hit.width) + 'px';
            slot.style.height = (Math.round(hit.lineH) + pad * 2) + 'px';
            slot.style.setProperty('--tsl-ruler-pad', pad + 'px');
            linebar.style.top = pad + 'px';
            linebar.style.height = Math.round(hit.lineH) + 'px';
        }

        function onPointer(ev) {
            if (!getReadingPrefs().readingRuler) {
                return;
            }
            lastX = ev.clientX;
            lastY = ev.clientY;
            hasPoint = true;
            placeRuler(readingRulerAtClient(root, lastX, lastY));
        }

        function onScroll() {
            if (!hasPoint || !getReadingPrefs().readingRuler) {
                return;
            }
            placeRuler(readingRulerAtClient(root, lastX, lastY));
        }

        window.addEventListener('pointermove', onPointer, { passive: true, capture: true });
        window.addEventListener('pointerdown', onPointer, { passive: true, capture: true });
        window.addEventListener('scroll', onScroll, true);
        root._tslRulerClearBand = function () {
            hasPoint = false;
            hideRuler();
        };
        root._tslRulerCleanup = function () {
            window.removeEventListener('pointermove', onPointer, true);
            window.removeEventListener('pointerdown', onPointer, true);
            window.removeEventListener('scroll', onScroll, true);
            unwrapReadingRulerSpans(root);
            if (ruler.parentNode) {
                ruler.parentNode.removeChild(ruler);
            }
            root._tslRulerClearBand = null;
        };
    }

    function tslAuthorPrintLayout() {
        return typeof document !== 'undefined'
            && document.documentElement
            && document.documentElement.hasAttribute('data-tsl-printing');
    }

    function paginationReaderScale() {
        if (tslAuthorPrintLayout()) {
            return 1;
        }
        return readerSizeScale(getReadingPrefs().size);
    }

    function rerenderAllTslMounts() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return;
        }
        document.querySelectorAll('[data-tsl-mount]').forEach(function (mount) {
            if (mount._tslParsed) {
                remountTslMount(mount, mount._tslParsed);
            }
        });
    }

    function cssVarLengthMm(root, name) {
        if (!root) {
            return NaN;
        }
        var raw = (root.style.getPropertyValue(name) || '').trim();
        if (!raw && typeof getComputedStyle === 'function') {
            raw = (getComputedStyle(root).getPropertyValue(name) || '').trim();
        }
        var m = /^([\d.]+)\s*mm$/i.exec(raw);
        return m ? parseFloat(m[1]) : NaN;
    }

    /** Tile as a percent of the displayed page so fit, scale, and native keep the same fiber size. */
    function stampPaperTexture(root, paperId) {
        if (!root || !root.style) {
            return;
        }
        var pageMm = cssVarLengthMm(root, '--tsl-page-w');
        if (!(pageMm > 0)) {
            pageMm = 210;
        }
        var tileMm = READER_PAPER_TILE_MM[paperId] || READER_PAPER_TILE_MM.cotton;
        root.style.setProperty('--tsl-paper-tile', ((tileMm / pageMm) * 100).toFixed(3) + '%');
    }

    /** Full repagination for print only when screen layout differs from author trim. */
    function mountNeedsPrintRemount(mount) {
        if (!mount || !mount._tslParsed || !mount._tslParsed.header) {
            return false;
        }
        var parsed = mount._tslParsed;
        var blocks = parsed.blocks || [];
        var layoutMode = layoutModeForDocument(parsed.header, blocks);
        var root = mount.querySelector('.tsl-root');
        if (layoutMode !== 'pages') {
            return false;
        }
        if (!root) {
            return true;
        }
        if (root.getAttribute('data-tsl-paginating') === '1') {
            return true;
        }
        if (readerSizeScale(getReadingPrefs().size) !== 1) {
            return true;
        }
        if (tslCompactPagerHost()) {
            return true;
        }
        var author = parsed.header.page && parsed.header.page.trimMM;
        if (!author) {
            return false;
        }
        var curW = cssVarLengthMm(root, '--tsl-page-w');
        var curH = cssVarLengthMm(root, '--tsl-page-h');
        if (!isFinite(curW) || !isFinite(curH)) {
            return true;
        }
        if (Math.abs(curW - Number(author.width)) > 0.6
            || Math.abs(curH - Number(author.height)) > 0.6) {
            return true;
        }
        return false;
    }

    function anyMountNeedsPrintRemount() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return false;
        }
        var need = false;
        document.querySelectorAll('[data-tsl-mount]').forEach(function (mount) {
            if (mountNeedsPrintRemount(mount)) {
                need = true;
            }
        });
        return need;
    }

    function applyReadingPrefs(root) {
        if (!root) {
            return;
        }
        var p = getReadingPrefs();
        var layout = getTslLayout();
        stampReaderTypography(root, p, paginationReaderScale());
        root.setAttribute('data-tsl-reader-theme', p.theme || 'light');
        root.setAttribute('data-tsl-reader-width', p.width || 'medium');
        root.setAttribute('data-tsl-layout', layout);
        root.setAttribute('data-tsl-page-fit', tslAuthorPrintLayout() ? 'native' : getPageFit());
        root.toggleAttribute('data-tsl-book-style', !!p.bookStyle);
        root.setAttribute('data-tsl-page-turn', p.pageTurn || 'off');
        var paperId = READER_PAPERS.indexOf(p.paper) < 0 ? 'off' : p.paper;
        var paperOn = paperId !== 'off' && layout === 'pages' && !p.highContrast;
        if (paperOn) {
            root.setAttribute('data-tsl-paper', paperId);
            stampPaperTexture(root, paperId);
        } else {
            root.removeAttribute('data-tsl-paper');
        }
        syncReadingRuler(root);
        if (layout === 'pages' && typeof root._tslPagerRefresh === 'function') {
            root._tslPagerRefresh();
        }
    }

    function refreshAllReadingPrefs(relayout) {
        if (relayout) {
            document.querySelectorAll('[data-tsl-mount]').forEach(function (mount) {
                if (!mount._tslParsed) {
                    return;
                }
                if (tslMountProgressive(mount)) {
                    remountTslMountDeferred(mount);
                } else {
                    remountTslMount(mount, mount._tslParsed);
                }
            });
        } else {
            document.querySelectorAll('.tsl-root').forEach(applyReadingPrefs);
        }
        document.querySelectorAll('.studio-lean-tsl, article.studio-lean-article[data-tsl-w-mm]').forEach(applyLeanReadingPrefs);
    }

    /**
     * Which reader prefs apply to the current layout. Pages are fixed print trim (the
     * spec's page format), so line width only applies to the reflowable scroll layout;
     * page size (fit / fit screen / actual) only applies to pages.
     */
    function readingPrefApplies(key, layout) {
        var l = layout || getTslLayout();
        if (key === 'width') {
            return l === 'scroll';
        }
        if (key === 'pageFit' || key === 'bookStyle' || key === 'pageTurn' || key === 'paper') {
            return l === 'pages';
        }
        if (key === 'layout') {
            return getTslReadingCapabilities().allowScrollMode;
        }
        return true;
    }

    /** Tell hosts (lab chrome, reader shell) that reading prefs changed. */
    function notifyReadingPrefs(key) {
        if (typeof document === 'undefined' || typeof CustomEvent !== 'function' || !document.dispatchEvent) {
            return;
        }
        document.dispatchEvent(new CustomEvent('tsl:readingprefs', {
            detail: { key: key || null, prefs: getReadingPrefs(), layout: getTslLayout() }
        }));
    }

    function setReadingPref(key, value) {
        setReadingPrefInner(key, value);
        notifyReadingPrefs(key);
        syncStyleSizeLabels(typeof document !== 'undefined' ? document : null);
    }

    function setReadingPrefInner(key, value) {
        if (key === 'layout') {
            if (value === 'scroll' && !getTslReadingCapabilities().allowScrollMode) {
                return;
            }
            var layoutValue = value === 'scroll' ? 'scroll' : 'pages';
            saveStored(TSL_LAYOUT_KEY, layoutValue);
            noteUrlRenderPref('layout', layoutValue);
            refreshAllReadingPrefs(true);
            return;
        }
        if (key === 'pageFit') {
            var pf = getStoredReadingPrefs();
            pf.pageFit = value === 'native' || value === 'scale' ? value : 'fit';
            saveStored(READER_PREFS_KEY, pf);
            noteUrlRenderPref('pageFit', pf.pageFit);
            refreshAllReadingPrefs(false);
            return;
        }
        var p = getStoredReadingPrefs();
        if (key === 'size') {
            p.size = parseInt(value, 10);
        } else if (key === 'dyslexiaFont' || key === 'highContrast' || key === 'readingRuler' || key === 'bookStyle') {
            p[key] = !!value;
        } else if (key === 'pageTurn') {
            p.pageTurn = READER_PAGE_TURNS.indexOf(value) < 0 ? 'off' : value;
        } else if (key === 'paper') {
            p.paper = READER_PAPERS.indexOf(value) < 0 ? 'off' : value;
        } else {
            p[key] = value;
        }
        saveReadingPrefsToStorage(p);
        noteUrlRenderPref(key, p[key]);
        if (getTslLayout() === 'scroll') {
            refreshAllReadingPrefs(false);
            return;
        }
        if (key === 'theme' || key === 'highContrast') {
            refreshAllReadingPrefs(false);
        } else if (key === 'width') {
            // Line width does not apply to fixed-trim pages (readingPrefApplies); no relayout.
            refreshAllReadingPrefs(false);
        } else if (key === 'size' || key === 'font' || key === 'dyslexiaFont') {
            refreshAllReadingPrefs(true);
        } else if (key === 'readingRuler') {
            refreshAllReadingPrefs(false);
        } else {
            refreshAllReadingPrefs(false);
        }
    }

    function resetReadingPrefs() {
        clearUrlRenderOverrides();
        saveStored(READER_PREFS_KEY, readerDefaultPrefs());
        saveStored(TSL_LAYOUT_KEY, readerDefaultLayout());
        clearDocStyle();
        refreshAllReadingPrefs(true);
        notifyReadingPrefs(null);
        syncDocStyleUI();
    }

    function syncReadingPrefsUI(container) {
        if (!container) {
            return;
        }
        var p = getReadingPrefs();
        var layout = getTslLayout();
        var caps = getTslReadingCapabilities();
        container.querySelectorAll('[data-tsl-layout-row]').forEach(function (row) {
            row.hidden = !caps.allowScrollMode;
        });
        container.querySelectorAll('[data-tsl-pref]').forEach(function (b) {
            var key = b.getAttribute('data-tsl-pref');
            var cur = key === 'layout' ? layout : (key === 'size' ? String(p.size)
                : (key === 'pageFit' ? getPageFit() : p[key]));
            var on = b.getAttribute('data-value') === cur;
            var applies = readingPrefApplies(key, layout);
            b.setAttribute('aria-checked', on ? 'true' : 'false');
            b.classList.toggle('is-on', on);
            b.disabled = !applies;
            if (applies) {
                b.removeAttribute('aria-disabled');
            } else {
                b.setAttribute('aria-disabled', 'true');
            }
        });
        /* Rows that name a pref (data-tsl-pref-row="width") show they are unavailable in this layout. */
        container.querySelectorAll('[data-tsl-pref-row]').forEach(function (row) {
            var applies = readingPrefApplies(row.getAttribute('data-tsl-pref-row'), layout);
            row.toggleAttribute('data-tsl-unavailable', !applies);
            row.setAttribute('aria-disabled', applies ? 'false' : 'true');
            row.querySelectorAll('[data-tsl-pref-note]').forEach(function (note) {
                note.hidden = applies;
            });
        });
        syncStyleSizeLabels(container);
        container.querySelectorAll('[data-tsl-pref-toggle]').forEach(function (btn) {
            var tKey = btn.getAttribute('data-tsl-pref-toggle');
            var on = !!p[tKey];
            var tApplies = readingPrefApplies(tKey, layout);
            btn.classList.toggle('is-on', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.textContent = on ? 'On' : 'Off';
            btn.disabled = !tApplies;
        });
    }

    function isInTslMeasureChrome(el) {
        return !!(el && el.closest && el.closest('.tsl-measure-page, .tsl-measure-chrome'));
    }

    /** Clones in the hidden measure page must not duplicate heading ids (breaks TOC navigation). */
    function stripMeasureCloneIds(node) {
        if (!node) {
            return;
        }
        if (node.removeAttribute) {
            node.removeAttribute('id');
            node.removeAttribute('data-tsl-block-id');
        }
        if (node.querySelectorAll) {
            node.querySelectorAll('[id], [data-tsl-block-id]').forEach(function (n) {
                n.removeAttribute('id');
                n.removeAttribute('data-tsl-block-id');
            });
        }
    }

    function cloneForMeasure(node) {
        var c = node.cloneNode(true);
        stripMeasureCloneIds(c);
        return c;
    }

    function anchorSearchScopes(root) {
        var scopes = [];
        var seen = [];
        function push(el) {
            if (el && seen.indexOf(el) < 0) {
                seen.push(el);
                scopes.push(el);
            }
        }
        if (!root) {
            return scopes;
        }
        if (root.querySelectorAll) {
            root.querySelectorAll('.tsl-pages, .studio-lean-tsl').forEach(push);
        }
        if (!scopes.length) {
            push(root);
        }
        return scopes;
    }

    function pickAnchorElement(el, root) {
        if (!el || isInTslMeasureChrome(el)) {
            return null;
        }
        if (root && !root.contains(el)) {
            return null;
        }
        return el;
    }

    function tslBlockIdFromElement(el) {
        if (!el || !el.getAttribute) {
            return '';
        }
        return String(
            el.getAttribute('data-tsl-block-id') || el.getAttribute('data-block-id') || ''
        ).trim();
    }

    /** First content block at the top of a printed page (stable across repagination). */
    function firstBookmarkBlockInPage(page) {
        if (!page) {
            return null;
        }
        var body = page.querySelector('.tsl-body') || page;
        var blocks = body.querySelectorAll('[data-tsl-block-id], [data-block-id]');
        var i;
        for (i = 0; i < blocks.length; i += 1) {
            var el = blocks[i];
            if (el.closest('[aria-hidden="true"], .tsl-measure-page')) {
                continue;
            }
            return el;
        }
        return null;
    }

    function spreadBookmarkKey(blockIds) {
        if (!Array.isArray(blockIds) || !blockIds.length) {
            return '';
        }
        var uniq = [];
        var seen = {};
        var i;
        for (i = 0; i < blockIds.length; i += 1) {
            var id = String(blockIds[i] || '').trim();
            if (!id || seen[id]) {
                continue;
            }
            seen[id] = 1;
            uniq.push(id);
        }
        uniq.sort();
        return uniq.join('\u0000');
    }

    function formatSpreadBookmarkLabel(pageNos) {
        if (!pageNos || !pageNos.length) {
            return 'Spread';
        }
        if (pageNos.length === 1) {
            return 'Page ' + pageNos[0];
        }
        return 'Pages ' + pageNos[0] + '\u2013' + pageNos[pageNos.length - 1];
    }

    function firstBookmarkBlockNearViewportTop(root) {
        if (!root) {
            return null;
        }
        var host = root.closest('[data-tsl-mount], [data-reader-article], .document-tsl') || root;
        var rect = host.getBoundingClientRect ? host.getBoundingClientRect() : null;
        var top = rect ? rect.top + 32 : 80;
        var bottom = rect ? rect.bottom : window.innerHeight;
        var best = null;
        var bestTop = Infinity;
        root.querySelectorAll('[data-tsl-block-id], [data-block-id]').forEach(function (el) {
            if (el.closest('[aria-hidden="true"], .tsl-measure-page')) {
                return;
            }
            var r = el.getBoundingClientRect();
            if (r.bottom < top || r.top > bottom) {
                return;
            }
            if (r.top < bestTop) {
                bestTop = r.top;
                best = el;
            }
        });
        return best;
    }

    /** Bookmark anchor = top block on each page of the active spread (not caret/heading focus). */
    function readingSpreadBookmarkSnapshot(root) {
        if (!root) {
            return null;
        }
        var spreadBlockIds = [];
        var pageNos = [];
        var pages = readingRulerPagesInView(root);
        var pi;
        for (pi = 0; pi < pages.length; pi += 1) {
            if (pages[pi].getAttribute('data-tsl-blank')) {
                continue;
            }
            var blk = firstBookmarkBlockInPage(pages[pi]);
            var bid = tslBlockIdFromElement(blk);
            if (bid) {
                spreadBlockIds.push(bid);
            }
            var pno = pages[pi].getAttribute('data-tsl-page-no');
            if (pno) {
                pageNos.push(pno);
            }
        }
        if (!spreadBlockIds.length) {
            var scrollBlk = firstBookmarkBlockNearViewportTop(root);
            var scrollId = tslBlockIdFromElement(scrollBlk);
            if (scrollId) {
                spreadBlockIds.push(scrollId);
            }
        }
        if (!spreadBlockIds.length) {
            return null;
        }
        return {
            blockId: spreadBlockIds[0],
            spreadBlockIds: spreadBlockIds,
            spreadKey: spreadBookmarkKey(spreadBlockIds),
            label: formatSpreadBookmarkLabel(pageNos)
        };
    }

    function bookmarkDogEarBlockIdsFromItems(items) {
        var out = [];
        var seen = {};
        if (!Array.isArray(items)) {
            return out;
        }
        var i;
        for (i = 0; i < items.length; i += 1) {
            var item = items[i];
            var ids = item && item.spreadBlockIds && item.spreadBlockIds.length
                ? item.spreadBlockIds
                : (item && item.blockId ? [item.blockId] : []);
            var j;
            for (j = 0; j < ids.length; j += 1) {
                var id = String(ids[j] || '').trim();
                if (id && !seen[id]) {
                    seen[id] = 1;
                    out.push(id);
                }
            }
        }
        return out;
    }

    /** SVG page curl (top-right), scaled down from the lab dog-ear reference. */
    function bookmarkDogEarInnerHtml(uid) {
        var u = String(uid || 'bm').replace(/[^a-zA-Z0-9_-]/g, '');
        return '<span data-tsl-bookmark-dogear-under aria-hidden="true"></span>'
            + '<svg class="tsl-bookmark-dogear-svg" viewBox="330 0 190 160" preserveAspectRatio="xMaxYMin meet" aria-hidden="true" focusable="false">'
            + '<defs>'
            + '<clipPath id="' + u + '-page"><path d="M 330 0 H 520 V 160 H 330 Z"/></clipPath>'
            + '<clipPath id="' + u + '-flap"><path d="M 388 0 Q 470 46 520 132'
            + ' C 492 128 446 146 396 124 C 368 96 376 34 388 0 Z"/></clipPath>'
            + '<linearGradient id="' + u + '-flapg" gradientUnits="userSpaceOnUse" x1="462" y1="56" x2="392" y2="126">'
            + '<stop offset="0" stop-color="var(--tsl-dogear-flap-0)"/>'
            + '<stop offset="0.16" stop-color="var(--tsl-dogear-flap-1)"/>'
            + '<stop offset="0.55" stop-color="var(--tsl-dogear-flap-2)"/>'
            + '<stop offset="0.8" stop-color="var(--tsl-dogear-flap-3)"/>'
            + '<stop offset="1" stop-color="var(--tsl-dogear-flap-4)"/>'
            + '</linearGradient>'
            + '<filter id="' + u + '-bb" x="-60%" y="-60%" width="220%" height="220%">'
            + '<feGaussianBlur stdDeviation="5"/></filter>'
            + '<filter id="' + u + '-bm" x="-60%" y="-60%" width="220%" height="220%">'
            + '<feGaussianBlur stdDeviation="2.5"/></filter>'
            + '</defs>'
            + '<rect class="tsl-bookmark-dogear-paper" x="330" y="0" width="190" height="160"/>'
            + '<path class="tsl-bookmark-dogear-notch" d="M 388 0 Q 470 46 520 132 L 520 0 Z"/>'
            + '<g clip-path="url(#' + u + '-page)"><path class="tsl-bookmark-dogear-shadow" d="M 388 0 Q 470 46 520 132'
            + ' C 492 128 446 146 396 124 C 368 96 376 34 388 0 Z"'
            + ' filter="url(#' + u + '-bb)" transform="translate(5, 8)"/></g>'
            + '<path d="M 388 0 Q 470 46 520 132 C 492 128 446 146 396 124 C 368 96 376 34 388 0 Z"'
            + ' fill="url(#' + u + '-flapg)"/>'
            + '<g clip-path="url(#' + u + '-flap)"><path class="tsl-bookmark-dogear-crease" d="M 388 0 Q 470 46 520 132" fill="none"'
            + ' stroke-width="8" filter="url(#' + u + '-bm)"/></g>'
            + '<g clip-path="url(#' + u + '-flap)"><ellipse cx="452" cy="118" rx="48" ry="18"'
            + ' fill="rgba(255,255,255,.45)" filter="url(#' + u + '-bm)"/></g>'
            + '<path d="M 388 0 Q 470 46 520 132 C 492 128 446 146 396 124 C 368 96 376 34 388 0 Z"'
            + ' fill="none" stroke="rgba(255,253,245,.82)" stroke-width="0.9"/>'
            + '</svg>';
    }

    function bookmarkMarkerUsesIcon(root) {
        if (!root) {
            return true;
        }
        if (root.getAttribute('data-tsl-layout') === 'scroll') {
            return true;
        }
        if (root.getAttribute('data-tsl-compact-pager') === '1') {
            return true;
        }
        return false;
    }

    function bookmarkMarkIconInnerHtml() {
        return '<svg class="tsl-bookmark-mark-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"'
            + ' aria-hidden="true" focusable="false">'
            + '<path fill="currentColor" d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/>'
            + '</svg>';
    }

    /** Page curl (desktop pages) or bookmark icon (scroll / compact). Screen only. */
    function syncBookmarkDogEars(root, blockIds) {
        if (!root) {
            return;
        }
        Array.prototype.forEach.call(
            root.querySelectorAll('[data-tsl-bookmark-dogear], [data-tsl-bookmark-mark]'),
            function (ear) {
                if (ear.parentNode) {
                    ear.parentNode.removeChild(ear);
                }
            }
        );
        Array.prototype.forEach.call(root.querySelectorAll('.tsl-page[data-tsl-bookmark]'), function (page) {
            page.removeAttribute('data-tsl-bookmark');
        });
        if (!Array.isArray(blockIds) || !blockIds.length) {
            return;
        }
        var pagesDone = [];
        var i;
        for (i = 0; i < blockIds.length; i += 1) {
            var id = String(blockIds[i] || '').trim();
            if (!id) {
                continue;
            }
            var esc = id.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            var block = root.querySelector('[data-tsl-block-id="' + esc + '"]')
                || root.querySelector('[data-block-id="' + esc + '"]');
            if (!block) {
                continue;
            }
            var page = block.closest('.tsl-page');
            if (!page || page.hasAttribute('aria-hidden')) {
                continue;
            }
            var pi;
            var seen = false;
            for (pi = 0; pi < pagesDone.length; pi += 1) {
                if (pagesDone[pi] === page) {
                    seen = true;
                    break;
                }
            }
            if (seen) {
                continue;
            }
            pagesDone.push(page);
            page.setAttribute('data-tsl-bookmark', '1');
            if (bookmarkMarkerUsesIcon(root)) {
                var mark = document.createElement('span');
                mark.setAttribute('data-tsl-bookmark-mark', '');
                mark.setAttribute('aria-hidden', 'true');
                mark.innerHTML = bookmarkMarkIconInnerHtml();
                page.insertBefore(mark, page.firstChild);
            } else {
                var dogear = document.createElement('span');
                dogear.setAttribute('data-tsl-bookmark-dogear', '');
                dogear.setAttribute(
                    'data-tsl-bookmark-dogear-side',
                    page.getAttribute('data-tsl-side') === 'left' ? 'left' : 'right'
                );
                dogear.setAttribute('aria-hidden', 'true');
                var earId = 'bm' + (page.getAttribute('data-tsl-page-no') || String(pagesDone.length));
                dogear.innerHTML = bookmarkDogEarInnerHtml(earId);
                page.appendChild(dogear);
            }
        }
    }

    function findInDocumentAnchorTarget(hash, root) {
        var id = String(hash || '').replace(/^#/, '').trim();
        if (!id) {
            return null;
        }
        var scopes = root ? anchorSearchScopes(root) : [];
        var el;
        var i;
        var m;
        var escId = id.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

        for (i = 0; i < scopes.length; i += 1) {
            var idNodes = scopes[i].querySelectorAll('[id="' + escId + '"]');
            var n;
            for (n = 0; n < idNodes.length; n += 1) {
                el = pickAnchorElement(idNodes[n], root);
                if (el) {
                    return el;
                }
            }
        }

        if (id.indexOf('tsl-h-') !== 0 && id.indexOf('h-') === 0) {
            for (i = 0; i < scopes.length; i += 1) {
                el = scopes[i].querySelector('[id="tsl-' + escId + '"]');
                el = pickAnchorElement(el, root);
                if (el) {
                    return el;
                }
            }
        }

        m = id.match(/^tsl-h-(.+)$/);
        if (m) {
            for (i = 0; i < scopes.length; i += 1) {
                var blockNodes = scopes[i].querySelectorAll(
                    '[data-tsl-block-id="' + m[1] + '"], [data-block-id="' + m[1] + '"]'
                );
                var b;
                for (b = 0; b < blockNodes.length; b += 1) {
                    el = pickAnchorElement(blockNodes[b], root);
                    if (el) {
                        return el;
                    }
                }
            }
        }

        m = id.match(/^h-(.+)$/);
        if (m) {
            for (i = 0; i < scopes.length; i += 1) {
                el = scopes[i].querySelector(
                    '[data-tsl-block-id="' + m[1] + '"], [data-block-id="' + m[1] + '"]'
                );
                el = pickAnchorElement(el, root);
                if (el) {
                    return el;
                }
                el = scopes[i].querySelector('[id="h-' + m[1] + '"]');
                el = pickAnchorElement(el, root);
                if (el) {
                    return el;
                }
            }
        }

        if (!root) {
            el = document.getElementById(id);
            return pickAnchorElement(el, null);
        }

        el = document.getElementById(id);
        return pickAnchorElement(el, root);
    }

    function resolveTslPagerRoot(scope, target) {
        if (scope && typeof scope._tslPagerGoToElement === 'function') {
            return scope;
        }
        if (target && target.closest) {
            var fromTarget = target.closest('.tsl-root');
            if (fromTarget && typeof fromTarget._tslPagerGoToElement === 'function') {
                return fromTarget;
            }
        }
        if (scope && scope.querySelector) {
            var nested = scope.querySelector('.tsl-root');
            if (nested && typeof nested._tslPagerGoToElement === 'function') {
                return nested;
            }
        }
        return scope;
    }

    /** Nearest scrollable ancestor used for lean / scroll reading (lab stage, reader page). */
    function tslReadingScrollContainer(fromEl) {
        if (fromEl && fromEl.closest) {
            var labStage = fromEl.closest('.tsl-lab-stage');
            if (labStage && (labStage.getAttribute('data-tsl-lab-scroll') === '1'
                || labStage.querySelector('.document-tsl[data-tsl-layout="scroll"]'))) {
                return labStage;
            }
            var readerPage = fromEl.closest('[data-reader-page]');
            if (readerPage) {
                return readerPage;
            }
        }
        var node = fromEl && fromEl.parentElement;
        while (node && node !== document.documentElement) {
            try {
                var style = window.getComputedStyle(node);
                var oy = style.overflowY;
                if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay')
                    && node.scrollHeight > node.clientHeight + 2) {
                    return node;
                }
            } catch (e) { /* ignore */ }
            node = node.parentElement;
        }
        var stage = document.querySelector('.tsl-lab-stage[data-tsl-lab-scroll="1"]');
        if (stage) {
            return stage;
        }
        return document.querySelector('[data-reader-page]') || null;
    }

    function scrollTslElementIntoView(el, opts) {
        opts = opts || {};
        if (!el) {
            return false;
        }
        var behavior = opts.behavior === 'auto' ? 'auto' : 'smooth';
        var pad = typeof opts.offset === 'number' ? opts.offset : 48;
        var center = opts.block === 'center';
        var scroller = tslReadingScrollContainer(el);
        if (scroller) {
            var sr = scroller.getBoundingClientRect();
            var er = el.getBoundingClientRect();
            var delta = er.top - sr.top;
            if (center) {
                delta -= (sr.height - er.height) / 2;
            } else {
                delta -= pad;
            }
            scroller.scrollTo({
                top: Math.max(0, scroller.scrollTop + delta),
                behavior: behavior
            });
            return true;
        }
        el.scrollIntoView({ behavior: behavior, block: center ? 'center' : 'start' });
        return true;
    }

    function effectiveTslNavLayout(navRoot, target) {
        if (target && target.closest) {
            if (target.closest('.tsl-pages, .tsl-pager-viewport')) {
                return 'pages';
            }
            if (target.closest('.studio-lean-tsl, .document-tsl[data-tsl-layout="scroll"]')) {
                return 'scroll';
            }
        }
        var layout = navRoot && navRoot.getAttribute && navRoot.getAttribute('data-tsl-layout');
        if (layout === 'scroll' || layout === 'pages') {
            return layout;
        }
        var host = navRoot && navRoot.closest
            && navRoot.closest('[data-tsl-mount], [data-reader-article], .document-tsl');
        if (host && host.getAttribute('data-tsl-layout') === 'scroll') {
            return 'scroll';
        }
        return getTslLayout();
    }

    function navigateToInDocumentAnchor(target, root, opts) {
        if (!target) {
            return false;
        }
        opts = opts || {};
        var animate = opts.animate !== false;
        var navRoot = resolveTslPagerRoot(root, target);
        if (!navRoot) {
            navRoot = target.closest('.tsl-root, .studio-lean-tsl, .document-tsl') || target;
        }
        var layout = effectiveTslNavLayout(navRoot, target);
        var pagerRoot = resolveTslPagerRoot(navRoot, target);
        if (layout === 'pages' && pagerRoot && typeof pagerRoot._tslPagerGoToElement === 'function'
            && target.closest && target.closest('.tsl-pages')) {
            var ok = pagerRoot._tslPagerGoToElement(target, animate ? { animate: true } : { animate: false });
            if (ok && target.id && history.replaceState) {
                history.replaceState(null, '', '#' + target.id);
            }
            return ok;
        }
        scrollTslElementIntoView(target, { behavior: 'smooth' });
        if (target.id && history.replaceState) {
            history.replaceState(null, '', '#' + target.id);
        }
        return true;
    }

    function navigateTslDocumentHash(hash, scope, opts) {
        opts = opts || {};
        if (opts.animate === undefined) {
            opts.animate = false;
        }
        var host = scope || document;
        var roots = [];
        if (host.classList && host.classList.contains('tsl-root')) {
            roots.push(host);
        }
        if (host.querySelectorAll) {
            host.querySelectorAll('.tsl-root').forEach(function (r) {
                if (roots.indexOf(r) < 0) {
                    roots.push(r);
                }
            });
        }
        var i;
        var target;
        for (i = 0; i < roots.length; i += 1) {
            target = findInDocumentAnchorTarget(hash, roots[i]);
            if (target && navigateToInDocumentAnchor(target, roots[i], opts)) {
                return true;
            }
        }
        for (i = 0; i < roots.length; i += 1) {
            if (typeof roots[i]._tslShowHash === 'function' && roots[i]._tslShowHash(hash)) {
                target = findInDocumentAnchorTarget(hash, roots[i]);
                if (target) {
                    navigateToInDocumentAnchor(target, roots[i], opts);
                }
                return true;
            }
        }
        if (typeof host._tslGoToDocumentHash === 'function') {
            return host._tslGoToDocumentHash(hash);
        }
        target = findInDocumentAnchorTarget(hash, host);
        if (target) {
            return navigateToInDocumentAnchor(target, host, opts);
        }
        return false;
    }

    function tslExpandCodePlainText(pre) {
        if (!pre) {
            return '';
        }
        var code = pre.querySelector('code');
        return codePlainText(code ? code.textContent : pre.textContent);
    }

    function copyPlainTextToClipboard(text, feedbackBtn) {
        var msg = 'Copy code to clipboard';
        function markCopied() {
            if (!feedbackBtn) {
                return;
            }
            feedbackBtn.classList.add('is-copied');
            feedbackBtn.setAttribute('aria-label', 'Copied');
            window.setTimeout(function () {
                feedbackBtn.classList.remove('is-copied');
                feedbackBtn.setAttribute('aria-label', msg);
            }, 2000);
        }
        function fallbackCopy() {
            try {
                var ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', 'readonly');
                ta.style.position = 'fixed';
                ta.style.left = '-9999px';
                document.body.appendChild(ta);
                ta.select();
                var ok = document.execCommand('copy');
                document.body.removeChild(ta);
                if (ok) {
                    markCopied();
                }
            } catch (err) {
                /* ignore */
            }
        }
        if (!text) {
            return;
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy);
            return;
        }
        fallbackCopy();
    }

    function tslExpandContentScope(host) {
        if (!host) {
            return null;
        }
        return host.querySelector('.studio-lean-tsl')
            || (host.classList && host.classList.contains('tsl-root') ? host : null)
            || host;
    }

    function tslExpandRestampForHost(host) {
        if (!host || !host.querySelectorAll) {
            return;
        }
        stampTslExpandTargets(host);
        var shell = host.closest && host.closest('.document-tsl');
        if (shell && shell !== host) {
            stampTslExpandTargets(shell);
        }
        var lean = host.querySelector('.studio-lean-tsl');
        if (lean) {
            stampTslExpandTargets(lean);
        }
        var pages = host.querySelector('.tsl-pages');
        if (pages) {
            stampTslExpandTargets(pages);
        }
    }

    function stampTslExpandTargets(root) {
        if (!root || !root.querySelectorAll) {
            return;
        }
        root.querySelectorAll(
            'figure.tsl-block--image img, figure.studio-lean-figure img,'
            + 'figure.studio-lean-front-cover img, figure.studio-lean-back-cover img,'
            + 'figure.studio-lean-colophon img'
        ).forEach(function (img) {
            var fig = img.closest('figure');
            if (!fig || !img.src) {
                return;
            }
            /* Paginated book covers use flip chrome; scroll lean covers are previewed like images. */
            if (fig.classList.contains('tsl-block--front-cover')
                || fig.classList.contains('tsl-block--back-cover')) {
                return;
            }
            img.setAttribute('data-tsl-expand-image', '1');
            img.setAttribute('tabindex', '0');
            img.setAttribute('role', 'button');
            var label = (fig.querySelector('figcaption') && fig.querySelector('figcaption').textContent) || img.alt || '';
            img.setAttribute('aria-label', label ? 'Expand image: ' + label.trim() : 'Expand image');
        });
        root.querySelectorAll('table.tsl-block--table, table.studio-lean-table').forEach(function (table) {
            table.setAttribute('data-tsl-expand-table', '1');
            table.setAttribute('tabindex', '0');
            table.setAttribute('role', 'button');
            table.setAttribute('aria-label', 'Expand table');
        });
        root.querySelectorAll('pre.tsl-block--code, pre.studio-lean-code').forEach(function (pre) {
            pre.setAttribute('data-tsl-expand-code', '1');
            pre.setAttribute('tabindex', '0');
            pre.setAttribute('role', 'button');
            var fig = pre.closest('figure');
            var cap = fig && fig.querySelector('figcaption');
            var label = cap && cap.textContent ? cap.textContent.trim() : '';
            pre.setAttribute('aria-label', label ? 'Expand code: ' + label : 'Expand code block');
        });
        root.querySelectorAll('.studio-lean-comic-panel').forEach(function (panel, idx) {
            panel.setAttribute('data-tsl-expand-comic-panel', '1');
            panel.setAttribute('tabindex', '0');
            panel.setAttribute('role', 'button');
            if (!panel.getAttribute('data-tsl-comic-panel-id')) {
                panel.setAttribute('data-tsl-comic-panel-id', 'panel-' + (idx + 1));
            }
            panel.setAttribute('aria-label', 'Expand comic panel');
        });
    }

    function comicPanelStyleFractions(panelEl) {
        var st = panelEl.getAttribute('style') || '';
        function read(prop) {
            var re = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([\\d.]+)%');
            var m = st.match(re);
            return m ? parseFloat(m[1]) / 100 : 0;
        }
        var w = read('width');
        var h = read('height');
        if (w < 0.001) {
            w = 0.25;
        }
        if (h < 0.001) {
            h = 0.25;
        }
        return { x: read('left'), y: read('top'), w: w, h: h };
    }

    function comicPageTrimAspect(comicPage) {
        if (!comicPage) {
            return 2 / 3;
        }
        var st = comicPage.getAttribute('style') || '';
        var m = st.match(/--comic-aspect:\s*([\d.]+)\s*\/\s*([\d.]+)/);
        if (m) {
            var pw = parseFloat(m[1]);
            var ph = parseFloat(m[2]);
            if (pw > 0 && ph > 0) {
                return pw / ph;
            }
        }
        return 2 / 3;
    }

    function comicPanelContainsPoint(panelFrac, px, py) {
        return px >= panelFrac.x && px <= panelFrac.x + panelFrac.w
            && py >= panelFrac.y && py <= panelFrac.y + panelFrac.h;
    }

    function resolveComicExpandPanel(target) {
        if (!target || !target.closest) {
            return null;
        }
        var panel = target.closest('[data-tsl-expand-comic-panel]');
        if (panel) {
            return panel;
        }
        var overlay = target.closest('.studio-lean-comic-overlay');
        if (!overlay) {
            return null;
        }
        var page = overlay.closest('.studio-lean-comic-page, .tsl-block--comic-page');
        if (!page) {
            return null;
        }
        var center = comicPanelStyleFractions(overlay);
        var cx = center.x + center.w / 2;
        var cy = center.y + center.h / 2;
        var panels = page.querySelectorAll('.studio-lean-comic-panel');
        var best = null;
        var bestArea = Infinity;
        var i;
        for (i = 0; i < panels.length; i += 1) {
            var pf = comicPanelStyleFractions(panels[i]);
            if (!comicPanelContainsPoint(pf, cx, cy)) {
                continue;
            }
            var area = pf.w * pf.h;
            if (area < bestArea) {
                bestArea = area;
                best = panels[i];
            }
        }
        return best;
    }

    function ensureTslExpandOverlay(root) {
        if (!root) {
            return null;
        }
        var hostEarly = root.closest('.tsl-root') || root.closest('.document-tsl') || root;
        if (hostEarly._tslExpandOvl) {
            return hostEarly._tslExpandOvl;
        }
        if (root._tslExpandOvl) {
            return root._tslExpandOvl;
        }
        var shell = document.createElement('div');
        shell.className = 'tsl-expand';
        shell.setAttribute('data-tsl-expand', '');
        shell.hidden = true;
        shell.setAttribute('role', 'dialog');
        shell.setAttribute('aria-modal', 'true');
        shell.setAttribute('aria-label', 'Expanded view');
        shell.setAttribute('aria-hidden', 'true');

        var backdrop = document.createElement('div');
        backdrop.className = 'tsl-expand-backdrop';
        backdrop.setAttribute('data-tsl-expand-close', '1');

        var panel = document.createElement('div');
        panel.className = 'tsl-expand-panel';

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'tsl-expand-close';
        closeBtn.setAttribute('data-tsl-expand-close', '1');
        closeBtn.setAttribute('aria-label', 'Close');
        closeBtn.textContent = '\u00d7';

        var toolbar = document.createElement('div');
        toolbar.className = 'tsl-expand-toolbar';
        toolbar.hidden = true;
        toolbar.setAttribute('data-tsl-expand-toolbar', '');
        ['out', 'reset', 'in'].forEach(function (kind) {
            var zb = document.createElement('button');
            zb.type = 'button';
            zb.className = 'tsl-expand-zoom';
            zb.setAttribute('data-tsl-expand-zoom', kind);
            zb.textContent = kind === 'in' ? '+' : (kind === 'out' ? '\u2212' : '1\u00d7');
            if (kind === 'in') {
                zb.setAttribute('aria-label', 'Zoom in');
            } else if (kind === 'out') {
                zb.setAttribute('aria-label', 'Zoom out');
            } else {
                zb.setAttribute('aria-label', 'Reset zoom');
            }
            toolbar.appendChild(zb);
        });

        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'tsl-expand-zoom tsl-expand-copy';
        copyBtn.setAttribute('data-tsl-expand-copy', '1');
        copyBtn.setAttribute('aria-label', 'Copy code to clipboard');
        copyBtn.hidden = true;
        var copyIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        copyIcon.setAttribute('class', 'tsl-expand-copy-icon');
        copyIcon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        copyIcon.setAttribute('viewBox', '0 0 24 24');
        copyIcon.setAttribute('aria-hidden', 'true');
        copyIcon.setAttribute('focusable', 'false');
        var copyPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        copyPath.setAttribute('fill', 'currentColor');
        copyPath.setAttribute('d', 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 18H8V7h11v16z');
        copyIcon.appendChild(copyPath);
        copyBtn.appendChild(copyIcon);
        toolbar.appendChild(copyBtn);

        var body = document.createElement('div');
        body.className = 'tsl-expand-body';
        body.setAttribute('data-tsl-expand-body', '');

        var caption = document.createElement('div');
        caption.className = 'tsl-expand-caption';
        caption.setAttribute('data-tsl-expand-caption', '');
        caption.hidden = true;

        var hint = document.createElement('p');
        hint.className = 'tsl-expand-hint';
        hint.setAttribute('data-tsl-expand-hint', '');
        hint.hidden = true;
        hint.textContent = 'Click a column to focus it.';

        panel.appendChild(closeBtn);
        panel.appendChild(toolbar);
        panel.appendChild(body);
        panel.appendChild(caption);
        panel.appendChild(hint);
        shell.appendChild(backdrop);
        shell.appendChild(panel);

        var host = root.closest('.tsl-root') || root.closest('.document-tsl') || root;
        host.appendChild(shell);

        var ovl = {
            el: shell,
            host: host,
            bodyEl: body,
            captionEl: caption,
            toolbar: toolbar,
            copyBtn: copyBtn,
            hintEl: hint,
            closeBtn: closeBtn,
            open: false,
            mode: null,
            codePlainText: null,
            previousFocus: null,
            scale: 1,
            panX: 0,
            panY: 0,
            tableScale: 1,
            tableBaseFontPx: null,
            imageEl: null,
            imagePan: null,
            tableEl: null,
            tableScroll: null,
            onKeydown: null,
            unbindImageGestures: null,
            unbindTableGestures: null
        };
        root._tslExpandOvl = ovl;
        host._tslExpandOvl = ovl;
        return ovl;
    }

    function applyTslExpandTableScale(ovl) {
        if (!ovl || !ovl.tableEl) {
            return;
        }
        var scale = ovl.tableScale || 1;
        if (!ovl.tableBaseFontPx) {
            var computed = window.getComputedStyle(ovl.tableEl).fontSize;
            ovl.tableBaseFontPx = parseFloat(computed) || 16;
        }
        if (scale === 1) {
            ovl.tableEl.style.fontSize = '';
        } else {
            ovl.tableEl.style.fontSize = (ovl.tableBaseFontPx * scale) + 'px';
        }
    }

    function resetTslExpandZoom(ovl) {
        if (!ovl || !ovl.open) {
            return;
        }
        if (ovl.mode === 'image' || ovl.mode === 'comic-panel') {
            ovl.scale = 1;
            ovl.panX = 0;
            ovl.panY = 0;
            applyTslExpandImageTransform(ovl);
            if (ovl.imagePan) {
                ovl.imagePan.scrollLeft = 0;
                ovl.imagePan.scrollTop = 0;
            }
            return;
        }
        if (ovl.mode === 'table' && ovl.tableEl) {
            ovl.tableScale = 1;
            ovl.tableBaseFontPx = null;
            ovl.tableEl.style.fontSize = '';
            applyTslExpandTableScale(ovl);
            if (ovl.tableScroll) {
                ovl.tableScroll.scrollLeft = 0;
                ovl.tableScroll.scrollTop = 0;
            }
        }
    }

    function setTslExpandToolbarMode(ovl, mode) {
        if (!ovl || !ovl.toolbar) {
            return;
        }
        if (ovl.el) {
            if (mode) {
                ovl.el.setAttribute('data-tsl-expand-mode', mode);
            } else {
                ovl.el.removeAttribute('data-tsl-expand-mode');
            }
        }
        var zoomBtns = ovl.toolbar.querySelectorAll('[data-tsl-expand-zoom]');
        Array.prototype.forEach.call(zoomBtns, function (btn) {
            btn.hidden = mode !== 'image' && mode !== 'table';
        });
        ovl.toolbar.hidden = mode !== 'image' && mode !== 'table' && mode !== 'code';
        if (ovl.copyBtn) {
            ovl.copyBtn.hidden = mode !== 'code';
        }
    }

    function applyTslExpandImageTransform(ovl) {
        if (!ovl || !ovl.imageEl) {
            return;
        }
        ovl.imageEl.style.transform = 'translate(' + ovl.panX + 'px, ' + ovl.panY + 'px) scale(' + ovl.scale + ')';
    }

    function unbindTslExpandImageGestures(ovl) {
        if (ovl && typeof ovl.unbindImageGestures === 'function') {
            ovl.unbindImageGestures();
            ovl.unbindImageGestures = null;
        }
    }

    function unbindTslExpandTableGestures(ovl) {
        if (ovl && typeof ovl.unbindTableGestures === 'function') {
            ovl.unbindTableGestures();
            ovl.unbindTableGestures = null;
        }
    }

    function bindTslExpandTableGestures(ovl) {
        unbindTslExpandTableGestures(ovl);
        if (!ovl || !ovl.tableScroll) {
            return;
        }
        var scroll = ovl.tableScroll;
        function onWheel(e) {
            if (!ovl.open || ovl.mode !== 'table') {
                return;
            }
            e.preventDefault();
            var factor = e.deltaY < 0 ? 1.08 : 0.92;
            ovl.tableScale = Math.min(2.5, Math.max(0.65, (ovl.tableScale || 1) * factor));
            applyTslExpandTableScale(ovl);
        }
        scroll.addEventListener('wheel', onWheel, { passive: false });
        ovl.unbindTableGestures = function () {
            scroll.removeEventListener('wheel', onWheel);
        };
    }

    function bindTslExpandImageGestures(ovl) {
        unbindTslExpandImageGestures(ovl);
        if (!ovl || !ovl.imagePan || !ovl.imageEl) {
            return;
        }
        var pan = ovl.imagePan;
        var dragging = false;
        var lastX = 0;
        var lastY = 0;

        function onWheel(e) {
            e.preventDefault();
            var factor = e.deltaY < 0 ? 1.12 : 0.9;
            ovl.scale = Math.min(4, Math.max(1, ovl.scale * factor));
            if (ovl.scale === 1) {
                ovl.panX = 0;
                ovl.panY = 0;
            }
            applyTslExpandImageTransform(ovl);
        }

        function onPointerDown(e) {
            if (ovl.scale <= 1) {
                return;
            }
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            if (pan.setPointerCapture) {
                pan.setPointerCapture(e.pointerId);
            }
        }

        function onPointerMove(e) {
            if (!dragging) {
                return;
            }
            ovl.panX += e.clientX - lastX;
            ovl.panY += e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            applyTslExpandImageTransform(ovl);
        }

        function onPointerUp() {
            dragging = false;
        }

        pan.addEventListener('wheel', onWheel, { passive: false });
        pan.addEventListener('pointerdown', onPointerDown);
        pan.addEventListener('pointermove', onPointerMove);
        pan.addEventListener('pointerup', onPointerUp);
        pan.addEventListener('pointercancel', onPointerUp);

        ovl.unbindImageGestures = function () {
            pan.removeEventListener('wheel', onWheel);
            pan.removeEventListener('pointerdown', onPointerDown);
            pan.removeEventListener('pointermove', onPointerMove);
            pan.removeEventListener('pointerup', onPointerUp);
            pan.removeEventListener('pointercancel', onPointerUp);
        };
    }

    function clearTslExpandTableFocus(table) {
        if (!table) {
            return;
        }
        table.removeAttribute('data-tsl-focus-col');
        table.querySelectorAll('colgroup col').forEach(function (col) {
            col.style.width = '';
        });
        table.querySelectorAll('.tsl-expand-col-focus').forEach(function (cell) {
            cell.classList.remove('tsl-expand-col-focus');
        });
    }

    function applyTslExpandTableFocusCol(table, colIdx) {
        if (!table || colIdx == null || colIdx < 0) {
            return;
        }
        var firstRow = table.querySelector('tr');
        if (!firstRow) {
            return;
        }
        var colCount = firstRow.cells.length;
        if (!colCount) {
            return;
        }
        table.setAttribute('data-tsl-focus-col', String(colIdx + 1));
        var focusPct = Math.min(72, Math.max(36, (100 / colCount) * 2.2));
        var otherPct = colCount > 1 ? (100 - focusPct) / (colCount - 1) : 100;
        var cg = table.querySelector('colgroup');
        if (!cg) {
            cg = document.createElement('colgroup');
            var ci;
            for (ci = 0; ci < colCount; ci += 1) {
                cg.appendChild(document.createElement('col'));
            }
            table.insertBefore(cg, table.firstChild);
        }
        var cols = cg.querySelectorAll('col');
        var i;
        for (i = 0; i < cols.length; i += 1) {
            cols[i].style.width = (i === colIdx ? focusPct : otherPct) + '%';
        }
        table.querySelectorAll('tr').forEach(function (tr) {
            Array.prototype.forEach.call(tr.cells, function (cell, idx) {
                cell.classList.toggle('tsl-expand-col-focus', idx === colIdx);
            });
        });
    }

    function mergeTablePartsForExpand(root, sourceTable) {
        var blockId = sourceTable.getAttribute('data-tsl-block-id');
        var tables = [sourceTable];
        if (blockId) {
            tables = Array.prototype.slice.call(root.querySelectorAll(
                'table[data-tsl-block-id="' + blockId + '"]'
            ));
            tables.sort(function (a, b) {
                var pos = a.compareDocumentPosition(b);
                if (pos & Node.DOCUMENT_POSITION_FOLLOWING) {
                    return -1;
                }
                if (pos & Node.DOCUMENT_POSITION_PRECEDING) {
                    return 1;
                }
                return 0;
            });
        }
        var out = document.createElement('table');
        out.className = 'tsl-block tsl-block--table tsl-expand-table-inner';
        var cg0 = tables[0].querySelector('colgroup');
        if (cg0) {
            out.appendChild(cg0.cloneNode(true));
        }
        tables.forEach(function (tbl) {
            tbl.querySelectorAll('tr').forEach(function (tr) {
                out.appendChild(tr.cloneNode(true));
            });
        });
        return out;
    }

    function blurTslExpandFocusedDescendant(ovl) {
        if (!ovl || !ovl.el || typeof document === 'undefined') {
            return;
        }
        var active = document.activeElement;
        if (active && ovl.el.contains(active) && typeof active.blur === 'function') {
            active.blur();
        }
    }

    function restoreTslExpandPreviousFocus(ovl) {
        if (!ovl) {
            return;
        }
        blurTslExpandFocusedDescendant(ovl);
        var prev = ovl.previousFocus;
        ovl.previousFocus = null;
        if (prev && typeof prev.focus === 'function') {
            try {
                if (prev.isConnected !== false && document.contains(prev)) {
                    prev.focus({ preventScroll: true });
                    return;
                }
            } catch (err) { /* ignore */ }
        }
        if (typeof document !== 'undefined' && document.activeElement && ovl.el.contains(document.activeElement)) {
            blurTslExpandFocusedDescendant(ovl);
        }
    }

    function closeTslExpand(ovl) {
        if (!ovl || !ovl.open) {
            return;
        }
        ovl.open = false;
        ovl.mode = null;
        unbindTslExpandImageGestures(ovl);
        unbindTslExpandTableGestures(ovl);
        if (ovl.onKeydown) {
            document.removeEventListener('keydown', ovl.onKeydown);
            ovl.onKeydown = null;
        }
        ovl.bodyEl.innerHTML = '';
        ovl.captionEl.innerHTML = '';
        ovl.captionEl.hidden = true;
        setTslExpandToolbarMode(ovl, null);
        ovl.hintEl.hidden = true;
        ovl.codePlainText = null;
        ovl.imageEl = null;
        ovl.imagePan = null;
        if (ovl.tableEl) {
            clearTslExpandTableFocus(ovl.tableEl);
        }
        ovl.tableEl = null;
        ovl.tableScroll = null;
        ovl.tableScale = 1;
        ovl.tableBaseFontPx = null;
        ovl.scale = 1;
        ovl.panX = 0;
        ovl.panY = 0;
        restoreTslExpandPreviousFocus(ovl);
        ovl.el.hidden = true;
        ovl.el.setAttribute('aria-hidden', 'true');
    }

    function closeAllTslExpandOverlays() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return;
        }
        document.querySelectorAll('.document-tsl, .tsl-root').forEach(function (host) {
            var ovl = host._tslExpandOvl;
            if (ovl && ovl.open) {
                closeTslExpand(ovl);
            }
        });
    }

    function openTslExpandComicPanel(ovl, panelEl) {
        if (!ovl || !panelEl) {
            return;
        }
        var comicPage = panelEl.closest('.studio-lean-comic-page, .tsl-block--comic-page');
        if (!comicPage) {
            return;
        }
        closeTslExpand(ovl);
        ovl.open = true;
        ovl.mode = 'comic-panel';
        ovl.previousFocus = document.activeElement;
        var frac = comicPanelStyleFractions(panelEl);
        var pageAspect = comicPageTrimAspect(comicPage);
        ovl.captionEl.hidden = true;
        ovl.hintEl.hidden = true;
        setTslExpandToolbarMode(ovl, 'image');

        var pan = document.createElement('div');
        pan.className = 'tsl-expand-pan';
        pan.setAttribute('data-tsl-expand-pan', '');
        var view = document.createElement('div');
        view.className = 'tsl-expand-comic-panel-view';
        view.style.setProperty('--comic-panel-x', String(frac.x));
        view.style.setProperty('--comic-panel-y', String(frac.y));
        view.style.setProperty('--comic-panel-w', String(frac.w));
        view.style.setProperty('--comic-panel-h', String(frac.h));
        view.style.aspectRatio = String((frac.w / frac.h) * pageAspect);

        var stage = document.createElement('div');
        stage.className = 'tsl-expand-comic-panel-stage studio-lean-comic-page';
        if (comicPage.classList.contains('tsl-block--comic-page')) {
            stage.classList.add('tsl-block--comic-page');
        }
        var comicStyle = comicPage.getAttribute('style');
        if (comicStyle) {
            stage.setAttribute('style', comicStyle);
        }
        stage.innerHTML = comicPage.innerHTML;

        view.appendChild(stage);
        pan.appendChild(view);
        ovl.bodyEl.appendChild(pan);
        ovl.imagePan = pan;
        ovl.imageEl = view;
        ovl.scale = 1;
        ovl.panX = 0;
        ovl.panY = 0;
        applyTslExpandImageTransform(ovl);
        bindTslExpandImageGestures(ovl);

        ovl.el.hidden = false;
        ovl.el.setAttribute('aria-hidden', 'false');
        ovl.el.setAttribute('aria-label', 'Comic panel preview');
        ovl.onKeydown = function (e) {
            if (e.key === 'Escape') {
                closeTslExpand(ovl);
            }
        };
        document.addEventListener('keydown', ovl.onKeydown);
        ovl.closeBtn.focus();
    }

    function openTslExpandImage(ovl, fig) {
        if (!ovl || !fig) {
            return;
        }
        var img0 = fig.querySelector('img');
        if (!img0 || !img0.src) {
            return;
        }
        closeTslExpand(ovl);
        ovl.open = true;
        ovl.mode = 'image';
        ovl.previousFocus = document.activeElement;
        var cap = fig.querySelector('figcaption');
        if (cap && cap.textContent.trim() !== '') {
            ovl.captionEl.innerHTML = cap.innerHTML;
            ovl.captionEl.hidden = false;
        } else {
            ovl.captionEl.hidden = true;
        }
        ovl.hintEl.hidden = true;
        setTslExpandToolbarMode(ovl, 'image');

        var pan = document.createElement('div');
        pan.className = 'tsl-expand-pan';
        pan.setAttribute('data-tsl-expand-pan', '');
        var img = document.createElement('img');
        img.src = img0.src;
        img.alt = img0.alt || '';
        img.className = 'tsl-expand-image';
        img.draggable = false;
        pan.appendChild(img);
        ovl.bodyEl.appendChild(pan);
        ovl.imagePan = pan;
        ovl.imageEl = img;
        ovl.scale = 1;
        ovl.panX = 0;
        ovl.panY = 0;
        applyTslExpandImageTransform(ovl);
        bindTslExpandImageGestures(ovl);

        ovl.el.hidden = false;
        ovl.el.setAttribute('aria-hidden', 'false');
        ovl.onKeydown = function (e) {
            if (e.key === 'Escape') {
                closeTslExpand(ovl);
            }
        };
        document.addEventListener('keydown', ovl.onKeydown);
        ovl.closeBtn.focus();
    }

    function openTslExpandTable(root, ovl, sourceTable) {
        if (!root || !ovl || !sourceTable) {
            return;
        }
        closeTslExpand(ovl);
        ovl.open = true;
        ovl.mode = 'table';
        ovl.previousFocus = document.activeElement;
        ovl.captionEl.hidden = true;
        setTslExpandToolbarMode(ovl, 'table');
        ovl.hintEl.hidden = false;

        var scroll = document.createElement('div');
        scroll.className = 'tsl-expand-table-scroll';
        scroll.setAttribute('data-tsl-expand-table-scroll', '');
        var table = mergeTablePartsForExpand(root, sourceTable);
        scroll.appendChild(table);
        ovl.bodyEl.appendChild(scroll);
        ovl.tableEl = table;
        ovl.tableScroll = scroll;
        ovl.tableScale = 1;
        ovl.tableBaseFontPx = null;
        applyTslExpandTableScale(ovl);
        bindTslExpandTableGestures(ovl);

        ovl.el.hidden = false;
        ovl.el.setAttribute('aria-hidden', 'false');
        ovl.onKeydown = function (e) {
            if (e.key === 'Escape') {
                closeTslExpand(ovl);
            }
        };
        document.addEventListener('keydown', ovl.onKeydown);
        ovl.closeBtn.focus();
    }

    function openTslExpandCode(ovl, sourcePre) {
        if (!ovl || !sourcePre) {
            return;
        }
        var plain = tslExpandCodePlainText(sourcePre);
        if (plain === '') {
            return;
        }
        closeTslExpand(ovl);
        ovl.open = true;
        ovl.mode = 'code';
        ovl.previousFocus = document.activeElement;
        ovl.codePlainText = plain;
        setTslExpandToolbarMode(ovl, 'code');
        ovl.hintEl.hidden = true;
        var fig = sourcePre.closest('figure');
        var cap = fig && fig.querySelector('figcaption');
        if (cap && cap.textContent.trim() !== '') {
            ovl.captionEl.textContent = cap.textContent.trim();
            ovl.captionEl.hidden = false;
        } else {
            ovl.captionEl.hidden = true;
        }

        var scroll = document.createElement('div');
        scroll.className = 'tsl-expand-code-scroll';
        scroll.setAttribute('data-tsl-expand-code-scroll', '');
        var pre = document.createElement('pre');
        pre.className = 'tsl-expand-code-inner tsl-block tsl-block--code studio-lean-code';
        var code = document.createElement('code');
        code.textContent = plain;
        pre.appendChild(code);
        scroll.appendChild(pre);
        ovl.bodyEl.appendChild(scroll);

        ovl.el.hidden = false;
        ovl.el.setAttribute('aria-hidden', 'false');
        ovl.el.setAttribute('aria-label', cap && cap.textContent.trim()
            ? 'Code preview: ' + cap.textContent.trim()
            : 'Code preview');
        ovl.onKeydown = function (e) {
            if (e.key === 'Escape') {
                closeTslExpand(ovl);
            }
        };
        document.addEventListener('keydown', ovl.onKeydown);
        ovl.copyBtn.focus();
    }

    function bindTslExpandOverlays(root) {
        if (!root) {
            return;
        }
        stampTslExpandTargets(root);
        var shell = root.closest('.document-tsl');
        if (shell && shell !== root) {
            stampTslExpandTargets(shell);
        }
        var ovl = ensureTslExpandOverlay(root);
        if (!ovl) {
            return;
        }
        var host = ovl.host;
        host._tslExpandRestamp = function () {
            tslExpandRestampForHost(host);
        };

        if (!host._tslExpandAdjustZoom) {
            host._tslExpandAdjustZoom = function (factor) {
                var live = host._tslExpandOvl;
                if (!live || !live.open) {
                    return;
                }
                if (factor === 1 || factor === 'reset') {
                    resetTslExpandZoom(live);
                    return;
                }
                if (live.mode === 'image' || live.mode === 'comic-panel') {
                    live.scale = Math.min(4, Math.max(1, live.scale * factor));
                    applyTslExpandImageTransform(live);
                    return;
                }
                if (live.mode === 'table' && live.tableEl) {
                    live.tableScale = Math.min(2.5, Math.max(0.65, (live.tableScale || 1) * factor));
                    applyTslExpandTableScale(live);
                }
            };
        }
        ovl.adjustZoom = host._tslExpandAdjustZoom;

        function handleTslExpandOverlayClick(e) {
            if (e.target.closest('[data-tsl-expand-close]')) {
                e.preventDefault();
                closeTslExpand(ovl);
                return;
            }
            if (ovl.open && e.target.classList.contains('tsl-expand-backdrop')) {
                e.preventDefault();
                closeTslExpand(ovl);
                return;
            }
            var zoomBtn = e.target.closest('[data-tsl-expand-zoom]');
            if (zoomBtn && ovl.open && (ovl.mode === 'image' || ovl.mode === 'table' || ovl.mode === 'comic-panel')) {
                e.preventDefault();
                var kind = zoomBtn.getAttribute('data-tsl-expand-zoom');
                if (kind === 'in') {
                    ovl.adjustZoom(1.25);
                } else if (kind === 'out') {
                    ovl.adjustZoom(0.8);
                } else if (kind === 'reset') {
                    resetTslExpandZoom(ovl);
                }
                return;
            }
            var copyHit = e.target.closest('[data-tsl-expand-copy]');
            if (copyHit && ovl.open && ovl.mode === 'code' && ovl.codePlainText) {
                e.preventDefault();
                copyPlainTextToClipboard(ovl.codePlainText, copyHit);
                return;
            }
            var colHit = e.target.closest('.tsl-expand table th, .tsl-expand table td');
            if (colHit && ovl.open && ovl.mode === 'table') {
                e.preventDefault();
                e.stopPropagation();
                applyTslExpandTableFocusCol(ovl.tableEl, colHit.cellIndex);
            }
        }

        if (!ovl.el._tslExpandPanelBound) {
            ovl.el._tslExpandPanelBound = true;
            ovl.el.addEventListener('click', handleTslExpandOverlayClick);
        }

        if (host._tslExpandDelegatedBound) {
            return;
        }
        host._tslExpandDelegatedBound = true;

        function tryOpenTslExpandFromPointerTarget(live, target, ev) {
            if (!live || !target) {
                return false;
            }
            if (target.closest('.tsl-expand') || target.closest('a')) {
                return false;
            }
            var scope = tslExpandContentScope(host);
            if (!scope || !scope.contains(target)) {
                return false;
            }
            var img = target.closest('img[data-tsl-expand-image]');
            if (img && scope.contains(img)) {
                if (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                openTslExpandImage(live, img.closest('figure'));
                return true;
            }
            var table = target.closest('table[data-tsl-expand-table]');
            if (table && scope.contains(table)) {
                if (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                openTslExpandTable(scope, live, table);
                return true;
            }
            var codePre = target.closest('pre[data-tsl-expand-code]');
            if (codePre && scope.contains(codePre)) {
                if (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                openTslExpandCode(live, codePre);
                return true;
            }
            var comicPanel = resolveComicExpandPanel(target);
            if (comicPanel && scope.contains(comicPanel)) {
                if (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                openTslExpandComicPanel(live, comicPanel);
                return true;
            }
            return false;
        }

        function handleTslExpandContentClick(e) {
            var live = host._tslExpandOvl;
            if (!live) {
                return;
            }
            if (tslExpandPreferLongPress()) {
                if (host._tslExpandSuppressClickUntil && Date.now() < host._tslExpandSuppressClickUntil) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                if (host._tslExpandLastOpenPointerType && host._tslExpandLastOpenPointerType !== 'mouse') {
                    var expandHit = e.target.closest(
                        'img[data-tsl-expand-image], table[data-tsl-expand-table],'
                        + ' pre[data-tsl-expand-code], [data-tsl-expand-comic-panel]'
                    );
                    if (expandHit) {
                        return;
                    }
                }
            }
            tryOpenTslExpandFromPointerTarget(live, e.target, e);
        }

        function handleTslExpandContentKeydown(e) {
            var live = host._tslExpandOvl;
            if (!live) {
                return;
            }
            var scope = tslExpandContentScope(host);
            if (!scope || !scope.contains(e.target)) {
                return;
            }
            var img = e.target.closest('img[data-tsl-expand-image]');
            if (img && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                openTslExpandImage(live, img.closest('figure'));
                return;
            }
            var table = e.target.closest('table[data-tsl-expand-table]');
            if (table && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                openTslExpandTable(scope, live, table);
                return;
            }
            var codePre = e.target.closest('pre[data-tsl-expand-code]');
            if (codePre && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                openTslExpandCode(live, codePre);
                return;
            }
            var comicPanel = resolveComicExpandPanel(e.target);
            if (comicPanel && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                openTslExpandComicPanel(live, comicPanel);
            }
        }

        host.addEventListener('click', handleTslExpandContentClick, true);
        host.addEventListener('keydown', handleTslExpandContentKeydown);

        if (!host._tslExpandLongPressBound) {
            host._tslExpandLongPressBound = true;
            (function bindTslExpandLongPress() {
                var press = {
                    timer: 0,
                    pointerId: null,
                    startX: 0,
                    startY: 0,
                    target: null
                };

                function clearPress() {
                    if (press.timer) {
                        clearTimeout(press.timer);
                        press.timer = 0;
                    }
                    press.pointerId = null;
                    press.target = null;
                }

                function onPointerDown(ev) {
                    if (ev.pointerType === 'mouse') {
                        host._tslExpandLastOpenPointerType = 'mouse';
                    }
                    if (!tslExpandPreferLongPress()) {
                        return;
                    }
                    if (ev.pointerType === 'mouse') {
                        return;
                    }
                    if (ev.target.closest('.tsl-expand') || ev.target.closest('a')) {
                        return;
                    }
                    var scope = tslExpandContentScope(host);
                    if (!scope) {
                        return;
                    }
                    var hit = ev.target.closest(
                        'img[data-tsl-expand-image], table[data-tsl-expand-table], pre[data-tsl-expand-code], [data-tsl-expand-comic-panel], .studio-lean-comic-overlay'
                    );
                    hit = resolveComicExpandPanel(hit || ev.target) || hit;
                    if (!hit || !scope.contains(hit)) {
                        return;
                    }
                    press.pointerId = ev.pointerId;
                    press.startX = ev.clientX;
                    press.startY = ev.clientY;
                    press.target = hit;
                    clearTimeout(press.timer);
                    press.timer = setTimeout(function () {
                        press.timer = 0;
                        var live = host._tslExpandOvl;
                        var t = press.target;
                        press.pointerId = null;
                        press.target = null;
                        if (!live || !t) {
                            return;
                        }
                        if (tryOpenTslExpandFromPointerTarget(live, t, null)) {
                            host._tslExpandSuppressClickUntil = Date.now() + 900;
                            if (navigator.vibrate && typeof navigator.vibrate === 'function') {
                                try {
                                    navigator.vibrate(12);
                                } catch (vErr) { /* optional */ }
                            }
                        }
                    }, TSL_EXPAND_LONG_PRESS_MS);
                }

                function onPointerMove(ev) {
                    if (press.pointerId == null || ev.pointerId !== press.pointerId) {
                        return;
                    }
                    var dx = ev.clientX - press.startX;
                    var dy = ev.clientY - press.startY;
                    var slop = TSL_EXPAND_LONG_PRESS_MOVE_PX;
                    if (dx * dx + dy * dy > slop * slop) {
                        clearPress();
                    }
                }

                function onPointerUp(ev) {
                    if (press.pointerId != null && ev.pointerId === press.pointerId && press.timer) {
                        host._tslExpandLastOpenPointerType = ev.pointerType || 'touch';
                    }
                    clearPress();
                }

                host.addEventListener('pointerdown', onPointerDown, true);
                host.addEventListener('pointermove', onPointerMove, true);
                host.addEventListener('pointerup', onPointerUp, true);
                host.addEventListener('pointercancel', onPointerUp, true);
                host.addEventListener('contextmenu', function (ev) {
                    if (!tslExpandPreferLongPress()) {
                        return;
                    }
                    var scope = tslExpandContentScope(host);
                    var hit = ev.target.closest(
                        'img[data-tsl-expand-image], table[data-tsl-expand-table], pre[data-tsl-expand-code], [data-tsl-expand-comic-panel], .studio-lean-comic-overlay'
                    );
                    hit = resolveComicExpandPanel(hit || ev.target) || hit;
                    if (scope && hit && scope.contains(hit)) {
                        ev.preventDefault();
                    }
                }, true);
            }());
        }
    }

    function bindInDocumentAnchorClicks(root) {
        if (!root || root._tslAnchorClickBound) {
            return;
        }
        root._tslAnchorClickBound = true;
        root.addEventListener('click', function (e) {
            var a = e.target.closest('a.studio-lean-toc-link[href^="#"]');
            if (!a || !root.contains(a)) {
                return;
            }
            var hash = a.getAttribute('href');
            if (!hash || hash === '#') {
                return;
            }
            var target = findInDocumentAnchorTarget(hash, root);
            if (!target && typeof root._tslShowHash === 'function' && root._tslShowHash(hash)) {
                e.preventDefault();
                return;
            }
            if (!target) {
                return;
            }
            e.preventDefault();
            navigateToInDocumentAnchor(target, root);
        });
        root._tslGoToDocumentHash = function (hash) {
            var target = findInDocumentAnchorTarget(hash, root);
            if (!target && typeof root._tslShowHash === 'function') {
                return root._tslShowHash(hash);
            }
            if (!target) {
                return false;
            }
            return navigateToInDocumentAnchor(target, root);
        };
    }

    function docStyleOptionHtml(value, label) {
        return '<option value="' + escapeHtml(value) + '">' + escapeHtml(label) + '</option>';
    }

    function docStyleSelectHtml(attr, optionsHtml) {
        return '<span class="tsl-lab-select-wrap"><select ' + attr + '>' + optionsHtml + '</select></span>';
    }

    function docStyleRow(label, control) {
        return '<div class="tsl-lab-read-row"><span class="tsl-lab-read-label">' + label + '</span>' + control + '</div>';
    }

    function docStyleToggle(label, attr) {
        return '<span class="tsl-lab-read-label">' + label + '</span>'
            + '<button type="button" class="tsl-lab-toggle" ' + attr + ' aria-pressed="false">Off</button>';
    }

    function docStylePageSizeHtml() {
        var html = docStyleRow('Region', '<div class="tsl-lab-seg" role="radiogroup" aria-label="Page region">'
            + '<button type="button" role="radio" data-tsl-doc-region data-value="">File</button>'
            + '<button type="button" role="radio" data-tsl-doc-region data-value="web">Web</button>'
            + '<button type="button" role="radio" data-tsl-doc-region data-value="us">US</button>'
            + '<button type="button" role="radio" data-tsl-doc-region data-value="uk">UK</button>'
            + '</div>');
        PAGE_SIZE_GROUPS.forEach(function (group) {
            var buttons = '';
            group.formats.forEach(function (fmt) {
                buttons += '<button type="button" role="radio" data-tsl-doc-size data-value="'
                    + escapeHtml(fmt.id) + '"><span>' + escapeHtml(fmt.label) + '</span>'
                    + '<span class="tsl-doc-size-detail">' + escapeHtml(fmt.detail) + '</span></button>';
            });
            var list = '<div class="tsl-doc-sizes" role="radiogroup" aria-label="' + escapeHtml(group.label)
                + ' page sizes" data-tsl-doc-size-group="' + group.id + '" hidden>' + buttons + '</div>';
            html += docStyleRow('Page size', list);
        });
        return html;
    }

    function pageSizeRegion(formatId) {
        var i;
        var g;
        if (!formatId) {
            return '';
        }
        for (i = 0; i < PAGE_SIZE_GROUPS.length; i += 1) {
            g = PAGE_SIZE_GROUPS[i];
            if (g.formats.some(function (fmt) { return fmt.id === formatId; })) {
                return g.id;
            }
        }
        return '';
    }

    function applyDocPageFormat(formatId) {
        var style = getDocStyle();
        style.usePage = formatId !== '';
        style.pageFormatId = formatId || '';
        saveDocStyle(style);
        relayoutForDocStyle();
        syncDocStyleUI();
    }

    function docStylePanelHtml() {
        var presetOpts = docStyleOptionHtml('', 'As published');
        STYLE_PRESETS.forEach(function (preset) {
            presetOpts += docStyleOptionHtml(preset.id, preset.label);
        });
        presetOpts += docStyleOptionHtml('custom', 'Custom');
        var fontOpts = '';
        Object.keys(FONT_LABELS).forEach(function (id) {
            fontOpts += docStyleOptionHtml(id, FONT_LABELS[id]);
        });
        var html = '<div data-tsl-doc-style data-tsl-doc-style-order="lab-ui">';
        html += '<p class="tsl-lab-read-heading tsl-lab-read-heading--sub">Page</p>';
        html += docStylePageSizeHtml();
        html += '<p class="tsl-lab-read-heading tsl-lab-read-heading--sub">Style</p>';
        html += docStyleRow('Preset', docStyleSelectHtml('data-tsl-doc-preset', presetOpts));
        html += docStyleRow('Typeface', docStyleSelectHtml('data-tsl-doc-font', fontOpts));
        html += docStyleRow('Size', '<input type="number" class="tsl-doc-style-num" min="6" max="36" step="0.5" data-tsl-doc-font-size aria-label="Size in points">');
        html += docStyleRow('Line height', '<input type="number" class="tsl-doc-style-num" min="1" max="3" step="0.05" data-tsl-doc-lh aria-label="Line height">');
        html += docStyleRow('Indent', '<input type="number" class="tsl-doc-style-num" min="0" max="2" step="0.05" data-tsl-doc-indent aria-label="Indent in inches">');
        html += docStyleRow('Spacing', '<input type="number" class="tsl-doc-style-num" min="0" max="36" step="1" data-tsl-doc-space aria-label="Paragraph spacing in points">');
        html += '<div class="tsl-lab-read-row tsl-doc-style-pair">';
        html += docStyleToggle('Hyphenation', 'data-tsl-doc-hyphen');
        html += docStyleToggle('Print margins', 'data-tsl-doc-print-margins');
        html += '</div>';
        html += '<p class="tsl-lab-read-heading tsl-lab-read-heading--sub">Print</p>';
        html += '<p class="tsl-doc-print-note">Check the page size above against the printer before printing.</p>';
        html += '<button type="button" class="tsl-doc-print-btn" data-tsl-print-now>Print</button>';
        html += '</div>';
        return html;
    }

    function publishedTypography() {
        var mount = document.querySelector('[data-tsl-mount]');
        var header = mount && mount._tslSourceParsed && mount._tslSourceParsed.header;
        if (!header && mount && mount._tslParsed) {
            header = mount._tslParsed.header;
        }
        if (!header) {
            header = getActiveTslHeader();
        }
        var ty = (header && header.typography) || {};
        return {
            fontId: FONTS[ty.fontId] ? ty.fontId : 'book-serif',
            sizePt: ty.sizePt != null ? ty.sizePt : 11,
            lineHeight: ty.lineHeight != null ? ty.lineHeight : 1.45,
            paragraphAlign: ty.paragraphAlign || 'left',
            paragraphIndentIn: ty.paragraphIndentIn != null ? ty.paragraphIndentIn : 0,
            paragraphSpacingPt: ty.paragraphSpacingPt != null ? ty.paragraphSpacingPt : 0,
            hyphenation: ty.hyphenation !== false,
            presetId: ty.presetId || ''
        };
    }

    /** Point size from the preset, custom style, or the published document. */
    function effectiveTypeSizePt() {
        var ty = effectiveDocTypography();
        var n = Number(ty && ty.sizePt);
        return isFinite(n) && n > 0 ? n : 11;
    }

    /** Style-tab step as a fraction of the document type size. 18 is 100%. */
    function formatRelativePt(stepPx) {
        var pt = effectiveTypeSizePt() * readerSizeScale(stepPx);
        var rounded = Math.round(pt * 10) / 10;
        return (rounded % 1 === 0 ? String(rounded) : rounded.toFixed(1));
    }

    function syncStyleSizeLabels(container) {
        var root = container && container.querySelectorAll ? container : document;
        if (!root || !root.querySelectorAll) {
            return;
        }
        var current = formatRelativePt(getReadingPrefs().size);
        root.querySelectorAll('[data-tsl-pref="size"], [data-reader-pref="size"]').forEach(function (btn) {
            var pt = formatRelativePt(btn.getAttribute('data-value'));
            btn.setAttribute('aria-label', pt + ' points');
            btn.setAttribute('title', pt + ' pt');
        });
        var labels = root.querySelectorAll ? root.querySelectorAll('[data-tsl-size-label]') : [];
        if (container) {
            labels.forEach(function (el) {
                el.textContent = current + ' pt';
            });
            return;
        }
        document.querySelectorAll('[data-tsl-size-label]').forEach(function (el) {
            el.textContent = current + ' pt';
        });
    }

    function effectiveDocTypography() {
        var style = getDocStyle();
        if (style.useTypography) {
            return typographyFromDocStyle(style, publishedTypography());
        }
        return publishedTypography();
    }

    function readDocStyleFromPanel(panel, fromPreset) {
        var style = getDocStyle();
        var presetEl = panel.querySelector('[data-tsl-doc-preset]');
        var presetId = presetEl ? presetEl.value : '';
        if (fromPreset && presetId === '') {
            style.useTypography = false;
            style.presetId = '';
            style.typography = null;
            return style;
        }
        if (fromPreset && presetId !== 'custom' && presetId !== '') {
            var preset = stylePresetById(presetId);
            style.useTypography = true;
            style.presetId = presetId;
            style.typography = preset ? {
                fontId: preset.fontId,
                sizePt: preset.sizePt,
                lineHeight: preset.lineHeight,
                paragraphAlign: preset.paragraphAlign,
                paragraphIndentIn: preset.paragraphIndentIn,
                paragraphSpacingPt: preset.paragraphSpacingPt,
                hyphenation: preset.hyphenation
            } : null;
            return style;
        }
        style.useTypography = true;
        style.presetId = 'custom';
        var num = function (sel, fallback) {
            var el = panel.querySelector(sel);
            var n = el ? parseFloat(el.value) : NaN;
            return isFinite(n) ? n : fallback;
        };
        var fontEl = panel.querySelector('[data-tsl-doc-font]');
        var hyphenEl = panel.querySelector('[data-tsl-doc-hyphen]');
        var current = effectiveDocTypography();
        style.typography = {
            fontId: fontEl && FONTS[fontEl.value] ? fontEl.value : current.fontId,
            sizePt: num('[data-tsl-doc-font-size]', current.sizePt),
            lineHeight: num('[data-tsl-doc-lh]', current.lineHeight),
            paragraphIndentIn: num('[data-tsl-doc-indent]', current.paragraphIndentIn),
            paragraphSpacingPt: num('[data-tsl-doc-space]', current.paragraphSpacingPt),
            paragraphAlign: current.paragraphAlign,
            hyphenation: hyphenEl ? hyphenEl.getAttribute('aria-pressed') === 'true' : current.hyphenation
        };
        return style;
    }

    function syncDocStyleUI() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return;
        }
        var style = getDocStyle();
        var ty = effectiveDocTypography();
        document.querySelectorAll('[data-tsl-doc-style]').forEach(function (panel) {
            var presetEl = panel.querySelector('[data-tsl-doc-preset]');
            if (presetEl) {
                presetEl.value = style.useTypography ? (style.presetId || 'custom') : '';
            }
            var activeId = style.usePage ? style.pageFormatId : '';
            var activeRegion = pageSizeRegion(activeId);
            panel.querySelectorAll('[data-tsl-doc-region]').forEach(function (btn) {
                var on = btn.getAttribute('data-value') === activeRegion;
                btn.classList.toggle('is-on', on);
                btn.setAttribute('aria-checked', on ? 'true' : 'false');
            });
            panel.querySelectorAll('[data-tsl-doc-size-group]').forEach(function (group) {
                var show = group.getAttribute('data-tsl-doc-size-group') === activeRegion && activeRegion !== '';
                group.hidden = !show;
                var row = group.closest('.tsl-lab-read-row, .rd-fld');
                if (row) {
                    row.hidden = !show;
                }
            });
            panel.querySelectorAll('[data-tsl-doc-size]').forEach(function (btn) {
                var on = btn.getAttribute('data-value') === activeId;
                btn.classList.toggle('is-on', on);
                btn.setAttribute('aria-checked', on ? 'true' : 'false');
            });
            syncStyleSizeLabels(document);
            var fontEl = panel.querySelector('[data-tsl-doc-font]');
            if (fontEl) {
                fontEl.value = ty.fontId;
            }
            var sizeEl = panel.querySelector('[data-tsl-doc-font-size]');
            if (sizeEl) {
                sizeEl.value = String(ty.sizePt);
            }
            var lhEl = panel.querySelector('[data-tsl-doc-lh]');
            if (lhEl) {
                lhEl.value = String(ty.lineHeight);
            }
            var indentEl = panel.querySelector('[data-tsl-doc-indent]');
            if (indentEl) {
                indentEl.value = String(ty.paragraphIndentIn);
            }
            var spaceEl = panel.querySelector('[data-tsl-doc-space]');
            if (spaceEl) {
                spaceEl.value = String(ty.paragraphSpacingPt);
            }
            var hyphenOn = ty.hyphenation !== false;
            var hyphenEl = panel.querySelector('[data-tsl-doc-hyphen]');
            if (hyphenEl) {
                hyphenEl.classList.toggle('is-on', hyphenOn);
                hyphenEl.setAttribute('aria-pressed', hyphenOn ? 'true' : 'false');
                hyphenEl.textContent = hyphenOn ? 'On' : 'Off';
            }
            var printMarginsOn = style.usePrintMargins ? !!style.printMargins : publishedPrintMarginsOn();
            var printMarginsEl = panel.querySelector('[data-tsl-doc-print-margins]');
            if (printMarginsEl) {
                printMarginsEl.classList.toggle('is-on', printMarginsOn);
                printMarginsEl.setAttribute('aria-pressed', printMarginsOn ? 'true' : 'false');
                printMarginsEl.textContent = printMarginsOn ? 'Print' : 'Fixed';
                printMarginsEl.setAttribute('title', printMarginsOn
                    ? 'Inside margin is wider and swaps on facing pages'
                    : 'Same margin on both sides');
            }
        });
    }

    function publishedPage() {
        var mount = document.querySelector('[data-tsl-mount]');
        var header = mount && mount._tslSourceParsed && mount._tslSourceParsed.header;
        if (!header && mount && mount._tslParsed) {
            header = mount._tslParsed.header;
        }
        if (!header) {
            header = getActiveTslHeader();
        }
        return (header && header.page) || {};
    }

    function publishedPrintMarginsOn() {
        var page = publishedPage();
        return !!(page && page.kind === 'print' && page.usePrintGutters === true);
    }

    function setDocToggle(panel, attr, on) {
        var btn = panel.querySelector('[' + attr + ']');
        if (!btn) {
            return;
        }
        btn.classList.toggle('is-on', !!on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? 'On' : 'Off';
    }

    function relayoutReaderArticle(art) {
        if (!art) {
            return false;
        }
        var parsed = art._tslParsedEnvelope;
        var shell = art.querySelector('.document-tsl');
        var wrap = shell ? (shell.querySelector('.post-lean-html-article-wrap') || shell) : null;
        if (!wrap || !parsed) {
            return false;
        }
        var layout = urlForcedLayout() || art.getAttribute('data-tsl-layout');
        if (layout !== 'scroll' && layout !== 'pages') {
            layout = getTslLayout();
        }
        if (layout === 'scroll') {
            wrap.classList.remove('tsl-reader-player-mount');
            wrap.removeAttribute('data-tsl-mount');
            mountLeanHtml(wrap, applyDocStyle(parsed));
            var lean = findTslLeanArticle(wrap);
            applyTslLayoutVarsToArticle(lean);
            applyLeanReadingPrefs(lean);
            if (art._tslPlayer) {
                art._tslPlayer.mode = 'scroll';
                art._tslPlayer.root = lean;
            }
            return true;
        }
        wrap.classList.add('tsl-reader-player-mount');
        wrap.setAttribute('data-tsl-mount', 'reader');
        var root = remountTslMount(wrap, wrap._tslSourceParsed || parsed);
        if (art._tslPlayer) {
            art._tslPlayer.mode = 'pages';
            art._tslPlayer.root = root;
        }
        return true;
    }

    function relayoutForDocStyle() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return;
        }
        document.querySelectorAll('[data-reader-article]').forEach(relayoutReaderArticle);
        document.querySelectorAll('[data-tsl-mount]').forEach(function (mount) {
            if (mount.closest && mount.closest('[data-reader-article]')) {
                return;
            }
            var source = mount._tslSourceParsed || mount._tslParsed;
            if (source) {
                remountTslMount(mount, source);
            }
        });
    }

    function applyDocStyleFromPanel(panel, fromPreset) {
        saveDocStyle(readDocStyleFromPanel(panel, fromPreset));
        relayoutForDocStyle();
        syncDocStyleUI();
    }

    /**
     * Inject a T-menu tab + panel into reader hosts that do not ship it.
     * opts: { name, label, iconHtml?, panelHtml?, before? } → calls onPanel(panel) once per new panel.
     */
    function ensureReaderTMenuTab(opts, onPanel) {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return;
        }
        document.querySelectorAll('[data-reader-tmenu]').forEach(function (root) {
            if (root.querySelector('[data-reader-tmenu-tab-panel="' + opts.name + '"]')) {
                return;
            }
            var tabs = root.querySelector('[role="tablist"]');
            var host = root.querySelector('[data-reader-prefs-host]') || root.querySelector('.rd-tmenu-prefs');
            if (!tabs || !host) {
                return;
            }
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = opts.iconHtml ? 'rd-tmenu-tab rd-tmenu-tab--icon' : 'rd-tmenu-tab';
            btn.id = 'rd-tab-' + opts.name;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', 'false');
            btn.setAttribute('aria-controls', 'rd-panel-' + opts.name);
            btn.setAttribute('data-reader-tmenu-tab', opts.name);
            btn.tabIndex = -1;
            if (opts.iconHtml) {
                btn.title = opts.label;
                btn.setAttribute('aria-label', opts.label);
                btn.innerHTML = opts.iconHtml;
            } else {
                btn.textContent = opts.label;
            }
            var beforeTab = opts.before ? tabs.querySelector('[data-reader-tmenu-tab="' + opts.before + '"]') : null;
            tabs.insertBefore(btn, beforeTab);
            var panel = document.createElement('section');
            panel.className = 'rd-tmenu-tab-panel';
            panel.id = 'rd-panel-' + opts.name;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', btn.id);
            panel.setAttribute('data-reader-tmenu-tab-panel', opts.name);
            panel.hidden = true;
            if (opts.panelHtml) {
                panel.innerHTML = opts.panelHtml;
            }
            host.appendChild(panel);
            btn.addEventListener('click', function () {
                root.querySelectorAll('[data-reader-tmenu-tab]').forEach(function (tab) {
                    var on = tab === btn;
                    tab.classList.toggle('is-on', on);
                    tab.setAttribute('aria-selected', on ? 'true' : 'false');
                    tab.tabIndex = on ? 0 : -1;
                });
                root.querySelectorAll('[data-reader-tmenu-tab-panel]').forEach(function (section) {
                    var on = section === panel;
                    section.classList.toggle('is-on', on);
                    section.hidden = !on;
                });
            });
            if (onPanel) {
                onPanel(panel);
            }
        });
    }

    function ensureReaderAdvancedTab() {
        ensureReaderTMenuTab({ name: 'advanced', label: 'Advanced' });
    }

    var READER_BOOK_ICON = '<svg class="rd-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        + '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>';

    function readerBookPanelHtml() {
        var turns = [['off', 'Off'], ['turn', 'Turn'], ['slide', 'Slide'], ['fade', 'Fade']];
        var papers = [['off', 'Off'], ['cotton', 'Cotton'], ['fine', 'Fine'], ['laid', 'Laid']];
        return '<div class="rd-fld rd-fld--toggle"><span class="rd-fld-l">Book style</span>'
            + '<button type="button" class="rd-a11y-toggle" data-tsl-pref-toggle="bookStyle" aria-pressed="false">Off</button></div>'
            + '<div class="rd-fld"><span class="rd-fld-l">Paper</span>'
            + '<div class="rd-seg rd-seg--fill" role="radiogroup" aria-label="Paper">'
            + papers.map(function (t) {
                return '<button type="button" role="radio" aria-checked="false" data-tsl-pref="paper" data-value="' + t[0] + '">' + t[1] + '</button>';
            }).join('')
            + '</div></div>'
            + '<div class="rd-fld"><span class="rd-fld-l">Animation</span>'
            + '<div class="rd-seg rd-seg--fill" role="radiogroup" aria-label="Page animation">'
            + turns.map(function (t) {
                return '<button type="button" role="radio" aria-checked="false" data-tsl-pref="pageTurn" data-value="' + t[0] + '">' + t[1] + '</button>';
            }).join('')
            + '</div></div>'
            + '<p class="rd-a11y-note">Book feel for paged layout.</p>';
    }

    /** Reader hosts bind prefs on their a11y panel only, so the injected Book panel binds itself. */
    function ensureReaderBookTab() {
        ensureReaderTMenuTab({
            name: 'book',
            label: 'Book',
            iconHtml: READER_BOOK_ICON,
            panelHtml: readerBookPanelHtml(),
            before: 'advanced'
        }, function (panel) {
            bindReadingPrefsUI(panel);
            document.addEventListener('tsl:readingprefs', function () {
                syncReadingPrefsUI(panel);
            });
        });
    }

    function ensureDocStyleUI() {
        if (typeof document === 'undefined' || !document.querySelectorAll) {
            return;
        }
        ensureReaderAdvancedTab();
        ensureReaderBookTab();
        document.querySelectorAll('[data-tsl-lab-tab-panel="read"] [data-tsl-doc-style], [data-reader-tmenu-tab-panel="style"] [data-tsl-doc-style]').forEach(function (old) {
            if (old.parentNode) {
                old.parentNode.removeChild(old);
            }
        });
        document.querySelectorAll('[data-tsl-lab-tab-panel="advanced"], [data-reader-tmenu-tab-panel="advanced"]').forEach(function (host) {
            var existing = host.querySelector('[data-tsl-doc-style]');
            if (existing && existing.getAttribute('data-tsl-doc-style-order') === 'lab-ui'
                && existing.querySelector('[data-tsl-doc-font-size]')) {
                if (!existing.querySelector('[data-tsl-print-now]')) {
                    existing.insertAdjacentHTML('beforeend',
                        '<p class="tsl-lab-read-heading tsl-lab-read-heading--sub">Print</p>'
                        + '<p class="tsl-doc-print-note">Check the page size above against the printer before printing.</p>'
                        + '<button type="button" class="tsl-doc-print-btn" data-tsl-print-now>Print</button>');
                }
                return;
            }
            if (existing && existing.parentNode) {
                existing.parentNode.removeChild(existing);
            }
            var wrap = document.createElement('div');
            wrap.innerHTML = docStylePanelHtml();
            host.appendChild(wrap.firstChild);
        });
        syncDocStyleUI();
    }

    function bindDocStyleUI() {
        if (typeof document === 'undefined' || document.documentElement._tslDocStyleBound) {
            ensureDocStyleUI();
            return;
        }
        document.documentElement._tslDocStyleBound = true;
        /* Capture: the lab panel stops click bubbling so the menu can stay open. */
        document.addEventListener('click', function (e) {
            var printNow = e.target && e.target.closest && e.target.closest('[data-tsl-print-now]');
            if (!printNow) {
                return;
            }
            e.preventDefault();
            printDocument();
        }, true);
        /* Capture: the lab panel stops click bubbling so the menu can stay open. */
        document.addEventListener('click', function (e) {
            var regionBtn = e.target && e.target.closest && e.target.closest('[data-tsl-doc-region]');
            var sizeBtn = e.target && e.target.closest && e.target.closest('button[data-tsl-doc-size]');
            if (regionBtn || sizeBtn) {
                var picked = sizeBtn
                    ? sizeBtn.getAttribute('data-value')
                    : regionBtn.getAttribute('data-value');
                if (regionBtn && picked && picked !== 'web') {
                    var currentId = getDocStyle().usePage ? getDocStyle().pageFormatId : '';
                    if (pageSizeRegion(currentId) !== picked) {
                        var group = PAGE_SIZE_GROUPS.filter(function (item) { return item.id === picked; })[0];
                        picked = group && group.formats[0] ? group.formats[0].id : '';
                    } else {
                        picked = currentId;
                    }
                }
                applyDocPageFormat(picked || '');
                return;
            }
            var hyphenBtn = e.target && e.target.closest && e.target.closest('[data-tsl-doc-hyphen]');
            var printMarginsBtn = e.target && e.target.closest && e.target.closest('[data-tsl-doc-print-margins]');
            var toggleBtn = hyphenBtn || printMarginsBtn;
            if (!toggleBtn) {
                return;
            }
            var panel = toggleBtn.closest('[data-tsl-doc-style]');
            if (!panel) {
                return;
            }
            var next = toggleBtn.getAttribute('aria-pressed') !== 'true';
            if (hyphenBtn) {
                setDocToggle(panel, 'data-tsl-doc-hyphen', next);
            }
            if (printMarginsBtn) {
                var marginStyle = getDocStyle();
                marginStyle.usePrintMargins = true;
                marginStyle.printMargins = next;
                saveDocStyle(marginStyle);
                relayoutForDocStyle();
                if (typeof document !== 'undefined') {
                    document.querySelectorAll('.tsl-root').forEach(function (root) {
                        updateTslPrintPageRule(root);
                    });
                }
                syncDocStyleUI();
                return;
            }
            applyDocStyleFromPanel(panel, false);
        }, true);
        document.addEventListener('change', function (e) {
            var panel = e.target && e.target.closest && e.target.closest('[data-tsl-doc-style]');
            if (!panel) {
                return;
            }
            applyDocStyleFromPanel(panel, e.target.hasAttribute('data-tsl-doc-preset'));
        }, true);
        ensureDocStyleUI();
    }

    function bindReadingPrefsUI(container) {
        if (!container) {
            return;
        }
        syncReadingPrefsUI(container);
        bindDocStyleUI();
        container.addEventListener('click', function (e) {
            var toggle = e.target.closest('[data-tsl-pref-toggle]');
            if (toggle) {
                var tKey = toggle.getAttribute('data-tsl-pref-toggle');
                var cur = getReadingPrefs();
                setReadingPref(tKey, !cur[tKey]);
                syncReadingPrefsUI(container);
                return;
            }
            var b = e.target.closest('[data-tsl-pref]');
            if (b) {
                setReadingPref(b.getAttribute('data-tsl-pref'), b.getAttribute('data-value'));
                syncReadingPrefsUI(container);
                return;
            }
            var step = e.target.closest('[data-tsl-size-step]');
            if (step) {
                var p = getReadingPrefs();
                var i = READER_SIZES.indexOf(p.size) + parseInt(step.getAttribute('data-tsl-size-step'), 10);
                setReadingPref('size', READER_SIZES[Math.max(0, Math.min(READER_SIZES.length - 1, i))]);
                syncReadingPrefsUI(container);
                return;
            }
            if (e.target.closest('[data-tsl-prefs-reset]')) {
                resetReadingPrefs();
                syncReadingPrefsUI(container);
            }
        });
    }

    function runningChromeSlotText(block, slot) {
        if (!block) {
            return '';
        }
        var key = slot === 'left' ? 'textLeft' : (slot === 'center' ? 'textCenter' : 'textRight');
        var raw = block[key];
        if (raw == null || String(raw) === '') {
            if (slot === 'center' && block.text) {
                raw = block.text;
            }
        }
        return raw != null ? String(raw) : '';
    }

    function renderRegion(block, kind, rule, ctx, readMode) {
        var el = document.createElement('div');
        el.className = 'tsl-region tsl-region--' + kind;
        if (rule) {
            el.setAttribute('data-tsl-rule', '1');
        }
        ['left', 'center', 'right'].forEach(function (slot) {
            var span = document.createElement('span');
            span.className = 'tsl-region-slot tsl-region-slot--' + slot;
            span.textContent = resolveFields(runningChromeSlotText(block, slot), ctx);
            el.appendChild(span);
        });
        return el;
    }

    function plainText(html) {
        return withFootnoteBlock(null, function () {
            var d = document.createElement('div');
            d.innerHTML = inlineHtml(html);
            return (d.textContent || '').trim();
        });
    }

    /** Code block source: preserve line breaks; do not run markdown/HTML (plainText turns \\n into &lt;br&gt; then textContent drops them). */
    function codePlainText(raw) {
        if (raw == null) {
            return '';
        }
        return String(raw).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    }

    /**
     * Sanitised inline HTML for a block's text. Page fragments of a split block carry
     * already-converted inline HTML (_tslInlineHtml), so they are sanitised, not re-parsed
     * as markdown.
     */
    function blockInlineHtml(b) {
        if (b && b._tslInlineHtml) {
            return sanitizeInlineHtmlFragment(String(b.text || ''));
        }
        return withFootnoteBlock(b, function () {
            return inlineHtml(b && b.text);
        });
    }

    function blockPlainText(b) {
        var d = document.createElement('div');
        d.innerHTML = blockInlineHtml(b);
        return (d.textContent || '').trim();
    }

    /**
     * Word boundaries over inline HTML: each word is a text-node range; a word that runs
     * across inline elements (e.g. **dis**parate) stays one word, so a split never breaks it.
     */
    function inlineWordRanges(html) {
        var root = document.createElement('div');
        root.innerHTML = html;
        var words = [];
        var gap = true;
        (function walk(node) {
            Array.prototype.forEach.call(node.childNodes, function (child) {
                if (child.nodeType === 3) {
                    var v = child.nodeValue;
                    var re = /\S+/g;
                    var m;
                    var last = 0;
                    while ((m = re.exec(v))) {
                        var joined = !gap && m.index === 0 && words.length;
                        if (joined) {
                            words[words.length - 1].endNode = child;
                            words[words.length - 1].end = m.index + m[0].length;
                        } else {
                            words.push({ node: child, start: m.index, endNode: child, end: m.index + m[0].length });
                        }
                        gap = false;
                        last = m.index + m[0].length;
                    }
                    if (last < v.length) {
                        gap = true;
                    }
                } else if (child.nodeType === 1) {
                    if (child.tagName.toLowerCase() === 'br') {
                        gap = true;
                    } else {
                        walk(child);
                    }
                }
            });
        })(root);
        return { root: root, words: words };
    }

    /** Inline HTML for words[first..last] (partial ancestors cloned, so formatting is kept). */
    function sliceInlineWords(root, first, last) {
        var range = document.createRange();
        range.setStart(first.node, first.start);
        range.setEnd(last.endNode, last.end);
        var d = document.createElement('div');
        d.appendChild(range.cloneContents());
        return d.innerHTML;
    }

    /** Remove the first n characters of text from an inline DOM (drop-cap letters). */
    function removeLeadingTextChars(root, n) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        var t;
        while (n > 0 && (t = walker.nextNode())) {
            var len = t.nodeValue.length;
            t.nodeValue = t.nodeValue.slice(Math.min(n, len));
            n -= len;
        }
    }

    function renderListItem(b, type) {
        var li = document.createElement('li');
        if (type === 'todo') {
            var cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.disabled = true;
            var todoChecked = resolveBlockRules(b).props.checked;
            cb.checked = todoChecked;
            li.appendChild(cb);
            var span = document.createElement('span');
            span.innerHTML = blockInlineHtml(b);
            if (todoChecked) {
                span.className = 'tsl-done';
            }
            li.appendChild(span);
        } else {
            li.innerHTML = blockInlineHtml(b);
        }
        return li;
    }

    function normaliseTocMaxLevel(block) {
        return blockRuleProp(block, 'toc', 'maxLevel');
    }

    function isTocHeadingBlock(b) {
        return !!(b && /^h[1-3]$/.test(b.type) && plainText(b.text).trim());
    }

    function headingAnchorId(block) {
        if (!block || !block.id) {
            return '';
        }
        return 'tsl-h-' + String(block.id).replace(/[^a-zA-Z0-9_-]/g, '');
    }

    function stampBlockMeta(el, block) {
        if (!el || !block || !block.id) {
            return;
        }
        el.setAttribute('data-tsl-block-id', block.id);
        if (block.type) {
            el.setAttribute('data-tsl-block-type', block.type);
        }
        if (/^h[1-3]$/.test(block.type) || block.type === 'title') {
            var aid = headingAnchorId(block);
            if (aid) {
                el.id = aid;
            }
        }
    }

    /** Outline from document headings; respects toc block maxLevel when a toc block is passed. */
    function collectTocEntries(blocks, tocBlock) {
        var through = tocBlock ? normaliseTocMaxLevel(tocBlock) : 3;
        var entries = [];
        var i;
        if (!Array.isArray(blocks)) {
            return entries;
        }
        for (i = 0; i < blocks.length; i += 1) {
            var b = blocks[i];
            if (!isTocHeadingBlock(b)) {
                continue;
            }
            var lvl = parseInt(String(b.type).charAt(1), 10);
            if (lvl > through) {
                continue;
            }
            entries.push({
                id: b.id,
                level: lvl,
                type: b.type,
                text: (headingDisplayPrefix(b) + plainText(b.text).trim()).trim()
            });
        }
        return entries;
    }

    function collectImageIndexEntries(blocks) {
        var entries = [];
        if (!Array.isArray(blocks)) {
            return entries;
        }
        blocks.forEach(function (b) {
            if (b && b.type === 'image' && b.src) {
                entries.push({
                    id: b.id,
                    caption: plainText(b.caption || '') || '',
                    src: b.src
                });
            }
        });
        return entries;
    }

    var TSL_INDEX_CTX = 28;
    var TSL_INDEX_TEXT = {
        title: 1, subtitle: 1, paragraph: 1, h1: 1, h2: 1, h3: 1,
        bullet: 1, todo: 1, quote: 1, aside: 1
    };

    function indexEntryList(block) {
        var out = [];
        var seen = {};
        var raw = block && Array.isArray(block.entries) ? block.entries : [];
        raw.forEach(function (entry) {
            var term = String(entry && entry.term || '').replace(/\s+/g, ' ').trim().slice(0, 80);
            if (!term) {
                return;
            }
            var key = term.toLocaleLowerCase();
            if (seen[key]) {
                return;
            }
            seen[key] = true;
            var exclude = [];
            (Array.isArray(entry.exclude) ? entry.exclude : []).forEach(function (item) {
                if (!item || !item.blockId) {
                    return;
                }
                exclude.push({
                    blockId: String(item.blockId),
                    occ: Math.max(0, parseInt(item.occ, 10) || 0),
                    prefix: String(item.prefix || '').slice(0, 48),
                    suffix: String(item.suffix || '').slice(0, 48)
                });
            });
            out.push({ term: term, exclude: exclude });
        });
        out.sort(function (a, b) {
            return a.term.localeCompare(b.term, undefined, { sensitivity: 'base' });
        });
        return out;
    }

    function indexPlainText(block) {
        if (!block) {
            return '';
        }
        if (block.type === 'image' || block.type === 'colophon') {
            return plainText(block.caption || '');
        }
        if (TSL_INDEX_TEXT[block.type]) {
            return plainText(block.text || '');
        }
        return '';
    }

    function indexTermPattern(term) {
        var escaped = String(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        try {
            return new RegExp('(?<![\\p{L}\\p{N}])(?:' + escaped + ')(?![\\p{L}\\p{N}])', 'giu');
        } catch (err) {
            return new RegExp('(^|[^A-Za-z0-9])(' + escaped + ')(?![A-Za-z0-9])', 'gi');
        }
    }

    function scanIndexHits(term, blocks) {
        var re = indexTermPattern(term);
        var hits = [];
        (blocks || []).forEach(function (block) {
            var text = indexPlainText(block);
            if (!text || !block.id) {
                return;
            }
            re.lastIndex = 0;
            var match;
            var occ = 0;
            while ((match = re.exec(text))) {
                var at = match.index;
                var len = match[0].length;
                if (match[1] && match[0] !== match[1]) {
                    at = match.index + match[0].length - match[1].length;
                    len = match[1].length;
                }
                hits.push({
                    blockId: String(block.id),
                    occ: occ,
                    prefix: text.slice(Math.max(0, at - TSL_INDEX_CTX), at),
                    suffix: text.slice(at + len, at + len + TSL_INDEX_CTX)
                });
                occ += 1;
                if (match.index === re.lastIndex) {
                    re.lastIndex += 1;
                }
            }
        });
        return hits;
    }

    function indexHitExcluded(hit, exclude) {
        return (exclude || []).some(function (item) {
            if (String(item.blockId) !== String(hit.blockId)) {
                return false;
            }
            if (item.prefix === hit.prefix && item.suffix === hit.suffix) {
                return true;
            }
            return item.occ === hit.occ && item.prefix === hit.prefix;
        });
    }

    function formatIndexPageRuns(nums) {
        var unique = [];
        nums.filter(function (n) { return n != null && !isNaN(Number(n)); }).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) {
            if (unique[unique.length - 1] !== n) {
                unique.push(n);
            }
        });
        if (!unique.length) {
            return '';
        }
        var parts = [];
        var start = unique[0];
        var prev = unique[0];
        var i;
        for (i = 1; i <= unique.length; i += 1) {
            var n = unique[i];
            if (n === prev + 1) {
                prev = n;
                continue;
            }
            parts.push(start === prev ? String(start) : start + '\u2013' + prev);
            start = prev = n;
        }
        return parts.join(', ');
    }

    function collectBookIndexLines(block, blocks, pageByBlockId) {
        var lines = [];
        var letter = '';
        indexEntryList(block).forEach(function (entry) {
            var nums = [];
            var unknown = true;
            var hitCount = 0;
            var kept = [];
            scanIndexHits(entry.term, blocks).forEach(function (hit) {
                if (indexHitExcluded(hit, entry.exclude)) {
                    return;
                }
                kept.push(hit);
            });
            if (!kept.length) {
                return;
            }
            kept.forEach(function (hit) {
                hitCount += 1;
                var page = pageByBlockId ? pageByBlockId[hit.blockId] : null;
                if (page == null) {
                    unknown = true;
                    return;
                }
                if (nums.indexOf(page) < 0) {
                    nums.push(page);
                }
            });
            if (hitCount && nums.length === hitCount) {
                unknown = false;
            }
            var pagesText = formatIndexPageRuns(nums);
            if (unknown) {
                pagesText = pagesText ? pagesText + ', ?' : '?';
            }
            var mode = block && (block.headings === 'none' || block.headings === 'line' || block.headings === 'space') ? block.headings : 'alpha';
            if (mode !== 'none') {
                var ch = (entry.term.charAt(0) || '#').toLocaleUpperCase();
                var group = /[A-Z]/.test(ch) ? ch : '#';
                if (group !== letter) {
                    letter = group;
                    lines.push({ kind: mode === 'line' ? 'rule' : (mode === 'space' ? 'space' : 'letter'), letter: group });
                }
            }
            lines.push({ kind: 'term', term: entry.term, pages: pagesText });
        });
        return lines;
    }

    function indexAllBlockPageNumbers(pages) {
        var map = {};
        pages.forEach(function (pg) {
            if (!pg.body || pg.pageNo == null) {
                return;
            }
            Array.prototype.forEach.call(pg.body.querySelectorAll('[data-tsl-block-id]'), function (node) {
                var bid = node.getAttribute('data-tsl-block-id');
                if (bid && map[bid] == null) {
                    map[bid] = pg.pageNo;
                }
            });
        });
        return map;
    }

    function listBlockTitle(block, fallback) {
        var title = block && block.title != null ? String(block.title).trim() : '';
        return title || fallback;
    }

    function appendListTitle(parent, text) {
        var heading = document.createElement('div');
        heading.className = 'studio-lean-list-title';
        heading.textContent = text;
        parent.appendChild(heading);
    }

    function appendBookIndexLine(parent, block, line) {
        if (line.kind === 'rule') {
            var rule = document.createElement('hr');
            rule.className = 'studio-lean-index-rule';
            parent.appendChild(rule);
            return;
        }
        if (line.kind === 'space') {
            var gap = document.createElement('div');
            gap.className = 'studio-lean-index-space';
            gap.setAttribute('aria-hidden', 'true');
            parent.appendChild(gap);
            return;
        }
        if (line.kind === 'letter') {
            var head = document.createElement('div');
            head.className = 'studio-lean-index-letter';
            head.textContent = line.letter;
            parent.appendChild(head);
            return;
        }
        var leader = blockRuleProp(block, 'index', 'leader');
        var row = document.createElement('div');
        row.className = 'studio-lean-toc-item';
        var label = document.createElement('span');
        label.className = 'studio-lean-toc-label';
        label.textContent = line.term;
        row.appendChild(label);
        if (leader !== '') {
            var fill = document.createElement('span');
            fill.className = 'studio-lean-toc-leader';
            fill.setAttribute('aria-hidden', 'true');
            fill.textContent = leader.repeat(160);
            row.appendChild(fill);
        }
        var pageEl = document.createElement('span');
        pageEl.className = 'studio-lean-toc-page';
        pageEl.textContent = line.pages || '';
        row.appendChild(pageEl);
        parent.appendChild(row);
    }

    function renderBookIndexNav(block, blocks, pageByBlockId, showTitle, linesOverride) {
        var section = document.createElement('section');
        section.className = 'tsl-book-index';
        section.setAttribute('aria-label', 'Index');
        var lines = linesOverride || collectBookIndexLines(block, blocks, pageByBlockId);
        if (!lines.length) {
            stampBlockMeta(section, block);
            return section;
        }
        if (showTitle !== false) {
            appendListTitle(section, listBlockTitle(block, 'Index'));
        }
        lines.forEach(function (line) {
            appendBookIndexLine(section, block, line);
        });
        stampBlockMeta(section, block);
        return section;
    }

    function leanBookIndexBlockHtml(block, blocks, pageByBlockId) {
        var lines = collectBookIndexLines(block, blocks, pageByBlockId);
        if (!lines.length) {
            return '';
        }
        var leader = blockRuleProp(block, 'index', 'leader');
        var html = '<section class="tsl-book-index" aria-label="Index"><div class="studio-lean-list-title">'
            + escapeHtml(listBlockTitle(block, 'Index')) + '</div>';
        lines.forEach(function (line) {
            if (line.kind === 'rule') {
                html += '<hr class="studio-lean-index-rule">';
                return;
            }
            if (line.kind === 'space') {
                html += '<div class="studio-lean-index-space" aria-hidden="true"></div>';
                return;
            }
            if (line.kind === 'letter') {
                html += '<div class="studio-lean-index-letter">' + escapeHtml(line.letter) + '</div>';
                return;
            }
            html += '<div class="studio-lean-toc-item"><span class="studio-lean-toc-label">' + escapeHtml(line.term) + '</span>';
            if (leader !== '') {
                html += '<span class="studio-lean-toc-leader" aria-hidden="true">' + escapeHtml(leader.repeat(160)) + '</span>';
            }
            html += '<span class="studio-lean-toc-page">' + escapeHtml(line.pages || '') + '</span></div>';
        });
        return html + '</section>';
    }

    function indexHeadingPageNumbers(pages) {
        var map = {};
        pages.forEach(function (pg) {
            if (!pg.body || pg.pageNo == null) {
                return;
            }
            Array.prototype.forEach.call(
                pg.body.querySelectorAll('[data-tsl-block-id][data-tsl-block-type]'),
                function (node) {
                    var t = node.getAttribute('data-tsl-block-type') || '';
                    if (!/^h[1-3]$/.test(t) && t !== 'title') {
                        return;
                    }
                    var bid = node.getAttribute('data-tsl-block-id');
                    if (bid) {
                        map[bid] = pg.pageNo;
                    }
                }
            );
        });
        return map;
    }

    function indexImagePageNumbers(pages) {
        var map = {};
        pages.forEach(function (pg) {
            if (!pg.body || pg.pageNo == null) {
                return;
            }
            Array.prototype.forEach.call(
                pg.body.querySelectorAll('[data-tsl-block-id][data-tsl-block-type="image"]'),
                function (node) {
                    var bid = node.getAttribute('data-tsl-block-id');
                    if (bid) {
                        map[bid] = pg.pageNo;
                    }
                }
            );
        });
        return map;
    }

    function replaceIndexNavInPage(pg, selector, navEl) {
        if (!pg.body || !navEl) {
            return;
        }
        var old = pg.body.querySelector(selector);
        if (old && old.parentNode) {
            old.parentNode.replaceChild(navEl, old);
        }
    }

    function appendTocEntryToList(ul, block, entry, pageByBlockId) {
        var leader = blockRuleProp(block, 'toc', 'leader');
        var li = document.createElement('li');
        li.className = 'studio-lean-toc-item studio-lean-toc-item--h' + entry.level;
        var a = document.createElement('a');
        a.className = 'studio-lean-toc-link';
        a.href = '#' + headingAnchorId({ id: entry.id });
        var label = document.createElement('span');
        label.className = 'studio-lean-toc-label';
        label.textContent = entry.text;
        a.appendChild(label);
        if (leader !== '') {
            var fill = document.createElement('span');
            fill.className = 'studio-lean-toc-leader';
            fill.setAttribute('aria-hidden', 'true');
            fill.textContent = leader.repeat(160);
            a.appendChild(fill);
        }
        if (pageByBlockId && pageByBlockId[entry.id] != null) {
            var pgEl = document.createElement('span');
            pgEl.className = 'studio-lean-toc-page';
            pgEl.textContent = String(pageByBlockId[entry.id]);
            a.appendChild(pgEl);
        }
        li.appendChild(a);
        ul.appendChild(li);
        return li;
    }

    function listTitleRepeats(block) {
        return !!(block && block.repeatTitle === true);
    }

    function buildTocNavElement(block, entries, pageByBlockId, showTitle) {
        var nav = document.createElement('nav');
        nav.className = 'tsl-toc studio-lean-toc';
        nav.setAttribute('aria-label', 'Table of contents');
        if (showTitle !== false) {
            appendListTitle(nav, listBlockTitle(block, 'Table of Contents'));
        }
        if (!entries.length) {
            var empty = document.createElement('p');
            empty.className = 'studio-lean-toc-empty';
            empty.textContent = 'No headings to include.';
            nav.appendChild(empty);
        } else {
            var ul = document.createElement('ul');
            ul.className = 'studio-lean-toc-list';
            entries.forEach(function (e) {
                appendTocEntryToList(ul, block, e, pageByBlockId);
            });
            nav.appendChild(ul);
        }
        stampBlockMeta(nav, block);
        return nav;
    }

    function refreshIndexBlocksInPages(pages, blocks) {
        if (!pages.length) {
            return;
        }
        var pageByBlockId = indexHeadingPageNumbers(pages);
        var imagePageById = indexImagePageNumbers(pages);
        pages.forEach(function (pg) {
            if (pg.tocSlice) {
                var tocBlock = pg.tocSlice.block;
                var allEntries = collectTocEntries(blocks, tocBlock);
                var slice = allEntries.slice(pg.tocSlice.start, pg.tocSlice.end);
                replaceIndexNavInPage(
                    pg,
                    '.tsl-toc, .studio-lean-toc',
                    buildTocNavElement(
                        tocBlock,
                        slice,
                        pageByBlockId,
                        pg.tocSlice.start === 0 || listTitleRepeats(tocBlock)
                    )
                );
            } else if (pg.tocBlock) {
                replaceIndexNavInPage(
                    pg,
                    '.tsl-toc, .studio-lean-toc',
                    renderTocNav(pg.tocBlock, blocks, pageByBlockId)
                );
            }
            if (pg.imageIndexBlock) {
                replaceIndexNavInPage(
                    pg,
                    '.tsl-image-index, .studio-lean-image-index',
                    renderImageIndexNav(pg.imageIndexBlock, blocks, imagePageById)
                );
            }
            if (pg.bookIndexSlice) {
                var indexBlock = pg.bookIndexSlice.block;
                var indexLines = collectBookIndexLines(indexBlock, blocks, indexAllBlockPageNumbers(pages));
                var indexSlice = indexLines.slice(pg.bookIndexSlice.start, pg.bookIndexSlice.end);
                replaceIndexNavInPage(
                    pg,
                    '.tsl-book-index',
                    renderBookIndexNav(
                        indexBlock,
                        blocks,
                        indexAllBlockPageNumbers(pages),
                        pg.bookIndexSlice.start === 0 || listTitleRepeats(indexBlock),
                        indexSlice
                    )
                );
            } else if (pg.bookIndexBlock) {
                replaceIndexNavInPage(
                    pg,
                    '.tsl-book-index',
                    renderBookIndexNav(pg.bookIndexBlock, blocks, indexAllBlockPageNumbers(pages))
                );
            }
        });
    }

    /** Reader contents outline: Cover / headings / Back Cover when cover blocks exist. */
    function collectDocumentOutline(blocks, opts) {
        opts = opts || {};
        var tocBlock = opts.tocBlock || null;
        var frontCover = null;
        var backCover = null;
        if (Array.isArray(blocks)) {
            var i;
            for (i = 0; i < blocks.length; i += 1) {
                var b = blocks[i];
                if (!b) {
                    continue;
                }
                if (!tocBlock && b.type === 'toc') {
                    tocBlock = b;
                }
                if (!frontCover && b.type === 'front-cover' && b.id) {
                    frontCover = b;
                }
                if (b.type === 'back-cover' && b.id) {
                    backCover = b;
                }
            }
        }
        if (opts.viewVersion && tslDocumentIsVersioned(opts.header, blocks)) {
            blocks = tslBlocksForDocumentVersion(blocks, opts.header, opts.viewVersion);
        }
        var entries = collectTocEntries(blocks, tocBlock);
        if (frontCover) {
            entries.unshift({ id: frontCover.id, level: 1, type: 'front-cover', text: 'Cover' });
        }
        if (backCover) {
            entries.push({ id: backCover.id, level: 1, type: 'back-cover', text: 'Back Cover' });
        }
        return entries;
    }

    function renderTocNav(block, blocks, pageByBlockId) {
        return buildTocNavElement(block, collectTocEntries(blocks, block), pageByBlockId);
    }

    function renderImageIndexNav(block, blocks, imagePageById) {
        var title = listBlockTitle(block, 'Image Index');
        var leader = blockRuleProp(block, 'image-index', 'leader');
        var entries = collectImageIndexEntries(blocks);
        var section = document.createElement('section');
        section.className = 'tsl-image-index studio-lean-image-index';
        var h = document.createElement('h2');
        h.className = 'studio-lean-list-title';
        h.textContent = title;
        section.appendChild(h);
        if (!entries.length) {
            var empty = document.createElement('p');
            empty.className = 'studio-lean-image-index-empty';
            empty.textContent = 'No images in the document yet.';
            section.appendChild(empty);
            return section;
        }
        var list = document.createElement('ol');
        list.className = 'studio-lean-image-index-list';
        entries.forEach(function (e, idx) {
            var li = document.createElement('li');
            li.className = 'studio-lean-image-index-item';
            var label = document.createElement('span');
            label.className = 'studio-lean-image-index-label';
            label.textContent = e.caption || ('Image ' + (idx + 1));
            li.appendChild(label);
            if (leader !== '') {
                var fill = document.createElement('span');
                fill.className = 'studio-lean-image-index-leader';
                fill.setAttribute('aria-hidden', 'true');
                fill.textContent = leader.repeat(160);
                li.appendChild(fill);
            }
            if (imagePageById && e.id && imagePageById[e.id] != null) {
                var pgEl = document.createElement('span');
                pgEl.className = 'studio-lean-image-index-page';
                pgEl.textContent = String(imagePageById[e.id]);
                li.appendChild(pgEl);
            }
            list.appendChild(li);
        });
        section.appendChild(list);
        return section;
    }

    /* -----------------------------------------------------------------------
     * §6.23 Studio extension blocks (screenplay, stage, MathML).
     * Text types render paragraph-like (spec: v1 readers may) with a per-type class;
     * presentation comes from TSL_BLOCK_RULES flags and tsl.css. Type and all
     * properties stay on the block, so .tsl round-trip is untouched.
     * --------------------------------------------------------------------- */
    var TSL_EXT_TEXT_TYPE_RE = /^(script-(scene|action|character|dialogue|parenthetical|transition|shot)|stage-(scene|action|direction|speech))$/;
    var TSL_EXT_TYPE_RE = /^(script-(scene|action|character|dialogue|parenthetical|transition|shot)|stage-(scene|action|direction|speech)|mathml)$/;
    var TSL_MATHML_NS = 'http://www.w3.org/1998/Math/MathML';
    // Allow-lists mirror Studio block-editor-math.js (sanitizeMathmlSource); src/href/style/on* dropped.
    var TSL_MATHML_TAGS = ('math mrow mi mn mo mtext mspace ms mfrac msqrt mroot mfenced mstyle merror '
        + 'mpadded mphantom menclose msub msup msubsup munder mover munderover mmultiscripts mprescripts none '
        + 'mtable mtr mtd mlabeledtr maligngroup malignmark mstack mlongdiv msgroup msrow mscarries mscarry '
        + 'msline maction semantics annotation annotation-xml').split(' ');
    var TSL_MATHML_ATTRS = ('xmlns display displaystyle mathvariant dir class rowalign columnalign columnspacing '
        + 'rowspacing columnwidth width align lspace rspace stretchy symmetric maxsize minsize open close '
        + 'separators subscriptshift superscriptshift accent accentunder linethickness numalign denomalign '
        + 'bevelled notation selection actiontype encoding').split(' ');

    function isTslExtTextType(type) {
        return TSL_EXT_TEXT_TYPE_RE.test(String(type || ''));
    }

    /** Sanitised <math> markup for a mathml block's source, or '' when absent / invalid. */
    function sanitizeMathmlSource(source, display) {
        var raw = String(source == null ? '' : source).trim();
        if (!raw || typeof DOMParser === 'undefined' || typeof document === 'undefined') {
            return '';
        }
        if (!/<math\b/i.test(raw)) {
            raw = '<math xmlns="' + TSL_MATHML_NS + '">' + raw + '</math>';
        }
        var doc;
        try {
            doc = new DOMParser().parseFromString(raw, 'application/xml');
        } catch (e) {
            return '';
        }
        if (!doc || doc.getElementsByTagName('parsererror').length) {
            return '';
        }
        function clean(el) {
            var local = String(el.localName || '').toLowerCase();
            if (TSL_MATHML_TAGS.indexOf(local) < 0 || (el.namespaceURI && el.namespaceURI !== TSL_MATHML_NS)) {
                return null;
            }
            var out = document.createElementNS(TSL_MATHML_NS, local);
            Array.prototype.forEach.call(el.attributes || [], function (a) {
                var n = String(a.name || '').toLowerCase();
                if (TSL_MATHML_ATTRS.indexOf(n) >= 0 && n !== 'xmlns') {
                    out.setAttribute(n, a.value);
                }
            });
            if (local === 'annotation' || local === 'annotation-xml') {
                out.textContent = el.textContent || '';
                return out;
            }
            for (var c = el.firstChild; c; c = c.nextSibling) {
                if (c.nodeType === 3) {
                    out.appendChild(document.createTextNode(c.nodeValue));
                } else if (c.nodeType === 1) {
                    var k = clean(c);
                    if (!k) {
                        return null;
                    }
                    out.appendChild(k);
                }
            }
            return out;
        }
        var root = doc.documentElement;
        var safe = root && String(root.localName || '').toLowerCase() === 'math' ? clean(root) : null;
        if (!safe) {
            return '';
        }
        // §6.23 display (ruleset-validated by the caller) sets block vs inline math layout.
        if (display) {
            safe.setAttribute('display', 'block');
        } else {
            safe.removeAttribute('display');
        }
        var box = document.createElement('div');
        box.appendChild(safe);
        return box.innerHTML;
    }

    /** Inner HTML for a §6.23 block; inlineFn renders text fields (paged inlineHtml or lean). */
    function extBlockInnerHtml(block, inlineFn) {
        var type = block.type;
        var props = resolveBlockRules(block).props;
        if (type === 'mathml') {
            var math = sanitizeMathmlSource(block.source, props.display);
            // Unsupported / invalid source: show it as plain text (paragraph-like fallback).
            return math || ('<code class="studio-lean-mathml-source">' + escapeHtml(String(block.source || '')) + '</code>');
        }
        if (type === 'stage-speech') {
            return '<span class="studio-lean-stage-name">' + escapeHtml(String(block.character || '')) + '</span> '
                + '<span class="studio-lean-stage-text">' + inlineFn(block.text || '') + '</span>';
        }
        if (type === 'script-scene' && props.showSceneNumbers) {
            // Studio formatSceneHeadingPlain: the right number falls back to the left one.
            var left = String(block.sceneNumberLeft == null ? '' : block.sceneNumberLeft).trim();
            var right = String(block.sceneNumberRight == null ? '' : block.sceneNumberRight).trim() || left;
            return '<span class="studio-lean-scene-num studio-lean-scene-num--left" data-scene-number="'
                + escapeHtml(left) + '">' + escapeHtml(left) + '</span>'
                + '<span class="studio-lean-scene-text">' + inlineFn(block.text || '') + '</span>'
                + '<span class="studio-lean-scene-num studio-lean-scene-num--right" data-scene-number="'
                + escapeHtml(right) + '">' + escapeHtml(right) + '</span>';
        }
        return inlineFn(block.text || '');
    }

    function extBlockTag(type) {
        return type === 'mathml' ? 'div' : 'p';
    }

    function tablePlainCellText(cell) {
        return plainText(String(cell != null ? cell : ''));
    }

    function tableNormalizedCells(cells) {
        if (!Array.isArray(cells) || !cells.length) {
            return [];
        }
        var colN = 0;
        cells.forEach(function (row) {
            if (Array.isArray(row)) {
                colN = Math.max(colN, row.length);
            }
        });
        if (colN < 1) {
            return [];
        }
        return cells.map(function (row) {
            var r = Array.isArray(row) ? row.slice() : [];
            while (r.length < colN) {
                r.push('');
            }
            return r;
        });
    }

    /** Column is “key width” when every cell (incl. header) has fewer than 5 words. */
    function tableAnalyzeTightColumns(cells, headerRow) {
        var rows = tableNormalizedCells(cells);
        if (!rows.length || !rows[0].length) {
            return [];
        }
        var colN = rows[0].length;
        var tight = [];
        var ci;
        for (ci = 0; ci < colN; ci += 1) {
            if (colN < 2) {
                tight.push(false);
                continue;
            }
            var allShort = true;
            var ri;
            for (ri = 0; ri < rows.length; ri += 1) {
                if (!headerRow && ri === 0) {
                    /* body row */
                }
                var words = tablePlainCellText(rows[ri][ci]).trim().split(/\s+/).filter(Boolean);
                if (words.length >= 5) {
                    allShort = false;
                    break;
                }
            }
            tight.push(allShort);
        }
        return tight;
    }

    function tableLongestPlainInColumn(cells, colIndex) {
        var longest = '';
        tableNormalizedCells(cells).forEach(function (row) {
            var t = tablePlainCellText(row[colIndex]).trim();
            if (t.length > longest.length) {
                longest = t;
            }
        });
        return longest;
    }

    function planTableColWidthsEstimate(cells, headerRow, innerW) {
        var rows = tableNormalizedCells(cells);
        if (!rows.length) {
            return { widthsPx: [], tight: [] };
        }
        innerW = Math.max(120, innerW || 600);
        var tight = tableAnalyzeTightColumns(rows, headerRow);
        var colN = rows[0].length;
        var tightPx = [];
        var totalTight = 0;
        var ci;
        for (ci = 0; ci < colN; ci += 1) {
            if (!tight[ci]) {
                tightPx.push(0);
                continue;
            }
            var longest = tableLongestPlainInColumn(rows, ci);
            var est = Math.min(innerW * 0.42, Math.max(44, longest.length * 7.5 + 26));
            tightPx.push(est);
            totalTight += est;
        }
        var flexN = 0;
        for (ci = 0; ci < colN; ci += 1) {
            if (!tight[ci]) {
                flexN += 1;
            }
        }
        var flexW = Math.max(56, innerW - totalTight);
        var perFlex = flexN > 0 ? flexW / flexN : innerW / colN;
        var widths = [];
        for (ci = 0; ci < colN; ci += 1) {
            widths.push(tight[ci] ? tightPx[ci] : perFlex);
        }
        return normalizeTableColPlan({ widthsPx: widths, tight: tight }, innerW);
    }

    /** Scale column plan so sum(widths) matches the flow column (tables cannot force page wider). */
    function normalizeTableColPlan(plan, colInnerW) {
        if (!plan || !plan.widthsPx || !plan.widthsPx.length) {
            return plan;
        }
        colInnerW = Math.max(80, colInnerW || 0);
        var sum = 0;
        plan.widthsPx.forEach(function (w) {
            sum += w;
        });
        if (sum < 1 || sum <= colInnerW + 1) {
            return plan;
        }
        var scale = colInnerW / sum;
        var widths = plan.widthsPx.map(function (w) {
            return Math.max(24, Math.floor(w * scale));
        });
        var newSum = widths.reduce(function (a, b) { return a + b; }, 0);
        if (newSum > colInnerW && widths.length) {
            widths[widths.length - 1] = Math.max(24, widths[widths.length - 1] - (newSum - colInnerW));
        }
        return { widthsPx: widths, tight: plan.tight ? plan.tight.slice() : [] };
    }

    function planTableColWidthsMeasuredWith(cells, headerRow, colInnerW, measureCellFn) {
        var rows = tableNormalizedCells(cells);
        if (!rows.length) {
            return { widthsPx: [], tight: [] };
        }
        colInnerW = Math.max(80, colInnerW);
        var tight = tableAnalyzeTightColumns(rows, headerRow);
        var colN = rows[0].length;
        var tightPx = [];
        var totalTight = 0;
        var ci;
        for (ci = 0; ci < colN; ci += 1) {
            if (!tight[ci]) {
                tightPx.push(0);
                continue;
            }
            var longest = tableLongestPlainInColumn(rows, ci);
            var w = measureCellFn(longest, colInnerW);
            w = Math.min(colInnerW * 0.45, Math.max(40, w));
            tightPx.push(w);
            totalTight += w;
        }
        var flexN = 0;
        for (ci = 0; ci < colN; ci += 1) {
            if (!tight[ci]) {
                flexN += 1;
            }
        }
        var flexW = Math.max(48, colInnerW - totalTight);
        var perFlex = flexN > 0 ? flexW / flexN : colInnerW / colN;
        var widths = [];
        for (ci = 0; ci < colN; ci += 1) {
            widths.push(tight[ci] ? tightPx[ci] : perFlex);
        }
        return normalizeTableColPlan({ widthsPx: widths, tight: tight }, colInnerW);
    }

    function readerMeasureChCount(widthId) {
        if (widthId === 'narrow') {
            return 58;
        }
        if (widthId === 'wide') {
            return 76;
        }
        return 66;
    }

    /** Scroll / flow: same half-row rule as pages (cols=1 → half line measure). */
    function scrollTableColFraction(block) {
        if (blockLayoutCols(block) !== 1) {
            return 1;
        }
        return 0.5;
    }

    function measureCssWidthOnElement(el, cssWidth) {
        if (!el || typeof document === 'undefined') {
            return 0;
        }
        var probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;left:-9999px;top:0;height:0;visibility:hidden;width:' + cssWidth + ';';
        el.appendChild(probe);
        var w = probe.offsetWidth;
        el.removeChild(probe);
        return w;
    }

    /** Reader line width (--tsl-reader-measure) in px; optional half-column (cols=1). */
    function scrollTableInnerWidthPx(opts) {
        opts = opts || {};
        var colFraction = opts.colFraction == null ? 1 : opts.colFraction;
        var host = opts.hostEl;
        var prefs = getReadingPrefs();
        var ch = readerMeasureChCount(prefs.width);
        var baseW = 0;
        if (typeof document !== 'undefined') {
            var typographyEl = host && host.nodeType === 1 ? host : null;
            if (!typographyEl) {
                typographyEl = document.querySelector('.document-tsl[data-tsl-layout="scroll"] .post-lean-html-article-wrap')
                    || document.querySelector('.document-tsl[data-tsl-layout="scroll"] .studio-lean-tsl')
                    || document.querySelector('.document-tsl[data-tsl-layout="scroll"]');
            }
            if (typographyEl) {
                var wrap = typographyEl.closest('.post-lean-html-article-wrap') || typographyEl;
                if (wrap.clientWidth > 0) {
                    baseW = wrap.clientWidth;
                } else if (typographyEl.isConnected) {
                    baseW = measureCssWidthOnElement(typographyEl, ch + 'ch');
                }
            }
        }
        if (baseW < 1) {
            var fontPx = (parseInt(prefs.size, 10) || 18) * readerSizeScale(prefs.size);
            baseW = ch * fontPx * 0.5;
        }
        if (colFraction < 0.99) {
            var gap = 24;
            return Math.max(80, Math.round((baseW - gap) * colFraction));
        }
        return Math.max(120, Math.round(baseW));
    }

    function scrollTableInnerWidthForElement(table, scope) {
        if (table && table.closest) {
            var col = table.closest('.studio-lean-col');
            if (col && col.clientWidth > 0) {
                return col.clientWidth;
            }
        }
        var frac = 1;
        if (table && table.getAttribute('data-tsl-layout-cols') === '1') {
            frac = 0.5;
        }
        return scrollTableInnerWidthPx({ hostEl: scope, colFraction: frac });
    }

    function measureTableCellInColumnPx(text, colInnerW, typographyHost) {
        if (typeof document === 'undefined' || !typographyHost) {
            return Math.max(40, String(text || '').length * 7.5 + 26);
        }
        var holder = document.createElement('div');
        holder.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;';
        typographyHost.appendChild(holder);
        var col = document.createElement('div');
        col.className = 'tsl-col studio-lean-col';
        col.style.width = colInnerW + 'px';
        col.style.maxWidth = colInnerW + 'px';
        var table = document.createElement('table');
        table.className = 'tsl-block tsl-block--table studio-lean-table';
        table.style.tableLayout = 'auto';
        table.style.width = 'auto';
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.style.whiteSpace = 'nowrap';
        td.textContent = text || '\u00a0';
        tr.appendChild(td);
        table.appendChild(tr);
        col.appendChild(table);
        holder.appendChild(col);
        var w = table.offsetWidth + 2;
        typographyHost.removeChild(holder);
        return w;
    }

    function tableCellsFromDom(table) {
        var cells = [];
        if (!table || !table.querySelectorAll) {
            return cells;
        }
        table.querySelectorAll('tr').forEach(function (tr) {
            var row = [];
            tr.querySelectorAll('th, td').forEach(function (cell) {
                row.push(cell.innerHTML || '');
            });
            if (row.length) {
                cells.push(row);
            }
        });
        return cells;
    }

    function replaceTableColgroup(table, plan) {
        if (!table) {
            return;
        }
        var old = table.querySelector('colgroup');
        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }
        applyTableColgroup(table, plan);
    }

    /** Scroll layout: recompute col widths from reader measure (no row splitting). */
    function syncScrollTableColumnWidths(scope) {
        if (typeof document === 'undefined' || getTslLayout() !== 'scroll') {
            return;
        }
        var root = scope && scope.nodeType === 1 ? scope : document.querySelector('.document-tsl[data-tsl-layout="scroll"]');
        if (!root) {
            return;
        }
        var typographyHost = root.querySelector('.studio-lean-tsl') || root;
        root.querySelectorAll('table.tsl-block--table, table.studio-lean-table').forEach(function (table) {
            var innerW = scrollTableInnerWidthForElement(table, root);
            if (innerW < 1) {
                return;
            }
            var cells = tableCellsFromDom(table);
            if (!cells.length) {
                return;
            }
            var headerRow = table.getAttribute('data-tsl-table-header') === '1';
            var plan = planTableColWidthsMeasuredWith(cells, headerRow, innerW, function (text) {
                return measureTableCellInColumnPx(text, innerW, typographyHost);
            });
            replaceTableColgroup(table, plan);
        });
    }

    function applyTableColgroup(table, plan) {
        if (!table || !plan || !plan.widthsPx || !plan.widthsPx.length) {
            return;
        }
        var sum = 0;
        plan.widthsPx.forEach(function (w) {
            sum += w;
        });
        if (sum < 1) {
            return;
        }
        var cg = document.createElement('colgroup');
        plan.widthsPx.forEach(function (w, i) {
            var col = document.createElement('col');
            var pct = Math.max(1, (w / sum) * 100);
            col.style.width = pct + '%';
            if (plan.tight && plan.tight[i]) {
                col.setAttribute('data-tsl-col-tight', '1');
            }
            cg.appendChild(col);
        });
        table.insertBefore(cg, table.firstChild);
    }

    function tableColgroupHtml(plan) {
        if (!plan || !plan.widthsPx || !plan.widthsPx.length) {
            return '';
        }
        var sum = 0;
        plan.widthsPx.forEach(function (w) {
            sum += w;
        });
        if (sum < 1) {
            return '';
        }
        var html = '<colgroup>';
        plan.widthsPx.forEach(function (w, i) {
            var pct = Math.max(1, (w / sum) * 100);
            html += '<col style="width:' + pct + '%"';
            if (plan.tight && plan.tight[i]) {
                html += ' data-tsl-col-tight="1"';
            }
            html += '>';
        });
        return html + '</colgroup>';
    }

    function buildTableElement(block, opts) {
        opts = opts || {};
        var cells = tableNormalizedCells(block.cells);
        var table = document.createElement('table');
        table.className = 'tsl-block tsl-block--table';
        if (!cells.length) {
            return table;
        }
        var headerRow = resolveBlockRules(block).props.header;
        var dataStart = headerRow ? 1 : 0;
        /* Paginated tables may use multiple body rows per fragment; only the first fragment repeats
           the header row — not every slice. */
        var includeHeaderRow = headerRow && cells[0] && (
            !block._tslTableSlice || block._tslTableSlice.start === dataStart
        );
        if (includeHeaderRow) {
            table.setAttribute('data-tsl-table-header', '1');
        }
        table.setAttribute('data-tsl-layout-cols', String(blockLayoutCols(block)));
        if (block._tslContinued) {
            table.classList.add('tsl-block--continued');
            table.classList.add('tsl-block--table-part');
        }
        var plan = block._tslTableColPlan;
        if (!plan) {
            plan = planTableColWidthsEstimate(cells, headerRow, opts.innerWidthPx);
        }
        applyTableColgroup(table, plan);
        var rowStart = block._tslTableSlice ? block._tslTableSlice.start : (headerRow ? 1 : 0);
        var rowEnd = block._tslTableSlice ? block._tslTableSlice.end : cells.length;
        if (includeHeaderRow) {
            table.appendChild(buildTableTr(cells[0], true));
        }
        var ri;
        for (ri = rowStart; ri < rowEnd; ri += 1) {
            if (headerRow && ri === 0) {
                continue;
            }
            table.appendChild(buildTableTr(cells[ri], false));
        }
        stampBlockMeta(table, block);
        return table;
    }

    function buildTableTr(row, isHeader) {
        var tr = document.createElement('tr');
        row.forEach(function (cell) {
            var cellEl = document.createElement(isHeader ? 'th' : 'td');
            cellEl.innerHTML = inlineHtml(cell != null ? String(cell) : '');
            tr.appendChild(cellEl);
        });
        return tr;
    }

    /**
     * Render one block: build its element, then let the spec ruleset map the block's
     * validated properties to CSS rule classes (TSL_BLOCK_RULES → tsl.css).
     */
    var FULL_PAGE_LAYOUTS = {
        basic: 1, title: 1, 'title-page': 1, copyright: 1, dedication: 1, epigraph: 1, vignette: 1
    };
    var FULL_PAGE_SLOT_FIELDS = [
        'text', 'top', 'bottom', 'title', 'author', 'edition', 'colophon',
        'copyright', 'disclaimer', 'quote', 'attribution'
    ];

    function fullPageLayout(block) {
        var layout = String(block && block.layout || 'basic');
        return FULL_PAGE_LAYOUTS[layout] ? layout : 'basic';
    }

    function fullPageSlotText(block, field) {
        if (!block) {
            return '';
        }
        if (block[field] != null && String(block[field]).trim() !== '') {
            return String(block[field]);
        }
        var layout = fullPageLayout(block);
        if (field === 'text' && (layout === 'title' || layout === 'dedication' || layout === 'basic')) {
            return String(block.text || '');
        }
        if (field === 'title' && layout === 'title-page' && block.text) {
            return String(block.text);
        }
        return '';
    }

    function fullPageInline(text, header, readMode, lean) {
        if (lean) {
            return leanInlineHtml(text, header, readMode);
        }
        return inlineHtml(text);
    }

    function fullPageSlotMarkup(slot, html, tag) {
        if (!plainText(html) && slot !== 'logo') {
            return '';
        }
        var el = tag || 'div';
        return '<' + el + ' class="tsl-full-page-slot tsl-full-page-slot--' + slot
            + ' studio-lean-full-page-slot" data-slot="' + slot + '">' + html + '</' + el + '>';
    }

    function percentWidth(raw, fallback) {
        var n = Number(raw);
        if (!isFinite(n)) {
            return fallback;
        }
        return Math.max(12, Math.min(100, Math.round(n)));
    }

    function vignetteImgHtml(block) {
        var src = String(block && block.src || '').trim();
        if (!src) {
            return '';
        }
        var width = percentWidth(block.width, 40);
        return '<img class="tsl-full-page-vignette studio-lean-full-page-vignette" data-slot="vignette" data-vignette-width="'
            + width + '" style="width:' + width + '%" src="' + escapeHtml(src) + '" alt="">';
    }

    function headpieceImgHtml(block) {
        var src = String(block && block.headpiece || '').trim();
        if (!src) {
            return '';
        }
        var width = percentWidth(block.headpieceWidth, 32);
        return '<img class="tsl-h1-headpiece studio-lean-h1-headpiece" alt="" data-headpiece-width="'
            + width + '" style="width:' + width + '%" src="' + escapeHtml(src) + '">';
    }

    function fullPageInnerHtml(block, header, readMode, lean) {
        var layout = fullPageLayout(block);
        var html = '';
        var slot;
        if (layout === 'title-page') {
            html += '<div class="tsl-full-page-slot tsl-full-page-slot--top studio-lean-full-page-slot" data-slot="top">'
                + fullPageInline(fullPageSlotText(block, 'top'), header, readMode, lean) + '</div>';
            html += '<div class="tsl-full-page-slot tsl-full-page-slot--center studio-lean-full-page-slot" data-slot="center">';
            html += fullPageSlotMarkup('title', fullPageInline(fullPageSlotText(block, 'title'), header, readMode, lean));
            html += fullPageSlotMarkup('author', fullPageInline(fullPageSlotText(block, 'author'), header, readMode, lean));
            html += '</div>';
            html += '<div class="tsl-full-page-slot tsl-full-page-slot--bottom studio-lean-full-page-slot" data-slot="bottom">';
            html += fullPageSlotMarkup('imprint', fullPageInline(fullPageSlotText(block, 'bottom'), header, readMode, lean));
            if (block.logo) {
                var logoW = Number(block.logoWidth);
                if (!isFinite(logoW)) logoW = 40;
                logoW = Math.max(12, Math.min(100, Math.round(logoW)));
                html += '<img class="tsl-full-page-logo studio-lean-full-page-logo" data-slot="logo" data-logo-width="'
                    + logoW + '" style="width:' + logoW + '%" src="'
                    + escapeHtml(block.logo) + '" alt="">';
            }
            html += '</div>';
            return html;
        }
        if (layout === 'copyright') {
            var notice = fullPageSlotText(block, 'text');
            if (!plainText(notice) && block.colophon) {
                notice = String(block.colophon);
            }
            html += fullPageSlotMarkup('edition', fullPageInline(fullPageSlotText(block, 'edition'), header, readMode, lean));
            html += fullPageSlotMarkup('text', fullPageInline(notice, header, readMode, lean));
            html += fullPageSlotMarkup('copyright', fullPageInline(fullPageSlotText(block, 'copyright'), header, readMode, lean));
            html += fullPageSlotMarkup('disclaimer', fullPageInline(fullPageSlotText(block, 'disclaimer'), header, readMode, lean));
            return html;
        }
        if (layout === 'epigraph') {
            html += fullPageSlotMarkup('quote', fullPageInline(fullPageSlotText(block, 'quote') || fullPageSlotText(block, 'text'), header, readMode, lean), 'blockquote');
            html += fullPageSlotMarkup('attribution', fullPageInline(fullPageSlotText(block, 'attribution'), header, readMode, lean));
            return html;
        }
        if (layout === 'vignette') {
            return vignetteImgHtml(block);
        }
        html = '<div class="tsl-full-page-inner studio-lean-full-page-inner" data-slot="text">'
            + fullPageInline(fullPageSlotText(block, 'text'), header, readMode, lean) + '</div>';
        return html;
    }

    function takeFullPageFromLean(block, host) {
        if (!block || !host) {
            return;
        }
        var root = host.querySelector('.studio-lean-full-page, .tsl-block--full-page') || host;
        var layout = blockPropFromMarkup(root, 'full-page', 'layout') || 'basic';
        block.layout = FULL_PAGE_LAYOUTS[layout] ? layout : 'basic';
        if (block.layout === 'basic') {
            delete block.layout;
        }
        FULL_PAGE_SLOT_FIELDS.forEach(function (field) {
            var slotName = field === 'bottom' ? 'imprint' : field;
            var slot = root.querySelector('[data-slot="' + slotName + '"]');
            if (!slot && field === 'text') {
                slot = root.querySelector('.studio-lean-full-page-inner, .tsl-full-page-inner');
            }
            if (!slot && field === 'quote') {
                slot = root.querySelector('[data-slot="quote"]');
            }
            if (slot && plainText(slot.innerHTML)) {
                block[field] = slot.innerHTML;
            }
        });
        if (block.layout === 'title' || block.layout === 'dedication' || block.layout === 'epigraph') {
            if (!block.text) {
                var main = root.querySelector('[data-slot="title"], [data-slot="dedication"], [data-slot="quote"]');
                if (main) {
                    block.text = main.innerHTML;
                }
            }
        }
        if (block.layout === 'copyright' && block.colophon && !plainText(block.text || '')) {
            block.text = block.colophon;
            delete block.colophon;
        }
        if (block.layout === 'vignette') {
            var vignette = root.querySelector('[data-slot="vignette"]');
            if (vignette && vignette.getAttribute('src')) {
                block.src = vignette.getAttribute('src');
                var vignetteW = Number(vignette.getAttribute('data-vignette-width') || String(vignette.style.width || '').replace('%', ''));
                if (isFinite(vignetteW) && Math.round(vignetteW) !== 40) {
                    block.width = Math.max(12, Math.min(100, Math.round(vignetteW)));
                }
            }
            delete block.text;
        }
        var logo = root.querySelector('[data-slot="logo"]');
        if (logo && logo.getAttribute('src')) {
            block.logo = logo.getAttribute('src');
            var logoW = Number(logo.getAttribute('data-logo-width') || String(logo.style.width || '').replace('%', ''));
            if (isFinite(logoW) && logoW !== 40) {
                block.logoWidth = Math.max(12, Math.min(100, Math.round(logoW)));
            }
        }
        var fpInner = root.querySelector('.studio-lean-full-page-inner, .tsl-full-page-inner');
        if (fpInner && (!block.layout || block.layout === 'basic')) {
            block.text = fpInner.innerHTML;
        }
        if (block.layout && block.layout !== 'basic' && block.layout !== 'title' && block.layout !== 'dedication') {
            var textSlot = root.querySelector('[data-slot="text"]');
            if (textSlot && plainText(textSlot.innerHTML)) {
                block.text = textSlot.innerHTML;
            } else if (block.text && /studio-lean-full-page|tsl-block--full-page|data-slot=/.test(block.text)) {
                delete block.text;
            }
        }
    }

    function renderBlock(b, ctx) {
        return applyBlockRules(renderBlockElement(b, ctx), b);
    }

    function renderBlockElement(b, ctx) {
        tslFnCtx.currentBlock = b;
        tslFnCtx.occIndex = 0;
        var type = b.type;
        var el;
        if (type === 'divider') {
            el = document.createElement('hr');
            el.className = 'tsl-block tsl-block--divider';
            return el;
        }
        if (type === 'front-cover' || type === 'back-cover') {
            el = document.createElement('figure');
            el.className = 'tsl-block tsl-block--' + type;
            if (b.src) {
                var coverImg = document.createElement('img');
                coverImg.src = b.src;
                coverImg.alt = '';
                el.appendChild(coverImg);
            }
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'full-page') {
            el = document.createElement('div');
            el.className = 'tsl-block tsl-block--full-page';
            el.innerHTML = fullPageInnerHtml(b, ctx && ctx.header, ctx && ctx.readMode, false);
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'column') {
            el = document.createElement('div');
            el.className = 'tsl-block tsl-block--column';
            el.setAttribute('data-side', b.side === 'right' ? 'right' : 'left');
            var kids = Array.isArray(b.blocks) ? b.blocks : [];
            kids.forEach(function (child) {
                if (child) {
                    el.appendChild(renderBlock(child, ctx));
                }
            });
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'comic-page') {
            el = document.createElement('section');
            el.className = 'tsl-block tsl-block--comic-page studio-lean-comic-page';
            el.setAttribute('style', comicPageAspectStyle(b));
            el.innerHTML = comicPageContentHtml(b);
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'toc') {
            el = buildTocNavElement(b, collectTocEntries(ctx && ctx.allBlocks ? ctx.allBlocks : [], b), null);
            return el;
        }
        if (type === 'image-index') {
            el = renderImageIndexNav(b, ctx && ctx.allBlocks ? ctx.allBlocks : [], null);
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'index') {
            el = renderBookIndexNav(b, ctx && ctx.allBlocks ? ctx.allBlocks : [], null);
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'footnotes') {
            return renderFootnotesElement(b, ctx);
        }
        if (type === 'poetry') {
            return renderPoetryElement(b);
        }
        if (type === 'manuscript-title') {
            el = document.createElement('section');
            el.className = 'tsl-block tsl-block--manuscript-title studio-lean-manuscript-title';
            var mp = document.createElement('div');
            mp.className = 'studio-lean-manuscript-page';
            mp.innerHTML = inlineHtml(b.title || b.text || '');
            el.appendChild(mp);
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'image') {
            var fig = document.createElement('figure');
            fig.className = 'tsl-block tsl-block--image tsl-figure';
            if (b.src) {
                var frame = document.createElement('div');
                frame.className = 'tsl-image-frame studio-lean-image-frame';
                var img = document.createElement('img');
                img.src = b.src;
                img.alt = b.caption || '';
                applyIntrinsicImageBox(img, b.src);
                applyImageViewToImg(img, b.imageView);
                frame.appendChild(img);
                fig.appendChild(frame);
            }
            if (b.caption) {
                var cap = document.createElement('figcaption');
                cap.innerHTML = inlineHtml(b.caption);
                fig.appendChild(cap);
            }
            stampBlockMeta(fig, b);
            return fig;
        }
        if (type === 'colophon') {
            var coloFig = document.createElement('figure');
            coloFig.className = 'tsl-block tsl-block--colophon';
            if (b.src) {
                var coloImg = document.createElement('img');
                coloImg.src = b.src;
                coloImg.alt = '';
                applyIntrinsicImageBox(coloImg, b.src);
                coloFig.appendChild(coloImg);
            }
            stampBlockMeta(coloFig, b);
            return coloFig;
        }
        if (type === 'paywall') {
            el = document.createElement('aside');
            el.className = 'tsl-block tsl-block--paywall studio-lean-paywall';
            el.setAttribute('role', 'note');
            var pw = document.createElement('p');
            pw.className = 'studio-lean-paywall-message';
            pw.innerHTML = inlineHtml(b.text || '');
            el.appendChild(pw);
            stampBlockMeta(el, b);
            return el;
        }
        if (type === 'code') {
            el = document.createElement('pre');
            el.className = 'tsl-block tsl-block--code studio-lean-code';
            var codeEl = document.createElement('code');
            codeEl.textContent = codePlainText(b.text);
            el.appendChild(codeEl);
            if (b.caption) {
                var codeFig = document.createElement('figure');
                codeFig.className = 'tsl-block tsl-block--code-wrap studio-lean-code-wrap';
                codeFig.appendChild(el);
                var codeCap = document.createElement('figcaption');
                codeCap.className = 'tsl-code-caption';
                codeCap.textContent = codePlainText(b.caption);
                codeFig.appendChild(codeCap);
                stampBlockMeta(codeFig, b);
                return codeFig;
            }
            return el;
        }
        if (type === 'table' && Array.isArray(b.cells)) {
            return buildTableElement(b, ctx);
        }
        if (type === 'aside') {
            el = document.createElement('aside');
            el.className = 'tsl-block tsl-block--aside';
            // §6.8 icon through the ruleset (default light-bulb; blank → default).
            var asideIcon = resolveBlockRules(b).props.icon;
            if (asideIcon) {
                var ic = document.createElement('span');
                ic.className = 'tsl-aside-icon';
                ic.setAttribute('aria-hidden', 'true');
                ic.textContent = asideIcon;
                el.appendChild(ic);
            }
            var inner = document.createElement('div');
            inner.innerHTML = blockInlineHtml(b);
            el.appendChild(inner);
            return el;
        }
        if (TSL_EXT_TYPE_RE.test(type)) {
            // §6.23: per-type class (shared with lean) + ruleset flags via applyBlockRules.
            el = document.createElement(extBlockTag(type));
            el.className = 'tsl-block tsl-block--' + type + ' studio-lean-' + type;
            el.innerHTML = extBlockInnerHtml(b, inlineHtml);
            stampBlockMeta(el, b);
            return el;
        }
        var tag = type === 'title' ? 'h1' : (type === 'paragraph' || type === 'subtitle' ? 'p' : type);
        if (!/^(title|subtitle|paragraph|h1|h2|h3|quote)$/.test(type)) {
            tag = 'div';
        }
        el = document.createElement(tag);
        el.className = 'tsl-block tsl-block--' + type;
        if (type === 'title') {
            el.setAttribute('role', 'doc-title');
        } else if (type === 'subtitle') {
            el.setAttribute('role', 'doc-subtitle');
        }
        var inner = blockInlineHtml(b);
        if (type === 'paragraph' && b && !b._tslInlineHtml && /\n/.test(String(b.text || ''))) {
            inner = String(b.text || '').split(/\n/).map(function (part) {
                return inlineHtml(part);
            }).join('<br>');
        }
        if (type === 'paragraph') {
            // Same cap builder as Scroll; null when dropCap is off / text is empty / pre-baked.
            var dcInner = buildDropCapInner(inner, b,
                ctx && ctx.header && ctx.header.typography && ctx.header.typography.lineHeight);
            if (dcInner) {
                inner = dcInner;
            }
        }
        if (b._tslContinued) {
            el.classList.add('tsl-block--continued');
        }
        if (type === 'h1' && b.headpiece) {
            inner = headpieceImgHtml(b) + inner;
        }
        if (/^h[1-3]$/.test(type)) {
            var hp = headingDisplayPrefix(b);
            if (hp) {
                // data-heading-number comes from the ruleset (h1–h3 number → attr) in applyBlockRules.
                var plain = blockPlainText(b);
                var prefPlain = hp.trim();
                if (plain.indexOf(prefPlain) !== 0 && plain.indexOf(prefPlain.replace(/\.$/, '')) !== 0) {
                    inner = escapeHtml(hp) + inner;
                }
            }
        }
        el.innerHTML = inner;
        appendDeckSlot(el, b, ctx && ctx.header, ctx && ctx.readMode, false);
        stampBlockMeta(el, b);
        return el;
    }

    function round1(n) {
        return Math.round(n * 10) / 10;
    }

    function round2(n) {
        return Math.round(n * 100) / 100;
    }

    var DC_CAP_HEIGHT = 0.703;

    // Drop-cap float box = exactly dropCap.lines body lines (lines × lineHeight), so text
    // wraps beside the cap for that many lines. The cap is sized so its cap height equals
    // that box (dcFloatMetrics), i.e. box = cap-size × cap-height ratio. A letter cap sets
    // font-size to the cap size, so there the box is ratio × 1em; a glyph cap keeps the
    // paragraph font-size. Values are the --ts-dc-* variables (sized by dcInlineStyle).
    var DC_BOX_HEIGHT_LETTER = 'calc(var(--ts-dc-cap-height-ratio) * 1em)';
    var DC_BOX_HEIGHT_GLYPH = 'calc(var(--ts-dc-cap-size) * var(--ts-dc-cap-height-ratio))';

    var NUMHEAD_MODES = { numerals: 'numerals', roman: 'roman' };

    function normalizeNumheadingsMode(mode) {
        var m = String(mode || '').toLowerCase().trim();
        return m === NUMHEAD_MODES.numerals || m === NUMHEAD_MODES.roman ? m : null;
    }

    function headingNumberLabel(raw) {
        var n = String(raw == null ? '' : raw).trim();
        if (!n) {
            return '';
        }
        return n.charAt(n.length - 1) === '.' ? n : n + '.';
    }

    function headingDisplayPrefix(block) {
        // The outline label as the ruleset formats it (h1–h3 number rule; lab-overridable).
        var label = blockRuleText(block, 'number');
        return label ? label + ' ' : '';
    }

    function headingBodyHtml(block, header, readMode) {
        var body = leanInlineHtml(block.text, header, readMode);
        var pref = headingDisplayPrefix(block);
        if (!pref) {
            return body;
        }
        var plain = plainText(block.text);
        var prefPlain = pref.trim();
        if (plain.indexOf(prefPlain) === 0) {
            return body;
        }
        if (plain.indexOf(prefPlain.replace(/\.$/, '')) === 0) {
            return body;
        }
        return escapeHtml(pref) + body;
    }

    function deckFieldForType(type) {
        if (type === 'title') {
            return 'subtitle';
        }
        if (type === 'h1' || type === 'h2' || type === 'h3') {
            return 'subheading';
        }
        return '';
    }

    function deckInlineHtml(block, header, readMode, lean) {
        var field = deckFieldForType(block && block.type);
        if (!field) {
            return '';
        }
        var raw = block[field];
        if (raw == null || String(raw).trim() === '') {
            return '';
        }
        if (lean) {
            return leanInlineHtml(raw, header, readMode);
        }
        return inlineHtml(raw);
    }

    function deckSlotHtml(block, header, readMode, lean) {
        var html = deckInlineHtml(block, header, readMode, lean);
        if (!plainText(html)) {
            return '';
        }
        var cls = 'tsl-subslot' + (block.type === 'title' ? ' tsl-subslot--title studio-lean-subtitle' : ' tsl-subslot--heading');
        var role = block.type === 'title' ? ' role="doc-subtitle"' : '';
        return '<span class="' + cls + '"' + role + '>' + html + '</span>';
    }

    function appendDeckSlot(el, block, header, readMode, lean) {
        if (!el || !block) {
            return;
        }
        var html = deckSlotHtml(block, header, readMode, lean);
        if (!html) {
            return;
        }
        var wrap = document.createElement('span');
        wrap.innerHTML = html;
        if (wrap.firstChild) {
            el.appendChild(wrap.firstChild);
        }
    }

    function takeDeckFromLeanClone(el, type) {
        var field = deckFieldForType(type);
        if (!field || !el) {
            return { text: el ? el.innerHTML : '', deck: '' };
        }
        var clone = el.cloneNode(true);
        clone.querySelectorAll('img.tsl-h1-headpiece, img.studio-lean-h1-headpiece').forEach(function (img) {
            if (img.parentNode) {
                img.parentNode.removeChild(img);
            }
        });
        var slot = clone.querySelector('.tsl-subslot');
        var deck = '';
        if (slot) {
            deck = slot.innerHTML;
            slot.parentNode.removeChild(slot);
        }
        return { text: clone.innerHTML, deck: deck };
    }

    function leanHeadingIdAttr(block) {
        var aid = headingAnchorId(block);
        return aid ? ' id="' + escapeHtml(aid) + '"' : '';
    }

    function leanTocBlockHtml(block, blocks, header, readMode, pageByBlockId) {
        var entries = collectTocEntries(blocks, block);
        var titleHtml = '<div class="studio-lean-list-title">' + escapeHtml(listBlockTitle(block, 'Table of Contents')) + '</div>';
        if (!entries.length) {
            return '<nav class="studio-lean-toc tsl-toc" aria-label="Table of contents">'
                + titleHtml
                + '<p class="studio-lean-toc-empty">No headings to include.</p></nav>';
        }
        var leader = blockRuleProp(block, 'toc', 'leader');
        var html = '<nav class="studio-lean-toc tsl-toc" aria-label="Table of contents">' + titleHtml + '<ul class="studio-lean-toc-list">';
        entries.forEach(function (e) {
            var cls = 'studio-lean-toc-item studio-lean-toc-item--h' + e.level;
            html += '<li class="' + cls + '"><a class="studio-lean-toc-link" href="#'
                + escapeHtml(headingAnchorId({ id: e.id })) + '">';
            html += '<span class="studio-lean-toc-label">' + escapeHtml(e.text) + '</span>';
            if (leader !== '') {
                html += '<span class="studio-lean-toc-leader" aria-hidden="true">'
                    + escapeHtml(leader.repeat(160)) + '</span>';
            }
            if (pageByBlockId && pageByBlockId[e.id] != null) {
                html += '<span class="studio-lean-toc-page">' + escapeHtml(String(pageByBlockId[e.id])) + '</span>';
            }
            html += '</a></li>';
        });
        return html + '</ul></nav>';
    }

    function leanImageIndexBlockHtml(block, blocks, header, readMode, imagePageById) {
        var title = listBlockTitle(block, 'Image Index');
        var leader = blockRuleProp(block, 'image-index', 'leader');
        var entries = collectImageIndexEntries(blocks);
        var html = '<section class="studio-lean-image-index tsl-image-index">'
            + '<div class="studio-lean-list-title">' + escapeHtml(title) + '</div>';
        if (!entries.length) {
            return html + '<p class="studio-lean-image-index-empty">No images in the document yet.</p></section>';
        }
        html += '<ol class="studio-lean-image-index-list">';
        entries.forEach(function (e, idx) {
            var label = e.caption || ('Image ' + (idx + 1));
            html += '<li class="studio-lean-image-index-item">';
            html += '<span class="studio-lean-image-index-label">' + escapeHtml(label) + '</span>';
            if (leader !== '') {
                html += '<span class="studio-lean-image-index-leader" aria-hidden="true">'
                    + escapeHtml(leader.repeat(160)) + '</span>';
            }
            if (imagePageById && e.id && imagePageById[e.id] != null) {
                html += '<span class="studio-lean-image-index-page">'
                    + escapeHtml(String(imagePageById[e.id])) + '</span>';
            }
            html += '</li>';
        });
        return html + '</ol></section>';
    }

    function toRoman(n) {
        n = Math.floor(Number(n) || 0);
        if (n < 1) {
            return '0';
        }
        if (n > 3999) {
            return String(n);
        }
        var map = [
            ['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90],
            ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]
        ];
        var out = '';
        var i;
        for (i = 0; i < map.length; i += 1) {
            while (n >= map[i][1]) {
                out += map[i][0];
                n -= map[i][1];
            }
        }
        return out;
    }

    function formatOutlineNumber(counters, level, mode) {
        var parts = [];
        var L;
        for (L = 1; L <= level; L += 1) {
            var v = counters[L - 1];
            if (L === 1 && v === 0 && level > 1) {
                v = 1;
            }
            if (mode === NUMHEAD_MODES.roman && L === 1) {
                parts.push(toRoman(v));
            } else {
                parts.push(String(v));
            }
        }
        return parts.join('.');
    }

    function ensureHeadingNumbers(blocks, header) {
        if (!Array.isArray(blocks)) {
            return;
        }
        var mode = normalizeNumheadingsMode(header && header.numheadings);
        if (!mode) {
            return;
        }
        var counters = [0, 0, 0];
        blocks.forEach(function (b) {
            if (!b) {
                return;
            }
            var m = /^h([1-3])$/.exec(b.type || '');
            if (!m) {
                return;
            }
            if (!plainText(b.text)) {
                if (b.number != null) {
                    delete b.number;
                }
                return;
            }
            if (b.number != null && String(b.number).trim() !== '') {
                return;
            }
            var level = parseInt(m[1], 10);
            counters[level - 1] += 1;
            for (var j = level; j < 3; j += 1) {
                counters[j] = 0;
            }
            b.number = formatOutlineNumber(counters, level, mode);
        });
    }

    var DC_TEXT_INSET = 0.04;
    var DC_OPTICAL_HANG = 0.065;
    var DROP_CAP_GLYPHS = {
        horticulture: {
            W: '<svg class="be-dc-glyph-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 88" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 82V14c0-2 1-3 3-3h4l18 42 18-42h4c2 0 3 1 3 3v68h-8V38L32 82h-8L16 38v44H8zm28-58c-6 0-10 4-10 10v4c0 6 4 10 10 10s10-4 10-10v-4c0-6-4-10-10-10zm0 6c2 0 4 2 4 4v4c0 2-2 4-4 4s-4-2-4-4v-4c0-2 2-4 4-4z"/><path fill="currentColor" opacity="0.85" d="M2 76c4-8 10-12 18-12 6 0 11 3 14 8l-3 4c-2-3-5-5-9-5-5 0-9 3-12 9l-8-4z"/></svg>'
        },
        gothic: {
            W: '<svg class="be-dc-glyph-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4 92V4h10l14 52V4h8v88h-10L12 36v56H4zm22 0V28l-8-24h9l7 22 7-22h9l-8 24v64h-8zm18 0V4h10l8 34 8-34h10v88h-8V32l-10 38h-6l-10-38v60h-8z"/></svg>'
        }
    };

    function parseDropCapComment(raw) {
        if (raw == null || raw === '') {
            return null;
        }
        if (typeof raw === 'object') {
            return normalizeDropCap(raw);
        }
        try {
            return normalizeDropCap(JSON.parse(String(raw)));
        } catch (e1) {
            var n = parseInt(raw, 10);
            if (n >= 1 && n <= 3) {
                return normalizeDropCap(n);
            }
        }
        return null;
    }

    function normalizeDropCap(raw) {
        if (raw == null || raw === false || raw === 0 || raw === '0') {
            return null;
        }
        if (typeof raw === 'number') {
            return { lines: Math.max(1, Math.min(3, raw | 0)), style: 'normal', characters: 1,
                includeLeadingPunctuation: true, spacingEm: 0.08, opticalMargin: true,
                alignBaseline: true, uppercase: false, variant: 'default' };
        }
        var o = raw && typeof raw === 'object' ? raw : {};
        var capStyle = o.capStyle == null || o.capStyle === '' || o.capStyle === 'letter' || o.capStyle === 'none'
            ? null : String(o.capStyle).toLowerCase();
        if (capStyle && capStyle !== 'horticulture' && capStyle !== 'gothic') {
            capStyle = null;
        }
        return {
            lines: Math.max(1, Math.min(3, parseInt(o.lines, 10) || 2)),
            style: o.style === 'small-caps' ? 'small-caps' : 'normal',
            characters: Math.max(1, Math.min(8, parseInt(o.characters, 10) || 1)),
            includeLeadingPunctuation: o.includeLeadingPunctuation !== false,
            spacingEm: Math.max(0, Math.min(0.5, Number(o.spacingEm) || 0.08)),
            opticalMargin: o.opticalMargin !== false,
            alignBaseline: o.alignBaseline !== false,
            uppercase: !!o.uppercase,
            variant: o.variant === 'chapter' || o.variant === 'emphasis' ? o.variant : 'default',
            capStyle: capStyle
        };
    }

    function dcFloatMetrics(spec, lineHeight) {
        var lh = Math.max(1, Math.min(3, Number(lineHeight) || 1.55));
        var lines = spec.lines;
        var capFontSizeEm = (lines * lh) / DC_CAP_HEIGHT;
        var marginRightEm = spec.spacingEm;
        var marginLeftEm = (spec.opticalMargin ? -(DC_OPTICAL_HANG * capFontSizeEm) : 0) + DC_TEXT_INSET;
        return {
            capFontSizeEm: capFontSizeEm,
            marginRightEm: marginRightEm,
            marginLeftEm: Math.max(0, marginLeftEm),
            marginTopEm: 0,
            lines: lines
        };
    }

    function dcInlineStyle(metrics) {
        return '--ts-dc-cap-size:' + metrics.capFontSizeEm.toFixed(5) + 'em;'
            + '--ts-dc-margin-right:' + metrics.marginRightEm.toFixed(5) + 'em;'
            + '--ts-dc-margin-left:' + metrics.marginLeftEm.toFixed(5) + 'em;'
            + '--ts-dc-margin-top:' + metrics.marginTopEm.toFixed(5) + 'em;'
            + '--ts-dc-lines:' + metrics.lines + ';'
            + '--ts-dc-cap-height-ratio:' + DC_CAP_HEIGHT + ';';
    }

    function lookupDropCapGlyph(capStyle, letter) {
        if (!capStyle || !letter) {
            return null;
        }
        var style = DROP_CAP_GLYPHS[capStyle];
        if (!style) {
            return null;
        }
        var key = String(letter).charAt(0).toUpperCase();
        return style[key] || null;
    }

    function splitDropCapPlain(plain, spec) {
        var text = String(plain || '');
        if (!text.trim()) {
            return { cap: '', rest: text };
        }
        var work = text;
        var prefix = '';
        if (spec.includeLeadingPunctuation) {
            var m = work.match(/^[\s"'“‘«(\[{]+/);
            if (m) {
                prefix = m[0];
                work = work.slice(prefix.length);
            }
        }
        var graphemes = Array.from(work);
        var n = Math.max(1, Math.min(8, spec.characters | 0));
        var cap = prefix + graphemes.slice(0, n).join('');
        var rawLength = cap.length;
        var rest = graphemes.slice(n).join('');
        if (spec.uppercase) {
            cap = cap.toLocaleUpperCase();
        }
        return { cap: cap, rest: rest, rawLength: rawLength };
    }

    function buildDropCapLeanInner(paraInlineHtml, block, header) {
        return buildDropCapInner(paraInlineHtml, block, header && header.typography && header.typography.lineHeight);
    }

    /**
     * Drop-cap inner HTML shared by Scroll (lean) and Pages: cap span + studio-dropcap-rest.
     * The cap letters come from the paragraph's text; the rest keeps the paragraph's inline
     * HTML (bold, italic, links…) with those letters removed.
     */
    function buildDropCapInner(paraInlineHtml, block, lineHeight) {
        // paragraph.dropCap / dropCapMarkup come from the ruleset (normalised Studio object).
        var dcProps = resolveBlockRules(block).props;
        var spec = dcProps.dropCap || null;
        if (spec === null || dcProps.dropCapMarkup) {
            return null;
        }
        var holder = document.createElement('div');
        holder.innerHTML = paraInlineHtml;
        var text = holder.textContent || '';
        var lead = text.length - text.replace(/^\s+/, '').length;
        var plain = text.slice(lead);
        if (!plain.trim()) {
            return null;
        }
        var parts = splitDropCapPlain(plain, spec);
        if (!parts.cap) {
            return null;
        }
        var metrics = dcFloatMetrics(spec, lineHeight || 1.55);
        var style = dcInlineStyle(metrics);
        var capClass = 'dropcap studio-dropcap studio-dc-variant-' + spec.variant;
        if (spec.style === 'small-caps') {
            capClass += ' be-dc-small-caps';
        }
        var glyph = lookupDropCapGlyph(spec.capStyle, parts.cap);
        var capHtml;
        if (glyph) {
            capClass += ' be-dc-glyph-cap be-dc-cap-style-' + spec.capStyle;
            capHtml = '<span class="' + capClass + '" style="' + style
                + 'float:left;line-height:1;color:inherit;height:' + DC_BOX_HEIGHT_GLYPH + ';" aria-hidden="true">'
                + glyph + '</span>';
        } else {
            capHtml = '<span class="' + capClass + '" style="' + style
                + 'float:left;line-height:var(--ts-dc-cap-height-ratio);color:inherit;font-size:var(--ts-dc-cap-size);'
                + 'height:' + DC_BOX_HEIGHT_LETTER + ';" aria-hidden="true">'
                + escapeHtml(parts.cap) + '</span>';
        }
        removeLeadingTextChars(holder, lead + parts.rawLength);
        return capHtml + '<span class="studio-dropcap-rest">' + holder.innerHTML + '</span>';
    }

    /**
     * Lean text blocks (title, h1–h3, paragraph, quote, todo, aside) always carry their
     * align rule class — including align-left — so the block keeps its own alignment
     * inside hosts that set a different text-align (matches the former inline style).
     */
    function leanTextRuleAttrs(block, baseClasses) {
        return leanRuleAttrs(block, baseClasses, { emitDefaults: true });
    }

    function leanFieldCtx(header) {
        return {
            pageNo: null,
            pageCount: 1,
            side: 'any',
            values: mergeFieldValues(header),
            runningHeader: '',
            version: (header && header._tslViewVersion) || tslPublishedVersionLabel(header),
            keepVersionToken: !!(header && header._tslKeepVersionToken)
        };
    }

    function leanInlineHtml(text, header, readMode) {
        var raw = String(text || '');
        if (!readMode) {
            return inlineHtml(formatQuotesForReader(raw, header));
        }
        return inlineHtml(formatQuotesForReader(resolveFields(raw, leanFieldCtx(header)), header));
    }

    /** Lean / reader: escape attribute and text fragments for comic HTML strings. */
    function escComicHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    var COMIC_KEYS = ['t', 'r', 'b', 'l'];
    var COMIC_NORMALS = { t: [0, 1], r: [-1, 0], b: [0, -1], l: [1, 0] };
    /** Bubble types that may render a tail (studio comic-page.js). */
    var COMIC_OVERLAY_TAIL_TYPES = ['speech', 'oval', 'rect', 'whisper', 'cloud', 'shout', 'spiky'];

    function comicClamp(v, a, b) {
        return Math.min(b, Math.max(a, v));
    }

    function comicPct(n, total) {
        var t = Number(total);
        if (!isFinite(t) || t === 0) {
            return '0%';
        }
        return (Math.round((Number(n) / t) * 100000) / 1000) + '%';
    }

    function comicImageSrc(images, ref) {
        var r = String(ref || '');
        if (!r) {
            return '';
        }
        if (images && typeof images === 'object' && typeof images[r] === 'string') {
            return images[r];
        }
        if (r.indexOf('data:image/') === 0 || /^https?:\/\//i.test(r)) {
            return r;
        }
        return '';
    }

    function comicRepairImageView(v) {
        var x = Number(v && v.x);
        var y = Number(v && v.y);
        var scale = Number(v && v.scale);
        scale = comicClamp(isFinite(scale) && scale > 0 ? scale : 1, 0.25, 8);
        var lim = 120 * scale;
        return {
            x: comicClamp(isFinite(x) ? x : 0, -lim, lim),
            y: comicClamp(isFinite(y) ? y : 0, -lim, lim),
            scale: scale
        };
    }

    function comicImageTransform(view) {
        var v = comicRepairImageView(view);
        return 'translate(' + v.x + '%,' + v.y + '%) scale(' + v.scale + ')';
    }

    function comicEdgePoints(S, E, N, cfg) {
        var dx = E[0] - S[0];
        var dy = E[1] - S[1];
        var len = Math.hypot(dx, dy) || 1;
        var style = cfg.bleed ? 'straight' : (cfg.style || 'straight');
        var amp = Math.min(cfg.amp || 0, len * 0.32, 90);
        var dir = cfg.flip ? -1 : 1;
        var out = [[S[0], S[1]]];
        var i;
        if (style === 'straight' || style === 'diagonal' || amp < 1) {
            return out;
        }
        if (style === 'zag') {
            out.push([S[0] + dx * 0.5 + N[0] * amp * dir, S[1] + dy * 0.5 + N[1] * amp * dir]);
        } else if (style === 'zig') {
            out.push([S[0] + dx * 0.5 - N[0] * amp * dir, S[1] + dy * 0.5 - N[1] * amp * dir]);
        } else if (style === 'zigzag') {
            var n = Math.max(2, Math.round(len / (amp * 3)));
            for (i = 1; i < 2 * n; i += 1) {
                var t = i / (2 * n);
                var d = (i % 2) ? amp : -amp;
                d *= dir;
                out.push([S[0] + dx * t + N[0] * d, S[1] + dy * t + N[1] * d]);
            }
        }
        return out;
    }

    function comicDiagonalCorner(i, flip) {
        if (i === 0) {
            return flip ? 1 : 0;
        }
        if (i === 1) {
            return flip ? 2 : 1;
        }
        if (i === 2) {
            return flip ? 2 : 3;
        }
        return flip ? 3 : 0;
    }

    function comicShiftedCorners(w, h, sides) {
        var base = [[0, 0], [w, 0], [w, h], [0, h]];
        var acc = [[0, 0], [0, 0], [0, 0], [0, 0]];
        var i;
        for (i = 0; i < 4; i += 1) {
            var cfg = sides[COMIC_KEYS[i]];
            if (!cfg || cfg.bleed || cfg.style !== 'diagonal') {
                continue;
            }
            var along = (i % 2 === 0) ? w : h;
            var amp = Math.min(cfg.amp || 0, along * 0.32, 90);
            if (amp < 1) {
                continue;
            }
            var corner = comicDiagonalCorner(i, !!cfg.flip);
            var shift = (i % 2 === 0) ? [0, -amp] : [-amp, 0];
            acc[corner][0] += shift[0];
            acc[corner][1] += shift[1];
        }
        return base.map(function (p, idx) {
            return [p[0] + acc[idx][0], p[1] + acc[idx][1]];
        });
    }

    function comicBuildOutline(w, h, sides) {
        var C = comicShiftedCorners(w, h, sides);
        var edges = {};
        var poly = [];
        var i;
        var j;
        for (i = 0; i < 4; i += 1) {
            var k = COMIC_KEYS[i];
            var pts = comicEdgePoints(C[i], C[(i + 1) % 4], COMIC_NORMALS[k], sides[k]);
            edges[k] = pts;
            for (j = 0; j < pts.length; j += 1) {
                poly.push(pts[j]);
            }
        }
        return { poly: poly, edges: edges };
    }

    function comicOutlineBox(poly, w, h) {
        var minX = 0;
        var minY = 0;
        var maxX = w;
        var maxY = h;
        var i;
        for (i = 0; i < poly.length; i += 1) {
            if (poly[i][0] < minX) {
                minX = poly[i][0];
            }
            if (poly[i][1] < minY) {
                minY = poly[i][1];
            }
            if (poly[i][0] > maxX) {
                maxX = poly[i][0];
            }
            if (poly[i][1] > maxY) {
                maxY = poly[i][1];
            }
        }
        return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
    }

    function comicOutlineStrokes(w, h, sides, ox, oy) {
        var o = comicBuildOutline(w, h, sides);
        ox = ox || 0;
        oy = oy || 0;
        var svg = '';
        var i;
        for (i = 0; i < 4; i += 1) {
            var k = COMIC_KEYS[i];
            var cfg = sides[k];
            if (!cfg.border || cfg.bleed) {
                continue;
            }
            var edgeK = o.edges[k];
            var edgeNext = o.edges[COMIC_KEYS[(i + 1) % 4]];
            var all = edgeK.concat([edgeNext[0]]);
            if (all.length < 2) {
                continue;
            }
            svg += '<path d="M' + all.map(function (p) {
                return (p[0] - ox).toFixed(2) + ' ' + (p[1] - oy).toFixed(2);
            }).join(' L ') + '"/>';
        }
        return svg;
    }

    function comicSideGutter(node, key) {
        var s = node.sides && node.sides[key];
        if (!s || s.bleed || !s.border) {
            return 0;
        }
        return Math.max(0, s.gutter || 0);
    }

    function comicPanelInsets(panels) {
        var map = {};
        panels.forEach(function (entry) {
            map[entry.node.id] = {
                t: comicSideGutter(entry.node, 't'),
                r: comicSideGutter(entry.node, 'r'),
                b: comicSideGutter(entry.node, 'b'),
                l: comicSideGutter(entry.node, 'l')
            };
        });
        return map;
    }

    /**
     * @param {object|null} node
     * @param {{x:number,y:number,w:number,h:number}} rect
     * @param {Array<{node: object, rect: object}>} panels
     */
    function comicCollectPanels(node, rect, panels) {
        if (!node || typeof node !== 'object') {
            return;
        }
        if ((node.type || 'panel') !== 'split') {
            panels.push({ node: node, rect: rect });
            return;
        }
        var ratio = Number(node.ratio != null ? node.ratio : 0.5);
        ratio = comicClamp(ratio, 0.04, 0.96);
        if (node.dir === 'col') {
            var w = Math.round(rect.w * ratio);
            comicCollectPanels(node.a, { x: rect.x, y: rect.y, w: w, h: rect.h }, panels);
            comicCollectPanels(node.b, { x: rect.x + w, y: rect.y, w: rect.w - w, h: rect.h }, panels);
            return;
        }
        var h = Math.round(rect.h * ratio);
        comicCollectPanels(node.a, { x: rect.x, y: rect.y, w: rect.w, h: h }, panels);
        comicCollectPanels(node.b, { x: rect.x, y: rect.y + h, w: rect.w, h: rect.h - h }, panels);
    }

    function comicScallopPath(cx, cy, rx, ry, n, bulge, phase) {
        phase = phase || 0;
        var pts = [];
        var i;
        for (i = 0; i < n; i += 1) {
            var a = phase + i / n * Math.PI * 2;
            pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
        }
        var d = 'M ' + pts[0][0].toFixed(2) + ' ' + pts[0][1].toFixed(2);
        for (i = 0; i < n; i += 1) {
            var p1 = pts[i];
            var p2 = pts[(i + 1) % n];
            var mx = (p1[0] + p2[0]) / 2;
            var my = (p1[1] + p2[1]) / 2;
            var ang = Math.atan2(my - cy, mx - cx);
            d += ' Q ' + (mx + Math.cos(ang) * bulge).toFixed(2) + ' ' + (my + Math.sin(ang) * bulge).toFixed(2)
                + ' ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2);
        }
        return d + ' Z';
    }

    function comicBurstPath(cx, cy, rx, ry, spikes, innerFrac) {
        var d = '';
        var i;
        for (i = 0; i < spikes * 2; i += 1) {
            var a = i / (spikes * 2) * Math.PI * 2 - Math.PI / 2;
            var r = (i % 2 === 0) ? 1 : innerFrac;
            d += (i === 0 ? 'M' : 'L') + (cx + Math.cos(a) * rx * r).toFixed(2) + ' ' + (cy + Math.sin(a) * ry * r).toFixed(2) + ' ';
        }
        return d + 'Z';
    }

    function comicStarPath(cx, cy, r1, r2, points) {
        var d = '';
        var i;
        for (i = 0; i < points * 2; i += 1) {
            var a = i / (points * 2) * Math.PI * 2 - Math.PI / 2;
            var r = (i % 2 === 0) ? r1 : r2;
            d += (i === 0 ? 'M' : 'L') + (cx + Math.cos(a) * r).toFixed(2) + ' ' + (cy + Math.sin(a) * r).toFixed(2) + ' ';
        }
        return d + 'Z';
    }

    function comicRadialLines(cx, cy, r1, r2, count) {
        var d = '';
        var i;
        for (i = 0; i < count; i += 1) {
            var a = i / count * Math.PI * 2;
            d += 'M ' + (cx + Math.cos(a) * r1).toFixed(2) + ' ' + (cy + Math.sin(a) * r1).toFixed(2)
                + ' L ' + (cx + Math.cos(a) * r2).toFixed(2) + ' ' + (cy + Math.sin(a) * r2).toFixed(2) + ' ';
        }
        return d;
    }

    function comicSpeechPath(w, h) {
        return 'M ' + (w * 0.18).toFixed(1) + ' ' + (h * 0.08).toFixed(1)
            + ' Q ' + (w * 0.50).toFixed(1) + ' ' + (-h * 0.015).toFixed(1) + ' ' + (w * 0.82).toFixed(1) + ' ' + (h * 0.08).toFixed(1)
            + ' Q ' + (w * 0.99).toFixed(1) + ' ' + (h * 0.50).toFixed(1) + ' ' + (w * 0.82).toFixed(1) + ' ' + (h * 0.92).toFixed(1)
            + ' Q ' + (w * 0.50).toFixed(1) + ' ' + (h * 1.015).toFixed(1) + ' ' + (w * 0.18).toFixed(1) + ' ' + (h * 0.92).toFixed(1)
            + ' Q ' + (w * 0.01).toFixed(1) + ' ' + (h * 0.50).toFixed(1) + ' ' + (w * 0.18).toFixed(1) + ' ' + (h * 0.08).toFixed(1)
            + ' Z';
    }

    function comicOverlayCssVars(o) {
        var h = Math.max(1, Number(o.h) || 1);
        var fs = Math.max(8, Number(o.fontSize) || 16);
        return '--comic-o-fs:' + fs + ';--comic-o-h:' + h + ';';
    }

    function comicVoiceCssVars(voice, frameH) {
        var fh = Math.max(1, Number(frameH) || 1);
        var lines = voice && parseInt(voice.lines, 10) === 1 ? 1 : 2;
        var fs = Math.max(8, Number(voice && voice.fontSize) || 14);
        return '--comic-vo-fs:' + fs + ';--comic-vo-fh:' + fh + ';--comic-vo-lines:' + lines + ';';
    }

    function comicOverlayShapeMarkup(type, w, h) {
        var fill = 'fill="#fff"';
        var stroke = 'stroke="#141414" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"';
        switch (type) {
            case 'speech':
                return '<path d="' + comicSpeechPath(w, h) + '" ' + fill + ' ' + stroke + '/>';
            case 'whisper':
                return '<path d="' + comicSpeechPath(w, h) + '" fill="#fff" stroke="#141414" stroke-width="1.7" stroke-dasharray="6 4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
            case 'oval':
                return '<ellipse cx="' + (w / 2).toFixed(1) + '" cy="' + (h / 2).toFixed(1) + '" rx="' + (w / 2 - 1).toFixed(1) + '" ry="' + (h / 2 - 1).toFixed(1) + '" ' + fill + ' ' + stroke + '/>';
            case 'rect': {
                var r = Math.min(w, h) * 0.15;
                return '<rect x="1" y="1" width="' + (w - 2).toFixed(1) + '" height="' + (h - 2).toFixed(1) + '" rx="' + r.toFixed(1) + '" ' + fill + ' ' + stroke + '/>';
            }
            case 'cloud':
                return '<path d="' + comicScallopPath(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 10, Math.min(w, h) * 0.12) + '" ' + fill + ' ' + stroke + '/>';
            case 'thought': {
                var main = comicScallopPath(w / 2, h * 0.40, w / 2 - 2, h * 0.33, 9, Math.min(w, h) * 0.10);
                return '<path d="' + main + '" ' + fill + ' ' + stroke + '/>'
                    + '<ellipse cx="' + (w * 0.34).toFixed(1) + '" cy="' + (h * 0.82).toFixed(1) + '" rx="' + (w * 0.055).toFixed(1) + '" ry="' + (h * 0.038).toFixed(1) + '" ' + fill + ' ' + stroke + '/>'
                    + '<ellipse cx="' + (w * 0.17).toFixed(1) + '" cy="' + (h * 0.92).toFixed(1) + '" rx="' + (w * 0.034).toFixed(1) + '" ry="' + (h * 0.024).toFixed(1) + '" ' + fill + ' ' + stroke + '/>';
            }
            case 'shout':
                return '<path d="' + comicBurstPath(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 12, 0.65) + '" ' + fill + ' ' + stroke + '/>';
            case 'spiky':
                return '<path d="' + comicBurstPath(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 16, 0.82) + '" ' + fill + ' ' + stroke + '/>';
            case 'caption':
                return '<rect x="1" y="1" width="' + (w - 2).toFixed(1) + '" height="' + (h - 2).toFixed(1) + '" ' + fill + ' ' + stroke + '/>';
            case 'emanata-burst':
                return '<path d="' + comicBurstPath(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 12, 0.62) + '" ' + fill + ' ' + stroke + '/>';
            case 'emanata-stars':
                return '<path d="' + comicStarPath(w / 2, h / 2, w / 2 - 1, Math.min(w, h) * 0.12, 4) + '" ' + fill + ' ' + stroke + '/>';
            case 'emanata-lines':
                return '<path d="' + comicRadialLines(w / 2, h / 2, Math.min(w, h) * 0.19, Math.min(w, h) * 0.48, 13) + '" fill="none" stroke="#141414" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
            default:
                return '';
        }
    }

    function comicOverlayTailPath(o) {
        if (!o.tail) {
            return '';
        }
        var w = o.w;
        var h = o.h;
        var cx = w / 2;
        var cy = h / 2;
        var rx = w / 2;
        var ry = h / 2;
        var tx = o.tail.x - o.x;
        var ty = o.tail.y - o.y;
        var dx = tx - cx;
        var dy = ty - cy;
        var ed = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
        if (ed < 0.55) {
            return '';
        }
        var angle = Math.atan2(dy, dx);
        var half = 0.14;
        return 'M ' + (cx + rx * Math.cos(angle - half)).toFixed(1) + ' ' + (cy + ry * Math.sin(angle - half)).toFixed(1)
            + ' L ' + tx.toFixed(1) + ' ' + ty.toFixed(1)
            + ' L ' + (cx + rx * Math.cos(angle + half)).toFixed(1) + ' ' + (cy + ry * Math.sin(angle + half)).toFixed(1) + ' Z';
    }

    function comicOverlayHtmlString(o, pageW, pageH) {
        if (!o || typeof o !== 'object') {
            return '';
        }
        var typ = String(o.type || 'speech');
        var ox = Number(o.x) || 0;
        var oy = Number(o.y) || 0;
        var ow = Math.max(1, Number(o.w) || 180);
        var oh = Math.max(1, Number(o.h) || 110);
        var z = Number(o.z) || 1;
        var emanata = typ.indexOf('emanata') === 0;
        var tail = '';
        if (COMIC_OVERLAY_TAIL_TYPES.indexOf(typ) >= 0 && o.tail && isFinite(o.tail.x) && isFinite(o.tail.y)) {
            var td = comicOverlayTailPath({
                w: ow, h: oh, x: ox, y: oy,
                tail: { x: Number(o.tail.x), y: Number(o.tail.y) }
            });
            if (td) {
                tail = '<path class="studio-lean-comic-tail-path" d="' + td + '" fill="#fff" stroke="none"/>';
            }
        }
        var text = emanata ? ''
            : '<div class="studio-lean-comic-otext">' + escComicHtml(String(o.text || '')) + '</div>';
        return '<div class="studio-lean-comic-overlay studio-lean-comic-overlay-' + escComicHtml(typ) + '" style="'
            + comicOverlayCssVars(o) + 'left:' + comicPct(ox, pageW) + ';top:' + comicPct(oy, pageH)
            + ';width:' + comicPct(ow, pageW) + ';height:' + comicPct(oh, pageH)
            + ';z-index:' + z + '">'
            + '<svg class="studio-lean-comic-oshape" viewBox="0 0 ' + ow + ' ' + oh + '" preserveAspectRatio="none">'
            + tail + comicOverlayShapeMarkup(typ, ow, oh) + '</svg>' + text + '</div>';
    }

    function comicPanelHtmlString(entry, pageW, pageH, images, insets) {
        var node = entry.node;
        var rect = entry.rect;
        var s = node && typeof node.sides === 'object' ? node.sides : {};
        var g = (insets && insets[node.id]) || { t: 0, r: 0, b: 0, l: 0 };
        var l = g.l;
        var t = g.t;
        var r = g.r;
        var b = g.b;
        var fw = Math.max(4, rect.w - l - r);
        var fh = Math.max(4, rect.h - t - b);
        var outline = comicBuildOutline(fw, fh, s);
        var box = comicOutlineBox(outline.poly, fw, fh);
        var poly = 'polygon(' + outline.poly.map(function (p) {
            return comicPct(p[0] - box.x, box.w) + ' ' + comicPct(p[1] - box.y, box.h);
        }).join(',') + ')';
        var strokes = comicOutlineStrokes(fw, fh, s, box.x, box.y);
        var src = comicImageSrc(images, node.image);
        var art = src
            ? '<img class="studio-lean-comic-art" src="' + escComicHtml(src) + '" alt="" style="transform:'
                + escComicHtml(comicImageTransform(node.imageView)) + '">'
            : '';
        var voice = node && typeof node.voice === 'object' ? node.voice : {};
        var vo = '';
        if (voice.enabled) {
            var atTop = voice.align === 'top';
            vo = '<div class="studio-lean-comic-vo ' + (atTop ? 'is-top' : 'is-bottom') + '" style="'
                + (atTop ? 'top:14px;bottom:auto;' : 'top:auto;bottom:14px;')
                + comicVoiceCssVars(voice, fh) + '">'
                + escComicHtml(String(voice.text || '')) + '</div>';
        }
        var panelId = node && node.id != null && String(node.id) !== '' ? String(node.id) : '';
        return '<div class="studio-lean-comic-panel" data-tsl-expand-comic-panel="1"'
            + (panelId ? ' data-tsl-comic-panel-id="' + escComicHtml(panelId) + '"' : '')
            + ' tabindex="0" role="button" aria-label="Expand comic panel" style="left:' + comicPct(rect.x, pageW)
            + ';top:' + comicPct(rect.y, pageH)
            + ';width:' + comicPct(rect.w, pageW)
            + ';height:' + comicPct(rect.h, pageH) + '">'
            + '<div class="studio-lean-comic-frame" style="left:' + comicPct(l + box.x, rect.w)
            + ';top:' + comicPct(t + box.y, rect.h)
            + ';width:' + comicPct(box.w, rect.w)
            + ';height:' + comicPct(box.h, rect.h)
            + ';clip-path:' + poly + '">'
            + art + vo + '</div>'
            + '<svg class="studio-lean-comic-outline" style="left:' + comicPct(l + box.x, rect.w)
            + ';top:' + comicPct(t + box.y, rect.h) + '" width="' + comicPct(box.w, rect.w)
            + '" height="' + comicPct(box.h, rect.h) + '" viewBox="0 0 ' + box.w + ' ' + box.h
            + '"><g fill="none" stroke="#141414" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'
            + strokes + '</g></svg></div>';
    }

    /** Panels + overlays for one comic-page block (matches comic-page.js panelHTML / overlayHTML). */
    function comicPageContentHtml(block) {
        var comic = block && block.comic && typeof block.comic === 'object' ? block.comic : null;
        var images = block && block.images && typeof block.images === 'object' ? block.images : {};
        var layout = comic && comic.layout;
        var overlays = comic && Array.isArray(comic.overlays) ? comic.overlays : [];
        var page = comic && comic.page && typeof comic.page === 'object' ? comic.page : {};
        var pw = Math.max(1, Number(page.w) || 800);
        var ph = Math.max(1, Number(page.h) || 1200);
        var html = '';
        if (layout) {
            var panelList = [];
            comicCollectPanels(layout, { x: 0, y: 0, w: pw, h: ph }, panelList);
            var insets = comicPanelInsets(panelList);
            var pi;
            for (pi = 0; pi < panelList.length; pi += 1) {
                html += comicPanelHtmlString(panelList[pi], pw, ph, images, insets);
            }
        }
        var oi;
        for (oi = 0; oi < overlays.length; oi += 1) {
            html += comicOverlayHtmlString(overlays[oi], pw, ph);
        }
        return html;
    }

    function comicPageAspectStyle(block) {
        var comic = block && block.comic && typeof block.comic === 'object' ? block.comic : null;
        var page = comic && comic.page && typeof comic.page === 'object' ? comic.page : {};
        var pw = Math.max(1, Number(page.w) || 800);
        var ph = Math.max(1, Number(page.h) || 1200);
        return '--comic-aspect:' + pw + ' / ' + ph + ';';
    }

    function leanBlockHtml(block, header, readMode, leanOpts) {
        leanOpts = leanOpts || {};
        tslFnCtx.currentBlock = block;
        tslFnCtx.occIndex = 0;
        var type = block.type || 'paragraph';
        if (type === 'title') {
            var t = leanInlineHtml(block.text, header, readMode);
            var titleDeck = deckSlotHtml(block, header, readMode, true);
            if (!plainText(t) && !titleDeck) {
                return '';
            }
            return '<h1' + leanTextRuleAttrs(block, 'studio-lean-title') + leanHeadingIdAttr(block) + '>' + t + titleDeck + '</h1>';
        }
        if (type === 'subtitle') {
            var st = leanInlineHtml(block.text, header, readMode);
            if (!plainText(st)) {
                return '';
            }
            return '<p' + leanTextRuleAttrs(block, 'studio-lean-subtitle') + ' role="doc-subtitle">' + st + '</p>';
        }
        if (type === 'h1' || type === 'h2' || type === 'h3') {
            var headingDeck = deckSlotHtml(block, header, readMode, true);
            var headpiece = type === 'h1' ? headpieceImgHtml(block) : '';
            if (!plainText(block.text) && !headingDeck && !headpiece) {
                return '';
            }
            return '<' + type + leanTextRuleAttrs(block, '') + leanHeadingIdAttr(block) + '>'
                + headpiece + headingBodyHtml(block, header, readMode) + headingDeck + '</' + type + '>';
        }
        if (type === 'paragraph') {
            var pBody = buildDropCapLeanInner(leanInlineHtml(block.text, header, readMode), block, header);
            if (!pBody) {
                pBody = leanInlineHtml(block.text, header, readMode);
            }
            if (!plainText(pBody)) {
                return '<p' + leanTextRuleAttrs(block, 'studio-lean-empty') + '>&nbsp;</p>';
            }
            // studio-has-dropcap comes from the paragraph dropCap / dropCapMarkup flag rules.
            return '<p' + leanTextRuleAttrs(block, '') + '>' + pBody + '</p>';
        }
        if (type === 'quote') {
            return '<blockquote' + leanTextRuleAttrs(block, '') + '>' + leanInlineHtml(block.text, header, readMode) + '</blockquote>';
        }
        if (type === 'bullet') {
            // Each lean bullet is its own list element (one block region each); ordinal styles
            // continue the count of the consecutive run via start=, so the run reads as one list.
            var bulletStyle = resolveBlockRules(block).props.bulletStyle;
            var listTag = bulletListTag(bulletStyle);
            var listStart = listTag === 'ol' ? bulletRunPosition(block, header._leanAllBlocks || [], bulletStyle) : 1;
            return '<' + listTag + leanRuleAttrs(block, '') + (listStart > 1 ? ' start="' + listStart + '"' : '') + '><li>'
                + leanInlineHtml(block.text, header, readMode) + '</li></' + listTag + '>';
        }
        if (type === 'todo') {
            var done = resolveBlockRules(block).props.checked;
            return '<p' + leanTextRuleAttrs(block, 'studio-lean-todo' + (done ? ' is-done' : '')) + '>'
                + '<input type="checkbox" disabled' + (done ? ' checked' : '') + '> '
                + leanInlineHtml(block.text, header, readMode) + '</p>';
        }
        if (type === 'code') {
            var preHtml = '<pre' + leanRuleAttrs(block, 'studio-lean-code tsl-block--code') + '><code>'
                + escapeHtml(codePlainText(block.text)) + '</code></pre>';
            if (block.caption) {
                return '<figure class="studio-lean-code-wrap tsl-block--code-wrap">' + preHtml
                    + '<figcaption class="tsl-code-caption">'
                    + leanInlineHtml(block.caption, header, readMode) + '</figcaption></figure>';
            }
            return preHtml;
        }
        if (type === 'table' && Array.isArray(block.cells)) {
            var rows = tableNormalizedCells(block.cells);
            var leanTableHeader = resolveBlockRules(block).props.header;
            var tableFrac = leanOpts.tableColFraction != null
                ? leanOpts.tableColFraction
                : scrollTableColFraction(block);
            var innerW = scrollTableInnerWidthPx({ colFraction: tableFrac });
            var plan = planTableColWidthsEstimate(rows, leanTableHeader, innerW);
            var tbl = '<table' + leanRuleAttrs(block, 'studio-lean-table tsl-block--table')
                + ' data-tsl-layout-cols="' + String(blockLayoutCols(block)) + '"'
                + '>'
                + tableColgroupHtml(plan);
            rows.forEach(function (row, ri) {
                tbl += '<tr>';
                row.forEach(function (cell) {
                    var tag = leanTableHeader && ri === 0 ? 'th' : 'td';
                    tbl += '<' + tag + '>' + leanInlineHtml(String(cell != null ? cell : ''), header, readMode) + '</' + tag + '>';
                });
                tbl += '</tr>';
            });
            return tbl + '</table>';
        }
        if (type === 'aside') {
            var icon = String(resolveBlockRules(block).props.icon || '').trim();
            var iconH = icon ? '<span class="studio-lean-aside-icon" aria-hidden="true">' + escapeHtml(icon) + '</span> ' : '';
            return '<aside' + leanTextRuleAttrs(block, 'studio-lean-aside') + '>' + iconH
                + leanInlineHtml(block.text, header, readMode) + '</aside>';
        }
        if (type === 'divider') {
            return '<hr' + leanRuleAttrs(block, 'studio-lean-divider') + '>';
        }
        if (type === 'image' && block.src) {
            var fig = '<figure' + leanRuleAttrs(block, 'studio-lean-figure') + '><div class="tsl-image-frame studio-lean-image-frame"><img src="' + escapeHtml(block.src) + '" alt=""' + imageViewAttrHtml(block.imageView) + '></div>';
            if (block.caption) {
                fig += '<figcaption>' + leanInlineHtml(block.caption, header, readMode) + '</figcaption>';
            }
            return fig + '</figure>';
        }
        if (type === 'colophon' && block.src) {
            return '<figure' + leanRuleAttrs(block, 'studio-lean-colophon tsl-block--colophon')
                + '><img src="' + escapeHtml(block.src) + '" alt=""></figure>';
        }
        if (type === 'front-cover' || type === 'back-cover') {
            if (!block.src) {
                return '';
            }
            var leanCls = type === 'back-cover' ? 'studio-lean-back-cover' : 'studio-lean-front-cover';
            return '<figure' + leanRuleAttrs(block, leanCls) + '><img src="' + escapeHtml(block.src) + '" alt=""></figure>';
        }
        if (type === 'full-page') {
            // Rule classes (halign-*, valign-*) carry the presentation; data-* keep the validated
            // values for round-trip parsing and for hosts that still key on them.
            var fp = resolveBlockRules(block).props;
            var fpLayout = fullPageLayout(block);
            return '<div' + leanRuleAttrs(block, 'studio-lean-full-page')
                + ' data-halign="' + escapeHtml(fp.hAlign) + '" data-valign="' + escapeHtml(fp.vAlign) + '"'
                + (fpLayout !== 'basic' ? ' data-layout="' + escapeHtml(fpLayout) + '"' : '') + '>'
                + fullPageInnerHtml(block, header, readMode, true) + '</div>';
        }
        if (type === 'comic-page') {
            return '<section' + leanRuleAttrs(block, 'studio-lean-comic-page tsl-block--comic-page')
                + ' style="' + escComicHtml(comicPageAspectStyle(block)) + '">'
                + comicPageContentHtml(block) + '</section>';
        }
        if (type === 'manuscript-title') {
            return '<section' + leanRuleAttrs(block, 'studio-lean-manuscript-title') + '><div class="studio-lean-manuscript-page">'
                + leanInlineHtml(block.title || '[Title]', header, readMode) + '</div></section>';
        }
        if (type === 'toc') {
            return leanTocBlockHtml(block, header._leanAllBlocks || [], header, readMode, null);
        }
        if (type === 'image-index') {
            return leanImageIndexBlockHtml(block, header._leanAllBlocks || [], header, readMode, null);
        }
        if (type === 'index') {
            return leanBookIndexBlockHtml(block, header._leanAllBlocks || [], null);
        }
        if (type === 'footnotes') {
            return leanFootnotesBlockHtml(block, header._leanAllBlocks || [], header, readMode);
        }
        if (type === 'poetry') {
            return leanPoetryBlockHtml(block);
        }
        if (TSL_EXT_TYPE_RE.test(type)) {
            // §6.23: was dropped (''); now paragraph-like with the per-type class + rule flags.
            var extTag = extBlockTag(type);
            var extAttrs = isTslExtTextType(type) ? leanTextRuleAttrs(block, 'studio-lean-' + type)
                : leanRuleAttrs(block, 'studio-lean-' + type);
            return '<' + extTag + extAttrs + '>' + extBlockInnerHtml(block, function (t) {
                return leanInlineHtml(t, header, readMode);
            }) + '</' + extTag + '>';
        }
        if (type === 'paywall') {
            return '<aside' + leanRuleAttrs(block, 'studio-lean-paywall') + ' role="note"><p class="studio-lean-paywall-message">'
                + leanInlineHtml(block.text || '', header, readMode) + '</p></aside>';
        }
        return '';
    }

    function utf8ToB64(str) {
        return btoa(unescape(encodeURIComponent(str)));
    }

    function b64ToUtf8(b64) {
        return decodeURIComponent(escape(atob(b64)));
    }

    function leanBlockCommentOpen(block) {
        var type = block.type || 'paragraph';
        var parts = ['type=' + type];
        if (block.id) {
            parts.push('id=' + block.id);
        }
        if (block.cols && block.cols !== 2) {
            parts.push('cols=' + block.cols);
        }
        if (block.align && block.align !== 'left') {
            parts.push('align=' + block.align);
        }
        if (type === 'newpage') {
            var breakTo = block.breakTo;
            if (breakTo === 'verso' || breakTo === 'recto' || breakTo === 'spread') {
                parts.push('breakTo=' + breakTo);
            }
        }
        return '<!-- studio:block-start ' + parts.join(' ') + ' -->\n';
    }

    function addLeanBlockDataAttrs(innerHtml, block) {
        var id = block.id
            ? ' data-block-id="' + escapeHtml(block.id) + '" data-tsl-block-id="' + escapeHtml(block.id) + '"'
            : '';
        var type = block.type
            ? ' data-block-type="' + escapeHtml(block.type) + '" data-tsl-block-type="' + escapeHtml(block.type) + '"'
            : '';
        if (!id && !type) {
            return innerHtml;
        }
        return innerHtml.replace(/^<(\w+)(\s|>)/, '<$1' + id + type + '$2');
    }

    function wrapLeanRoundTrip(block, innerHtml) {
        innerHtml = addLeanBlockDataAttrs(innerHtml, block);
        return leanBlockCommentOpen(block) + innerHtml + '<!-- studio:block-end -->';
    }

    function tslSettingsComment(header) {
        return '<!-- studio:tsl-settings encoding="b64" '
            + utf8ToB64(JSON.stringify({ version: 1, header: header }))
            + ' -->\n';
    }

    function headerB64Attr(header) {
        var json = JSON.stringify(header);
        if (json.length > 380000) {
            return {};
        }
        return { 'data-tsl-header-b64': utf8ToB64(json) };
    }

    function blocksToLeanHtml(blocks, header, readMode, roundTrip) {
        var html = '';
        var i = 0;
        header = Object.assign({}, header, { _leanAllBlocks: blocks });
        while (i < blocks.length) {
            var block = blocks[i];
            if (!block || typeof block !== 'object') {
                i += 1;
                continue;
            }
            var type = block.type || 'paragraph';
            if (type === 'newpage') {
                var breakTo = block.breakTo === 'verso' || block.breakTo === 'recto' || block.breakTo === 'spread' ? block.breakTo : '';
                var br = '<div class="studio-lean-pagebreak" role="presentation"'
                    + (breakTo ? ' data-break="' + escapeHtml(breakTo) + '"' : '')
                    + '></div>';
                html += roundTrip ? wrapLeanRoundTrip(block, br) : br;
                i += 1;
                continue;
            }
            if (type === 'pageheader' || type === 'pagefooter' || type === 'document') {
                i += 1;
                continue;
            }
            if (type === 'front-cover' || type === 'back-cover' || type === 'full-page' || type === 'comic-page' || type === 'manuscript-title'
                || type === 'image-index' || type === 'paywall' || type === 'toc') {
                var solo = leanBlockHtml(block, header, readMode);
                if (solo) {
                    html += roundTrip ? wrapLeanRoundTrip(block, solo) : solo;
                }
                i += 1;
                continue;
            }

            function emitLeanPieces(rowBlocks) {
                var inner = '';
                rowBlocks.forEach(function (rb) {
                    var piece = leanBlockHtml(rb, header, readMode, {
                        tableColFraction: scrollTableColFraction(rb)
                    });
                    if (!piece) {
                        return;
                    }
                    if (roundTrip) {
                        piece = wrapLeanRoundTrip(rb, piece);
                    }
                    inner += leanColWrap(piece);
                });
                if (!inner) {
                    return;
                }
                html += leanRowWrap(inner, rowBlocks.length > 1);
            }

            if (blockLayoutCols(block) === 1) {
                var run = [block];
                i += 1;
                while (i < blocks.length && blockLayoutCols(blocks[i]) === 1 && !breaksColRun(blocks[i])) {
                    run.push(blocks[i]);
                    i += 1;
                }
                var lk = 0;
                while (lk < run.length) {
                    emitLeanPieces(run.slice(lk, lk + 2));
                    lk += 2;
                }
                continue;
            }

            emitLeanPieces([block]);
            i += 1;
        }
        return html;
    }

    function articleAttrsFromHeader(header) {
        var page = header.page || {};
        var layout = pageReaderLayout(page);
        var ty = header.typography || {};
        var attrs = {
            'data-tsl-kind': page.kind === 'web' ? 'web' : 'print',
            'data-tsl-w-mm': String(round1(layout.pageWidthMm)),
            'data-tsl-h-mm': String(round1(layout.pageHeightMm)),
            'data-tsl-pad-t-mm': String(round1(layout.padTopMm)),
            'data-tsl-pad-b-mm': String(round1(layout.padBottomMm)),
            'data-tsl-pad-o-mm': String(round1(layout.padOutsideMm)),
            'data-tsl-size-pt': String(round1(ty.sizePt || 11)),
            'data-tsl-lh': String(round2(ty.lineHeight || 1.55)),
            'data-tsl-font': ty.fontFamily || ''
        };
        if (ty.hyphenation !== false) {
            attrs['data-tsl-hyphenate'] = '1';
        }
        if (layout.bleedMm > 0) {
            attrs['data-tsl-bleed'] = '1';
            attrs['data-tsl-bleed-mm'] = String(round1(layout.bleedMm));
        }
        return attrs;
    }

    function applyTslLayoutVarsToArticle(article) {
        if (!article) {
            return;
        }
        applyLeanRuleClasses(article);
        var mm = function (name) { return article.getAttribute(name); };
        if (!mm('data-tsl-w-mm')) {
            return;
        }
        article.style.setProperty('--tsl-page-w', mm('data-tsl-w-mm') + 'mm');
        article.style.setProperty('--tsl-page-h', mm('data-tsl-h-mm') + 'mm');
        article.style.setProperty('--tsl-pad-t', (mm('data-tsl-pad-t-mm') || '12') + 'mm');
        article.style.setProperty('--tsl-pad-b', (mm('data-tsl-pad-b-mm') || '12') + 'mm');
        article.style.setProperty('--tsl-pad-o', (mm('data-tsl-pad-o-mm') || '15') + 'mm');
        if (mm('data-tsl-size-pt')) {
            article.style.setProperty('--tsl-size-base', mm('data-tsl-size-pt') + 'pt');
            article.style.setProperty('--tsl-size-pt', mm('data-tsl-size-pt') + 'pt');
        }
        if (mm('data-tsl-lh')) {
            article.style.setProperty('--tsl-lh', mm('data-tsl-lh'));
        }
        if (mm('data-tsl-font')) {
            article.style.setProperty('--tsl-doc-font', mm('data-tsl-font'));
        }
        var bleedMm = parseFloat(mm('data-tsl-bleed-mm') || '0');
        article.style.setProperty('--tsl-bleed', (isFinite(bleedMm) && bleedMm > 0 ? bleedMm : 0) + 'mm');
        if (mm('data-tsl-bleed') === '1') {
            article.setAttribute('data-tsl-bleed', '1');
        } else {
            article.removeAttribute('data-tsl-bleed');
        }
    }

    function applyLeanReadingPrefs(article) {
        if (!article) {
            return;
        }
        var p = getReadingPrefs();
        var readerArticle = article.closest('[data-reader-article]');
        var layout = getTslLayout();
        if (readerArticle && !urlForcedLayout()) {
            var owned = readerArticle.getAttribute('data-tsl-layout');
            layout = owned === 'scroll' || owned === 'pages' ? owned : layout;
        }
        var scale = readerSizeScale(p.size);
        stampReaderTypography(article, p, scale);
        article.setAttribute('data-tsl-reader-theme', p.theme || 'light');
        article.setAttribute('data-tsl-reader-width', p.width || 'medium');
        if (layout !== null) {
            article.setAttribute('data-tsl-layout', layout);
        }
        var shell = article.closest('.document-tsl');
        if (shell) {
            stampReaderTypography(shell, p, scale);
            if (layout !== null) {
                shell.setAttribute('data-tsl-layout', layout);
            }
            shell.setAttribute('data-tsl-reader-width', p.width || 'medium');
            shell.setAttribute('data-tsl-reader-theme', p.theme || 'light');
            shell.setAttribute('data-tsl-reader-dyslexia', p.dyslexiaFont ? '1' : '0');
            shell.setAttribute('data-tsl-reader-contrast', p.highContrast ? 'high' : 'normal');
        }
        var labMount = article.closest('[data-tsl-mount]');
        if (labMount) {
            syncMountHostLayout(labMount);
        }
        if (layout === 'scroll' && shell) {
            syncReadingRuler(shell);
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(function () {
                    syncScrollTableColumnWidths(shell);
                    stampTslExpandTargets(article);
                });
            } else {
                syncScrollTableColumnWidths(shell);
                stampTslExpandTargets(article);
            }
        }
    }

    function bindTslScrollScrubber(scroller) {
        if (!scroller || scroller._tslScrollScrubberBound || typeof window === 'undefined') {
            return;
        }
        scroller._tslScrollScrubberBound = true;

        var ui = scroller._tslScrollScrubberUi;
        if (!ui) {
            var track = document.createElement('div');
            track.className = 'tsl-scroll-scrubber';
            track.setAttribute('data-tsl-scroll-scrubber', '');
            track.setAttribute('role', 'slider');
            track.setAttribute('aria-label', 'Scroll position');
            track.setAttribute('aria-valuemin', '0');
            track.setAttribute('aria-valuemax', '100');
            track.hidden = true;
            var thumb = document.createElement('div');
            thumb.className = 'tsl-scroll-scrubber-thumb';
            thumb.setAttribute('data-tsl-scroll-scrubber-thumb', '');
            track.appendChild(thumb);
            var hint = document.createElement('span');
            hint.className = 'tsl-scroll-scrubber-hint';
            hint.setAttribute('data-tsl-scroll-scrubber-hint', '');
            track.appendChild(hint);
            document.body.appendChild(track);
            ui = {
                scroller: scroller,
                track: track,
                thumb: thumb,
                hint: hint,
                hideTimer: 0,
                dragging: false,
                dragPointerId: null,
                docMove: null,
                docUp: null
            };
            scroller._tslScrollScrubberUi = ui;
        } else {
            ui.scroller = scroller;
        }

        function scrubberHost() {
            return ui.scroller;
        }

        function mobileScrubberActive() {
            return window.matchMedia
                && window.matchMedia('(max-width: ' + TSL_COMPACT_PAGER_MAX_WIDTH_PX + 'px)').matches;
        }

        function scrollRange() {
            var host = scrubberHost();
            if (!host) {
                return 0;
            }
            return host.scrollHeight - host.clientHeight;
        }

        function scrollFrac() {
            var host = scrubberHost();
            var range = scrollRange();
            if (!host || range < 1) {
                return 0;
            }
            return Math.min(1, Math.max(0, host.scrollTop / range));
        }

        function scrollLabel(frac) {
            return Math.round(frac * 100) + '%';
        }

        function paintFrac(frac) {
            frac = Math.min(1, Math.max(0, frac));
            ui.track.style.setProperty('--tsl-scroll-scrub-frac', String(frac));
            ui.hint.textContent = scrollLabel(frac);
            ui.track.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
        }

        function syncThumb() {
            paintFrac(scrollFrac());
        }

        function hideScrubber() {
            if (ui.dragging || !mobileScrubberActive()) {
                return;
            }
            ui.track.hidden = true;
            ui.track.classList.remove('is-active');
            var host = scrubberHost();
            if (host) {
                host.removeAttribute('data-tsl-scroll-scrubber-active');
            }
        }

        function showScrubber() {
            if (!mobileScrubberActive()) {
                hideScrubber();
                return;
            }
            var host = scrubberHost();
            if (!host || !host.isConnected || scrollRange() < 24) {
                ui.track.hidden = true;
                return;
            }
            ui.track.hidden = false;
            ui.track.classList.add('is-active');
            host.setAttribute('data-tsl-scroll-scrubber-active', '1');
            syncThumb();
            clearTimeout(ui.hideTimer);
            ui.hideTimer = window.setTimeout(hideScrubber, 2400);
        }

        function fracFromClientY(clientY) {
            var rect = ui.track.getBoundingClientRect();
            if (rect.height < 1) {
                return scrollFrac();
            }
            return Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
        }

        function jumpToFrac(frac) {
            var host = scrubberHost();
            var range = scrollRange();
            if (!host || range < 1) {
                return;
            }
            frac = Math.min(1, Math.max(0, frac));
            paintFrac(frac);
            host.scrollTop = Math.round(frac * range);
        }

        function endDrag() {
            if (!ui.dragging) {
                return;
            }
            var pointerId = ui.dragPointerId;
            ui.dragging = false;
            ui.dragPointerId = null;
            ui.track.classList.remove('is-dragging');
            if (ui.docMove) {
                document.removeEventListener('pointermove', ui.docMove, true);
            }
            if (ui.docUp) {
                document.removeEventListener('pointerup', ui.docUp, true);
                document.removeEventListener('pointercancel', ui.docUp, true);
            }
            if (ui.track.releasePointerCapture && pointerId != null) {
                try {
                    ui.track.releasePointerCapture(pointerId);
                } catch (err) { /* optional */ }
            }
            syncThumb();
            clearTimeout(ui.hideTimer);
            ui.hideTimer = window.setTimeout(hideScrubber, 1600);
        }

        if (!ui.track._tslScrollScrubberBound) {
            ui.track._tslScrollScrubberBound = true;
            ui.docMove = function (e) {
                if (!ui.dragging || (ui.dragPointerId != null && e.pointerId !== ui.dragPointerId)) {
                    return;
                }
                clearTimeout(ui.hideTimer);
                jumpToFrac(fracFromClientY(e.clientY));
                e.preventDefault();
            };
            ui.docUp = function (e) {
                if (ui.dragPointerId != null && e.pointerId !== ui.dragPointerId) {
                    return;
                }
                endDrag();
            };
            ui.track.addEventListener('pointerdown', function (e) {
                var host = scrubberHost();
                if (!host || !host.isConnected || e.button != null && e.button !== 0) {
                    return;
                }
                clearTimeout(ui.hideTimer);
                ui.dragging = true;
                ui.dragPointerId = e.pointerId;
                ui.track.classList.add('is-dragging');
                showScrubber();
                jumpToFrac(fracFromClientY(e.clientY));
                document.addEventListener('pointermove', ui.docMove, true);
                document.addEventListener('pointerup', ui.docUp, true);
                document.addEventListener('pointercancel', ui.docUp, true);
                if (ui.track.setPointerCapture) {
                    try {
                        ui.track.setPointerCapture(e.pointerId);
                    } catch (err) { /* optional */ }
                }
                e.preventDefault();
                e.stopPropagation();
            });
        }

        scroller.addEventListener('scroll', function () {
            if (ui.dragging || ui.track.hidden) {
                return;
            }
            syncThumb();
        }, { passive: true });
        scroller.addEventListener('touchstart', function () {
            showScrubber();
        }, { passive: true, capture: true });
        scroller.addEventListener('pointerdown', function (e) {
            if (e.target.closest && e.target.closest('[data-tsl-scroll-scrubber]')) {
                return;
            }
            showScrubber();
        }, { passive: true, capture: true });
    }

    /** Lab (and hosts): enable stage scrolling for lean scroll layout after mount or pref changes. */
    function syncMountHostLayout(mount) {
        if (!mount || !mount.setAttribute) {
            return;
        }
        var layout = getTslLayout();
        mount.setAttribute('data-tsl-layout', layout);
        var scrollActive = layout === 'scroll' && !!mount.querySelector('.document-tsl');
        var stage = mount.closest('.tsl-lab-stage');
        if (stage) {
            if (scrollActive) {
                stage.setAttribute('data-tsl-lab-scroll', '1');
                bindTslScrollScrubber(stage);
            } else {
                stage.removeAttribute('data-tsl-lab-scroll');
            }
        }
        if (scrollActive) {
            var readerPage = mount.closest('[data-reader-page]');
            if (readerPage) {
                bindTslScrollScrubber(readerPage);
            }
        }
    }

    function escapeHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function toLeanHtml(parsed) {
        var header = parsed.header;
        var blocks = parsed.blocks;
        beginFootnoteRender(blocks, parsed.footnotes);
        ensureHeadingNumbers(blocks, header);
        var readMode = header.readMode !== false;
        var attrs = articleAttrsFromHeader(header);
        Object.assign(attrs, headerB64Attr(header));
        var fnItems = normalizeFootnoteItems(parsed.footnotes);
        if (fnItems.length) {
            attrs['data-tsl-footnotes-b64'] = utf8ToB64(JSON.stringify(fnItems));
        }
        return {
            bodyHtml: tslSettingsComment(header) + blocksToLeanHtml(blocks, header, readMode, true),
            attrs: attrs
        };
    }

    function headerFromArticleAttrs(article) {
        if (!article) {
            return resolveHeader({});
        }
        var b64 = article.getAttribute('data-tsl-header-b64');
        if (b64) {
            try {
                var h = JSON.parse(b64ToUtf8(b64));
                if (h && h.page && h.typography) {
                    return h;
                }
            } catch (e) { /* fall through */ }
        }
        var kind = article.getAttribute('data-tsl-kind') === 'web' ? 'web' : 'print';
        var page = {
            formatId: kind === 'web' ? 'web' : 'us-business',
            kind: kind,
            trimMM: {
                width: parseFloat(article.getAttribute('data-tsl-w-mm')) || 210,
                height: parseFloat(article.getAttribute('data-tsl-h-mm')) || 297
            },
            marginsMM: {
                top: parseFloat(article.getAttribute('data-tsl-pad-t-mm')) || 12,
                bottom: parseFloat(article.getAttribute('data-tsl-pad-b-mm')) || 12,
                outside: parseFloat(article.getAttribute('data-tsl-pad-o-mm')) || 15,
                gutter: 15
            },
            usePrintGutters: false
        };
        var ty = {
            fontId: 'book-serif',
            fontFamily: FONTS['book-serif'],
            sizePt: parseFloat(article.getAttribute('data-tsl-size-pt')) || 11,
            lineHeight: parseFloat(article.getAttribute('data-tsl-lh')) || 1.55,
            paragraphAlign: 'left',
            paragraphIndentIn: 0,
            paragraphSpacingPt: 0,
            hyphenation: article.getAttribute('data-tsl-hyphenate') === '1'
        };
        return {
            page: page,
            typography: ty,
            numbering: { startPage: 1, pageOffsetStart: 0, firstPhysicalPageSide: 'left' },
            theme: 'default',
            metadata: { fields: [] },
            readMode: true,
            mergeFields: { version: 0.1, fields: [], values: {} }
        };
    }

    function parseLeanBlockCommentAttrs(attrString) {
        var meta = { type: '', id: '', cols: 2, align: 'left' };
        String(attrString).replace(/(\w+)=("([^"]*)"|(\S+))/g, function (_, key, q, bare) {
            var val = q !== undefined ? q : bare;
            if (key === 'type') {
                meta.type = val;
            } else if (key === 'id') {
                meta.id = val;
            } else if (key === 'cols') {
                meta.cols = parseInt(val, 10) || 2;
            } else if (key === 'align') {
                meta.align = val;
            } else if (key === 'dropCap') {
                meta.dropCap = val;
            } else if (key === 'number') {
                meta.number = val;
            } else if (key === 'breakTo') {
                meta.breakTo = val;
            }
            return '';
        });
        return meta;
    }

    function leanRegionToBlock(meta, innerHtml) {
        var type = meta.type || 'paragraph';
        if (type === 'newpage') {
            var np = { id: meta.id || 'b1', type: 'newpage', align: 'left', theme: null, cols: 2 };
            var breakTo = meta.breakTo;
            if (breakTo === 'verso' || breakTo === 'recto' || breakTo === 'spread') {
                np.breakTo = breakTo;
            }
            return np;
        }
        innerHtml = String(innerHtml || '').trim();
        if (!innerHtml) {
            return null;
        }
        var block = {
            id: meta.id || ('b' + Math.random().toString(36).slice(2, 8)),
            type: type,
            align: meta.align || 'left',
            theme: null,
            cols: meta.cols || 2,
            text: innerHtml
        };
        if (type === 'code') {
            var codeHost = document.createElement('div');
            codeHost.innerHTML = innerHtml;
            var codeNode = codeHost.querySelector('code') || codeHost.querySelector('pre');
            block.text = codePlainText(codeNode ? codeNode.textContent : codeHost.textContent);
        }
        if (type === 'todo') {
            block.checked = /checked/i.test(innerHtml);
        }
        if (type === 'front-cover' || type === 'back-cover') {
            var srcMatch = innerHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
            block.src = srcMatch ? srcMatch[1] : '';
            block.expanded = resolveBlockRules({ id: block.id, type: type, expanded: block.expanded }).props.expanded;
        }
        if (type === 'colophon') {
            var coloSrc = innerHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
            block.src = coloSrc ? coloSrc[1] : '';
            var coloEl = meta.el || null;
            if (!coloEl && typeof document !== 'undefined') {
                var coloHost = document.createElement('div');
                coloHost.innerHTML = innerHtml;
                coloEl = coloHost.querySelector('figure');
            }
            var coloProps = resolveBlockRules({
                id: block.id,
                type: 'colophon',
                align: meta.align || blockPropFromMarkup(coloEl, 'colophon', 'align'),
                width: blockPropFromMarkup(coloEl, 'colophon', 'width')
            }).props;
            block.align = coloProps.align;
            block.width = coloProps.width;
        }
        if (type === 'footnotes') {
            var fnKind = 'footnotes';
            if (meta.el && meta.el.getAttribute) {
                fnKind = meta.el.getAttribute('data-tsl-fn-kind') || fnKind;
            } else if (/data-tsl-fn-kind=["']endnotes["']/.test(innerHtml)) {
                fnKind = 'endnotes';
            }
            block.kind = fnKind === 'endnotes' ? 'endnotes' : 'footnotes';
            block.expanded = true;
            delete block.text;
        }
        if (type === 'poetry') {
            var poemEl = meta.el || null;
            if (!poemEl && typeof document !== 'undefined') {
                var poemHost = document.createElement('div');
                poemHost.innerHTML = innerHtml;
                poemEl = poemHost.querySelector('[data-tsl-laydown-b64], .studio-lean-poetry, .tsl-block--poetry');
            }
            var poemB64 = '';
            if (poemEl && poemEl.getAttribute) {
                poemB64 = poemEl.getAttribute('data-tsl-laydown-b64') || '';
            } else {
                var poemAttr = innerHtml.match(/data-tsl-laydown-b64=["']([^"']+)["']/);
                poemB64 = poemAttr ? poemAttr[1] : '';
            }
            block.source = poetrySourceFromB64(poemB64);
            block.sourceExpanded = true;
            var poemImg = poemEl && poemEl.querySelector ? poemEl.querySelector('.tsl-poetry-photo img') : null;
            var poemSrc = poemImg && poemImg.getAttribute ? (poemImg.getAttribute('src') || '') : '';
            if (!poemSrc) {
                var poemSrcMatch = innerHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
                poemSrc = poemSrcMatch ? poemSrcMatch[1] : '';
            }
            if (poemSrc) {
                block.src = poemSrc;
                block.align = (poemEl && poemEl.getAttribute && poemEl.getAttribute('data-poetry-align')) || block.align || 'left';
                block.textX = poetryPct(poemEl && poemEl.getAttribute && poemEl.getAttribute('data-tsl-poetry-x'), 8);
                block.textY = poetryPct(poemEl && poemEl.getAttribute && poemEl.getAttribute('data-tsl-poetry-y'), 8);
                block.textW = poetryPct(poemEl && poemEl.getAttribute && poemEl.getAttribute('data-tsl-poetry-w'), 84);
                block.textH = poetryPct(poemEl && poemEl.getAttribute && poemEl.getAttribute('data-tsl-poetry-h'), 40);
                block.textBg = poetryTextBg({ textBg: poemEl && poemEl.getAttribute && poemEl.getAttribute('data-tsl-poetry-bg') });
                block.textColor = poetryTextColor({ textColor: poemEl && poemEl.getAttribute && poemEl.getAttribute('data-tsl-poetry-color') });
                storeImageView(block, imageViewFromImg(poemImg));
            }
            delete block.text;
        }
        if (type === 'image') {
            var imgEl = meta.el && meta.el.querySelector ? meta.el.querySelector('img') : null;
            var imgSrc = imgEl && imgEl.getAttribute ? (imgEl.getAttribute('src') || '') : '';
            if (!imgSrc) {
                var imgMatch = innerHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
                imgSrc = imgMatch ? imgMatch[1] : '';
            }
            block.src = imgSrc;
            var capEl = meta.el && meta.el.querySelector ? meta.el.querySelector('figcaption') : null;
            block.caption = capEl ? capEl.innerHTML : '';
            block.width = resolveBlockRules({
                id: block.id,
                type: 'image',
                width: blockPropFromMarkup(meta.el, 'image', 'width')
            }).props.width;
            storeImageView(block, imageViewFromImg(imgEl));
            delete block.text;
        }
        if (type === 'bullet') {
            // Read bulletStyle back from the list's rule class; text is the item, not the list markup.
            var listEl = meta.el && /^(UL|OL)$/.test(meta.el.tagName) ? meta.el : null;
            if (typeof document !== 'undefined') {
                var bHost = document.createElement('div');
                bHost.innerHTML = innerHtml;
                listEl = listEl || bHost.querySelector('ul, ol');
                var bItem = (listEl || bHost).querySelector('li');
                if (bItem) {
                    block.text = bItem.innerHTML;
                }
            }
            block.bulletStyle = resolveBlockRules({
                id: block.id,
                type: 'bullet',
                bulletStyle: blockPropFromMarkup(listEl, 'bullet', 'bulletStyle')
            }).props.bulletStyle;
        }
        if (type === 'full-page') {
            // Read hAlign / vAlign / layout slots back from the markup (rule classes or data-*),
            // never assume them; text is the inner content, not the wrapper.
            var fpEl = meta.el || null;
            if (typeof document !== 'undefined') {
                var fpHost = document.createElement('div');
                fpHost.innerHTML = innerHtml;
                fpEl = fpEl || fpHost.querySelector('.studio-lean-full-page') || fpHost;
                takeFullPageFromLean(block, fpHost);
            }
            var fpProps = resolveBlockRules({
                id: block.id,
                type: 'full-page',
                hAlign: blockPropFromMarkup(fpEl, 'full-page', 'hAlign'),
                vAlign: blockPropFromMarkup(fpEl, 'full-page', 'vAlign'),
                layout: blockPropFromMarkup(fpEl, 'full-page', 'layout')
            }).props;
            block.hAlign = fpProps.hAlign;
            block.vAlign = fpProps.vAlign;
            if (fpProps.layout && fpProps.layout !== 'basic') {
                block.layout = fpProps.layout;
            }
        }
        if (TSL_EXT_TYPE_RE.test(type) && typeof document !== 'undefined') {
            recoverExtBlockFromLean(block, meta.el, innerHtml);
        }
        if (meta.dropCap) {
            block.dropCap = parseDropCapComment(meta.dropCap);
        }
        if (meta.number) {
            block.number = String(meta.number).replace(/\.$/, '');
        }
        var deckField = deckFieldForType(type);
        if (deckField && typeof document !== 'undefined') {
            var deckHost = document.createElement('div');
            deckHost.innerHTML = block.text || '';
            var deckSlot = deckHost.querySelector('.tsl-subslot');
            if (deckSlot) {
                var deckHtml = deckSlot.innerHTML;
                deckSlot.parentNode.removeChild(deckSlot);
                block.text = deckHost.innerHTML;
                if (plainText(deckHtml)) {
                    block[deckField] = deckHtml;
                }
            }
        }
        return block;
    }

    /** §6.23 lean → block: read content fields and rule flags back from the markup. */
    function recoverExtBlockFromLean(block, el, innerHtml) {
        var host = document.createElement('div');
        host.innerHTML = innerHtml;
        var root = host.querySelector('.studio-lean-' + block.type) || el || host;
        var type = block.type;
        var rules = ruleSetForType(type);
        if (type === 'mathml') {
            var m = root.querySelector('math');
            var srcEl = root.querySelector('.studio-lean-mathml-source');
            if (m) {
                // display lives on the block (rule flag), not in the stored source.
                m = m.cloneNode(true);
                m.removeAttribute('display');
                m.setAttribute('xmlns', TSL_MATHML_NS);
            }
            block.source = m ? m.outerHTML : (srcEl ? srcEl.textContent : '');
            block.display = !!(rules.display && rules.display.flag && root.classList
                && root.classList.contains(rules.display.flag));
            delete block.text;
            return;
        }
        if (type === 'stage-speech') {
            var nm = root.querySelector('.studio-lean-stage-name');
            var tx = root.querySelector('.studio-lean-stage-text');
            block.character = nm ? nm.textContent : '';
            block.text = tx ? tx.innerHTML : '';
            return;
        }
        if (type === 'script-scene') {
            var flag = rules.showSceneNumbers && rules.showSceneNumbers.flag;
            block.showSceneNumbers = !!(flag && root.classList && root.classList.contains(flag));
            if (block.showSceneNumbers) {
                var nl = root.querySelector('.studio-lean-scene-num--left');
                var nr = root.querySelector('.studio-lean-scene-num--right');
                var st = root.querySelector('.studio-lean-scene-text');
                block.sceneNumberLeft = nl ? nl.getAttribute('data-scene-number') || '' : '';
                block.sceneNumberRight = nr ? nr.getAttribute('data-scene-number') || '' : '';
                block.text = st ? st.innerHTML : '';
                return;
            }
        }
        block.text = root === host ? host.innerHTML : root.innerHTML;
    }

    function leanHtmlToEnvelope(html) {
        var src = String(html || '');
        var header = null;
        var m = src.match(/<!--\s*studio:tsl-settings\s+encoding="b64"\s+([A-Za-z0-9+\/=]+)\s*-->/);
        if (m) {
            try {
                var pack = JSON.parse(b64ToUtf8(m[1]));
                if (pack && pack.header) {
                    header = pack.header;
                }
            } catch (e) { /* ignore */ }
        }
        var doc = new DOMParser().parseFromString(src, 'text/html');
        var article = doc.querySelector('article.studio-lean-article, article.studio-lean-tsl');
        if (!article) {
            article = doc.createElement('article');
            article.className = 'studio-lean-article studio-lean-tsl';
            article.innerHTML = src;
        }
        if (!header) {
            header = headerFromArticleAttrs(article);
        }
        var inner = article.innerHTML;
        var blocks = [];
        var re = /<!--\s*studio:block-start\s+([^>]*?)-->([\s\S]*?)<!--\s*studio:block-end\s*-->/g;
        var match;
        while ((match = re.exec(inner)) !== null) {
            var b = leanRegionToBlock(parseLeanBlockCommentAttrs(match[1]), match[2]);
            if (b) {
                blocks.push(b);
            }
        }
        if (!blocks.length) {
            var walkLeanChildren = function (parent) {
                var kids = parent.children;
                var ki;
                for (ki = 0; ki < kids.length; ki++) {
                    var el = kids[ki];
                    if (el.nodeType !== 1) {
                        continue;
                    }
                    var elCls = ' ' + el.className + ' ';
                    if (elCls.indexOf(' studio-lean-row ') >= 0 || elCls.indexOf(' studio-lean-col ') >= 0
                        || elCls.indexOf(' post-lean-html-article-wrap ') >= 0
                        || elCls.indexOf(' document-tsl ') >= 0 || elCls.indexOf(' post-lean-html ') >= 0) {
                        walkLeanChildren(el);
                        continue;
                    }
                    pushLeanChild(el);
                }
            };
            var pushLeanChild = function (el) {
                var type = el.getAttribute('data-block-type');
                var cls = ' ' + el.className + ' ';
                if (!type && cls.indexOf(' studio-lean-pagebreak ') >= 0) {
                    type = 'newpage';
                } else if (!type && el.tagName === 'H1' && cls.indexOf(' studio-lean-title ') >= 0) {
                    type = 'title';
                } else if (!type && cls.indexOf(' studio-lean-subtitle ') >= 0) {
                    type = 'subtitle';
                } else if (!type && /^H[1-3]$/.test(el.tagName)) {
                    type = el.tagName.toLowerCase();
                } else if (!type && el.tagName === 'BLOCKQUOTE') {
                    type = 'quote';
                } else if (!type && el.tagName === 'PRE') {
                    type = 'code';
                } else if (!type && el.tagName === 'HR') {
                    type = 'divider';
                } else if (!type && el.tagName === 'ASIDE') {
                    type = 'aside';
                } else if (!type && cls.indexOf(' studio-lean-back-cover ') >= 0) {
                    type = 'back-cover';
                } else if (!type && cls.indexOf(' studio-lean-front-cover ') >= 0) {
                    type = 'front-cover';
                } else if (!type && (cls.indexOf(' studio-lean-colophon ') >= 0 || cls.indexOf(' tsl-block--colophon ') >= 0)) {
                    type = 'colophon';
                } else if (!type && (cls.indexOf(' studio-lean-footnotes ') >= 0 || cls.indexOf(' tsl-block--footnotes ') >= 0)) {
                    type = 'footnotes';
                } else if (!type && (cls.indexOf(' studio-lean-poetry ') >= 0 || cls.indexOf(' tsl-block--poetry ') >= 0)) {
                    type = 'poetry';
                } else if (!type && cls.indexOf(' studio-lean-full-page ') >= 0) {
                    type = 'full-page';
                } else if (!type && cls.indexOf(' studio-lean-manuscript-title ') >= 0) {
                    type = 'manuscript-title';
                } else if (!type && /\sstudio-lean-((script|stage)-[a-z]+|mathml)\s/.test(cls)) {
                    type = cls.match(/\sstudio-lean-((script|stage)-[a-z]+|mathml)\s/)[1];
                } else if (!type) {
                    type = 'paragraph';
                }
                var meta = {
                    type: type,
                    id: el.getAttribute('data-block-id') || '',
                    align: blockPropFromMarkup(el, type, 'align')
                        || resolveBlockRules({ type: type, align: el.style && el.style.textAlign }).props.align,
                    cols: 2,
                    el: el
                };
                if (type === 'newpage') {
                    meta.breakTo = el.getAttribute('data-break') || '';
                }
                var piece = type === 'code' ? codePlainText(el.textContent) : el.innerHTML;
                var deckHtml = '';
                if (type === 'title' || type === 'h1' || type === 'h2' || type === 'h3') {
                    var taken = takeDeckFromLeanClone(el, type);
                    piece = taken.text;
                    deckHtml = taken.deck;
                }
                var blk = leanRegionToBlock(meta, piece);
                if (!blk && deckFieldForType(type) && plainText(deckHtml)) {
                    blk = {
                        id: meta.id || ('b' + Math.random().toString(36).slice(2, 8)),
                        type: type,
                        align: meta.align || 'left',
                        theme: null,
                        cols: meta.cols || 2,
                        text: ''
                    };
                }
                if (blk) {
                    var hn = el.getAttribute('data-heading-number');
                    if (hn) {
                        blk.number = String(hn).replace(/\.$/, '');
                    }
                    if (type === 'h1') {
                        var sinkVal = blockPropFromMarkup(el, 'h1', 'sink');
                        if (sinkVal && sinkVal !== 'none') {
                            blk.sink = sinkVal;
                        }
                        var hpImg = el.querySelector('img.tsl-h1-headpiece, img.studio-lean-h1-headpiece');
                        if (hpImg && hpImg.getAttribute('src')) {
                            blk.headpiece = hpImg.getAttribute('src');
                            var hpW = Number(hpImg.getAttribute('data-headpiece-width') || String(hpImg.style.width || '').replace('%', ''));
                            if (isFinite(hpW) && Math.round(hpW) !== 32) {
                                blk.headpieceWidth = Math.max(12, Math.min(100, Math.round(hpW)));
                            }
                            if (!blk.sink) {
                                blk.sink = 'top-third';
                            }
                        }
                    }
                    var deckField = deckFieldForType(type);
                    if (deckField && plainText(deckHtml)) {
                        blk[deckField] = deckHtml;
                    }
                    blocks.push(blk);
                }
            };
            walkLeanChildren(article);
        }
        var footnotes = [];
        var fnB64 = article.getAttribute('data-tsl-footnotes-b64');
        if (fnB64) {
            try {
                footnotes = normalizeFootnoteItems(JSON.parse(b64ToUtf8(fnB64)));
            } catch (eFn) { /* ignore */ }
        }
        var document = { blocks: blocks };
        if (footnotes.length) {
            document.footnotes = footnotes;
        }
        return {
            format: 'talesmith-lang',
            version: 0.1,
            header: header,
            document: document,
            footnotes: footnotes
        };
    }

    function envelopeToText(envelope) {
        return JSON.stringify(envelope, null, 2) + '\n';
    }

    function mountLeanHtml(mount, parsed) {
        parsed = normalizeTslParsed(parsed);
        if (!mount || !parsed) {
            return null;
        }
        mount._tslParsed = parsed;
        var viewVersion = tslDocumentIsVersioned(parsed.header, parsed.blocks)
            ? (mount._tslViewVersion || tslLatestDocumentVersion(parsed.header))
            : tslPublishedVersionLabel(parsed.header);
        mount._tslViewVersion = viewVersion;
        var leanHeader = parsed.header;
        if (leanHeader && typeof leanHeader === 'object') {
            leanHeader = Object.assign({}, leanHeader, {
                _tslViewVersion: viewVersion,
                _tslKeepVersionToken: tslDocumentIsVersioned(parsed.header, parsed.blocks)
                    && tslDocumentVersionState(parsed.header).labels.length > 1
            });
        }
        var lean = toLeanHtml({
            header: leanHeader,
            blocks: tslDocumentIsVersioned(parsed.header, parsed.blocks)
                ? tslBlocksForDocumentVersion(parsed.blocks, parsed.header, viewVersion)
                : parsed.blocks,
            footnotes: parsed.footnotes
        });
        mount.innerHTML = '';
        var shell = document.createElement('div');
        shell.className = 'document-tsl post-lean-html';
        shell.setAttribute('data-tsl-lean-wrap', '1');
        var wrap = document.createElement('div');
        wrap.className = 'post-lean-html-article-wrap';
        var article = document.createElement('article');
        article.className = 'studio-lean-article studio-lean-tsl';
        Object.keys(lean.attrs).forEach(function (key) {
            article.setAttribute(key, lean.attrs[key]);
        });
        article.innerHTML = lean.bodyHtml;
        applyTslLayoutVarsToArticle(article);
        wrap.appendChild(article);
        shell.appendChild(wrap);
        mount.appendChild(shell);
        /* After attach: applyLeanReadingPrefs also stamps theme/width/layout on the
           .document-tsl shell via closest(); before attach the shell kept the light
           defaults on first load/refresh in scroll layout. */
        applyLeanReadingPrefs(article);
        bindInDocumentAnchorClicks(article);
        bindFootnoteClicks(article);
        bindTslExpandOverlays(article);
        syncMountHostLayout(mount);
        if (mount.hasAttribute('data-tsl-mount')) {
            mount._tslRenderJob = null;
            notifyTslRender(mount, 'complete', article);
        }
        return article;
    }

    function loadUrl(url, mount, mode) {
        return fetch(url).then(function (res) {
            if (!res.ok) {
                throw new Error('Could not load ' + url);
            }
            return res.text();
        }).then(function (text) {
            var parsed = parse(text);
            if (mode === 'lean') {
                return mountLeanHtml(mount, parsed);
            }
            return remountTslMount(mount, parsed);
        });
    }

    function loadText(text, mount, mode) {
        var parsed = parse(text);
        if (mode === 'lean') {
            return mountLeanHtml(mount, parsed);
        }
        return remountTslMount(mount, parsed);
    }

    function display(mount, parsed, mode) {
        if (mount) {
            mount._tslParsed = parsed;
            mount._tslCompactDidInitialRepaginate = false;
            mount._tslCompactRepaginating = false;
            stampTslReadingCapabilities(parsed && parsed.header, mount);
        }
        if (mode === 'lean') {
            return mountLeanHtml(mount, parsed);
        }
        var out = remountTslMount(mount, parsed);
        syncMountHostLayout(mount);
        return out;
    }

    function findTslLeanArticle(root) {
        if (!root || !root.querySelector) {
            return null;
        }
        return root.querySelector('.studio-lean-tsl')
            || root.querySelector('article.studio-lean-article[data-tsl-w-mm]')
            || root.querySelector('[data-tsl-w-mm]')
            || root.querySelector('.post-lean-html-article-wrap')
            || (root.classList && root.classList.contains('post-lean-html-article-wrap') ? root : null)
            || root.querySelector('.studio-lean-row');
    }

    function leanSupportsPagination(article, wrapHtml) {
        if (!article) {
            return false;
        }
        if (article.getAttribute('data-tsl-header-b64')) {
            return true;
        }
        if (article.getAttribute('data-tsl-w-mm') && article.getAttribute('data-tsl-h-mm')) {
            return true;
        }
        if (wrapHtml && /studio:tsl-settings\s+encoding="b64"/.test(wrapHtml)) {
            return true;
        }
        if (article.querySelector && article.querySelector('.studio-lean-row, .studio-lean-col')) {
            return true;
        }
        return !!(article.classList && article.classList.contains('studio-lean-row'));
    }

    function readerEnvelopeHasComicPayload(blocks) {
        if (!Array.isArray(blocks)) {
            return false;
        }
        var i;
        for (i = 0; i < blocks.length; i += 1) {
            var b = blocks[i];
            if (b && b.type === 'comic-page' && b.comic && typeof b.comic === 'object') {
                return true;
            }
        }
        return false;
    }

    /**
     * Reader shell repaginates via enhancePublishedLean; lean HTML does not round-trip
     * comic-page layout or image refs — use the stored .tsl envelope when present.
     */
    function parsedFromReaderLeanSource(readerArticle, wrap) {
        var src = readerArticle && readerArticle._tslEnvelopeSource;
        if (typeof src === 'string' && src.trim() !== '') {
            try {
                return parse(src);
            } catch (e) { /* fall through */ }
        }
        var cached = readerArticle && readerArticle._tslParsedEnvelope;
        if (cached && cached.header && readerEnvelopeHasComicPayload(cached.blocks)) {
            return cached;
        }
        var envelope = leanHtmlToEnvelope('<div class="document-tsl post-lean-html">' + (wrap ? wrap.innerHTML : '') + '</div>');
        return { header: envelope.header, blocks: envelope.document.blocks };
    }

    function mountReaderEnvelope(host, jsonText) {
        if (!host || !jsonText) {
            return null;
        }
        var readerArticle = host.matches && host.matches('[data-reader-article]')
            ? host : host.querySelector('[data-reader-article]');
        if (!readerArticle) {
            readerArticle = host;
        }
        var shell = readerArticle.querySelector('.document-tsl');
        if (!shell) {
            shell = document.createElement('div');
            shell.className = 'document-tsl post-lean-html';
            var wrap0 = document.createElement('div');
            wrap0.className = 'post-lean-html-article-wrap';
            shell.appendChild(wrap0);
            readerArticle.appendChild(shell);
        }
        var wrap = shell.querySelector('.post-lean-html-article-wrap') || shell;
        var parsed;
        try {
            parsed = parse(String(jsonText));
        } catch (e) {
            return null;
        }
        readerArticle._tslEnvelopeSource = String(jsonText);
        stampTslReadingCapabilities(parsed.header, readerArticle);
        var layout = urlForcedLayout() || readerArticle.getAttribute('data-tsl-layout');
        if (layout !== 'scroll' && layout !== 'pages') {
            layout = getTslLayout();
        }
        if (layout === 'scroll') {
            wrap.classList.remove('tsl-reader-player-mount');
            wrap.removeAttribute('data-tsl-mount');
            readerArticle._tslParsedEnvelope = parsed;
            mountLeanHtml(wrap, applyDocStyle(parsed));
            applyTslLayoutVarsToArticle(findTslLeanArticle(wrap));
            applyLeanReadingPrefs(findTslLeanArticle(wrap));
            readerArticle._tslPlayer = { mode: 'scroll' };
            return readerArticle._tslPlayer;
        }
        ensureLeanBackupFromParsed(readerArticle, parsed);
        readerArticle._tslParsedEnvelope = parsed;
        wrap.innerHTML = '';
        wrap.classList.add('tsl-reader-player-mount');
        wrap.setAttribute('data-tsl-mount', 'reader');
        var root = remountTslMount(wrap, parsed);
        var player = {
            mode: 'pages',
            root: root,
            step: function (delta) {
                var live = player.root;
                if (live && typeof live._tslPagerStep === 'function') {
                    live._tslPagerStep(delta);
                }
            },
            refresh: function () {
                var live = player.root;
                if (live && typeof live._tslPagerRefresh === 'function') {
                    live._tslPagerRefresh();
                }
            },
            goToIndex: function (idx) {
                var live = player.root;
                if (live && typeof live._tslPagerGoToIndex === 'function') {
                    return live._tslPagerGoToIndex(idx);
                }
                return false;
            },
            progress: function () {
                var live = player.root;
                if (!live || typeof live._tslPagerInfo !== 'function') {
                    return { index: 0, total: 0, view: '', frac: 0 };
                }
                var info = live._tslPagerInfo();
                var frac = info.total > 1 ? info.index / (info.total - 1) : (info.total ? 1 : 0);
                return {
                    index: info.index,
                    total: info.total,
                    view: info.view,
                    frac: frac
                };
            }
        };
        readerArticle._tslPlayer = player;
        return player;
    }

    function enhancePublishedLean(host) {
        if (!host) {
            return null;
        }
        var readerArticle = host.matches && host.matches('[data-reader-article]')
            ? host : host.querySelector('[data-reader-article]');
        if (!readerArticle) {
            readerArticle = host;
        }
        var shell = readerArticle.querySelector('.document-tsl');
        if (!shell) {
            var leanOnly = findTslLeanArticle(readerArticle);
            if (!leanOnly) {
                return null;
            }
            applyTslLayoutVarsToArticle(leanOnly);
            applyLeanReadingPrefs(leanOnly);
            bindInDocumentAnchorClicks(leanOnly);
            bindFootnoteClicks(leanOnly);
            bindTslExpandOverlays(leanOnly);
            readerArticle._tslPlayer = { mode: 'scroll' };
            return readerArticle._tslPlayer;
        }
        var wrap = shell.querySelector('.post-lean-html-article-wrap') || shell;
        var leanArticle = findTslLeanArticle(wrap);
        if (leanArticle && !readerArticle._tslLeanBackup) {
            readerArticle._tslLeanBackup = wrap.innerHTML;
        }
        var layout = urlForcedLayout() || readerArticle.getAttribute('data-tsl-layout');
        if (layout !== 'scroll' && layout !== 'pages') {
            layout = getTslLayout();
        }
        var existing = readerArticle._tslPlayer;
        if (layout === 'pages' && existing && existing.mode === 'pages' && existing.root && existing.root.isConnected) {
            return existing;
        }
        if (layout === 'scroll' && existing && existing.mode === 'scroll' && findTslLeanArticle(wrap)) {
            applyTslLayoutVarsToArticle(findTslLeanArticle(wrap));
            applyLeanReadingPrefs(findTslLeanArticle(wrap));
            return existing;
        }
        if (layout === 'scroll') {
            var leanScroll = restoreLeanScrollWrap(wrap, readerArticle);
            applyTslLayoutVarsToArticle(leanScroll);
            applyLeanReadingPrefs(leanScroll);
            bindInDocumentAnchorClicks(leanScroll);
            bindFootnoteClicks(leanScroll);
            bindTslExpandOverlays(leanScroll);
            readerArticle._tslPlayer = { mode: 'scroll' };
            return readerArticle._tslPlayer;
        }
        if (readerArticle._tslLeanBackup && !findTslLeanArticle(wrap)) {
            wrap.innerHTML = readerArticle._tslLeanBackup;
            leanArticle = findTslLeanArticle(wrap);
        }
        if (!leanArticle || !leanSupportsPagination(leanArticle, wrap.innerHTML)) {
            applyTslLayoutVarsToArticle(leanArticle);
            applyLeanReadingPrefs(leanArticle);
            readerArticle._tslPlayer = { mode: 'scroll' };
            return readerArticle._tslPlayer;
        }
        var parsed = parsedFromReaderLeanSource(readerArticle, wrap);
        readerArticle._tslParsedEnvelope = parsed;
        wrap.innerHTML = '';
        wrap.classList.add('tsl-reader-player-mount');
        wrap.setAttribute('data-tsl-mount', 'reader');
        var root = remountTslMount(wrap, parsed);
        wrap._tslCompactRepaginate = function () {
            if (!tslCompactPagerHost()) {
                return;
            }
            var idx = 0;
            if (readerArticle._tslPlayer && typeof readerArticle._tslPlayer.progress === 'function') {
                idx = readerArticle._tslPlayer.progress().index;
            }
            readerArticle._tslPlayer = null;
            var next = enhancePublishedLean(readerArticle);
            if (next && next.mode === 'pages' && typeof next.goToIndex === 'function' && idx > 0) {
                next.goToIndex(idx);
            }
        };
        var player = {
            mode: 'pages',
            root: root,
            step: function (delta) {
                var live = player.root;
                if (live && typeof live._tslPagerStep === 'function') {
                    live._tslPagerStep(delta);
                }
            },
            refresh: function () {
                var live = player.root;
                if (live && typeof live._tslPagerRefresh === 'function') {
                    live._tslPagerRefresh();
                }
            },
            goToIndex: function (idx) {
                var live = player.root;
                if (live && typeof live._tslPagerGoToIndex === 'function') {
                    return live._tslPagerGoToIndex(idx);
                }
                return false;
            },
            progress: function () {
                var live = player.root;
                if (!live || typeof live._tslPagerInfo !== 'function') {
                    return { index: 0, total: 0, frac: 0 };
                }
                var info = live._tslPagerInfo();
                var frac = info.total > 1 ? info.index / (info.total - 1) : (info.total ? 1 : 0);
                return {
                    index: info.index,
                    total: info.total,
                    view: info.view,
                    frac: frac
                };
            }
        };
        readerArticle._tslPlayer = player;
        return player;
    }

    function repaginateReaderArticle(readerArticle) {
        if (!readerArticle) {
            return null;
        }
        var layout = urlForcedLayout() || readerArticle.getAttribute('data-tsl-layout');
        if (layout !== 'scroll' && layout !== 'pages') {
            layout = getTslLayout();
        }
        if (layout === 'scroll') {
            var shell = readerArticle.querySelector('.document-tsl');
            var wrap = shell ? (shell.querySelector('.post-lean-html-article-wrap') || shell) : readerArticle;
            var lean = findTslLeanArticle(wrap);
            if (lean) {
                applyTslLayoutVarsToArticle(lean);
                applyLeanReadingPrefs(lean);
            }
            return readerArticle._tslPlayer;
        }
        var prevIdx = 0;
        var prev = readerArticle._tslPlayer;
        if (prev && prev.mode === 'pages' && typeof prev.progress === 'function') {
            prevIdx = prev.progress().index;
        }
        readerArticle._tslPlayer = null;
        var player = enhancePublishedLean(readerArticle);
        if (player && player.mode === 'pages' && typeof player.goToIndex === 'function' && prevIdx > 0) {
            player.goToIndex(prevIdx);
        }
        return player;
    }

    global.TalesmithTsl = {
        parse: parse,
        resolveHeader: resolveHeader,
        synthesizeMergeFields: synthesizeMergeFields,
        mergeFieldValues: mergeFieldValues,
        resolveFields: resolveFields,
        render: render,
        toLeanHtml: toLeanHtml,
        mountLeanHtml: mountLeanHtml,
        leanHtmlToEnvelope: leanHtmlToEnvelope,
        envelopeToText: envelopeToText,
        display: display,
        loadUrl: loadUrl,
        loadText: loadText,
        collectDefaultLayoutHints: collectDefaultLayoutHints,
        getReadingPrefs: getReadingPrefs,
        readingPrefApplies: readingPrefApplies,
        getTslLayout: getTslLayout,
        getTslReadingCapabilities: getTslReadingCapabilities,
        getPageFit: getPageFit,
        setReadingPref: setReadingPref,
        applyReadingPrefs: applyReadingPrefs,
        applyTslLayoutVarsToArticle: applyTslLayoutVarsToArticle,
        applyLeanReadingPrefs: applyLeanReadingPrefs,
        syncMountHostLayout: syncMountHostLayout,
        enhancePublishedLean: enhancePublishedLean,
        repaginateReaderArticle: repaginateReaderArticle,
        mountReaderEnvelope: mountReaderEnvelope,
        syncReadingPrefsUI: syncReadingPrefsUI,
        bindReadingPrefsUI: bindReadingPrefsUI,
        ensureDocStyleUI: ensureDocStyleUI,
        getDocStyle: getDocStyle,
        resetReadingPrefs: resetReadingPrefs,
        collectDocumentOutline: collectDocumentOutline,
        collectVersionChanges: tslCollectVersionChanges,
        jumpToDocumentBlock: tslJumpToDocumentBlock,
        collectTocEntries: collectTocEntries,
        headingAnchorId: headingAnchorId,
        findInDocumentAnchorTarget: findInDocumentAnchorTarget,
        navigateToInDocumentAnchor: navigateToInDocumentAnchor,
        navigateTslDocumentHash: navigateTslDocumentHash,
        scrollTslElementIntoView: scrollTslElementIntoView,
        syncBookmarkDogEars: syncBookmarkDogEars,
        readingSpreadBookmarkSnapshot: readingSpreadBookmarkSnapshot,
        bookmarkDogEarBlockIdsFromItems: bookmarkDogEarBlockIdsFromItems,
        activePagerPageElements: readingRulerPagesInView,
        bindInDocumentAnchorClicks: bindInDocumentAnchorClicks,
        bindFootnoteClicks: bindFootnoteClicks,
        bindTslExpandOverlays: bindTslExpandOverlays,
        stampTslExpandTargets: stampTslExpandTargets,
        tslExpandRestampForHost: tslExpandRestampForHost,
        closeAllTslExpandOverlays: closeAllTslExpandOverlays,
        updateTslPrintPageRule: updateTslPrintPageRule,
        prepareTslPrint: prepareTslPrint,
        printDocument: printDocument,
        /* Spec ruleset (spec/tsl-spec.tsl §5): validate a block / map it to CSS rule classes. */
        blockRules: TSL_BLOCK_RULES,
        defineBlockRules: defineBlockRules,
        resetBlockRules: resetBlockRules,
        validateBlock: resolveBlockRules,
        blockRuleMapping: blockRuleMapping,
        applyLeanRuleClasses: applyLeanRuleClasses
    };

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', bindDocStyleUI);
        } else {
            bindDocStyleUI();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
