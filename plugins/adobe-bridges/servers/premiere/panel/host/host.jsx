// Premiere Pro MCP bridge — ExtendScript side.
// The CEP panel calls __mcp.run(source, isFile) and gets back a JSON string:
//   {"ok":true,"result":<value>}  or  {"ok":false,"error":"...","line":N}
// Premiere's ExtendScript has no built-in JSON, so a small serializer lives here.

$.global.__mcp = (function () {
    function quote(s) {
        s = String(s);
        var out = '"';
        for (var i = 0; i < s.length; i++) {
            var c = s.charAt(i), code = s.charCodeAt(i);
            if (c === '"') out += '\\"';
            else if (c === '\\') out += '\\\\';
            else if (c === '\n') out += '\\n';
            else if (c === '\r') out += '\\r';
            else if (c === '\t') out += '\\t';
            else if (code < 0x20 || code === 0x2028 || code === 0x2029) {
                var h = code.toString(16);
                out += '\\u' + '0000'.substr(h.length) + h;
            } else out += c;
        }
        return out + '"';
    }

    function stringify(v, depth) {
        if (depth > 25) return '"[max depth]"';
        if (v === null || v === undefined) return 'null';
        var t = typeof v;
        if (t === 'number') return isFinite(v) ? String(v) : 'null';
        if (t === 'boolean') return v ? 'true' : 'false';
        if (t === 'string') return quote(v);
        if (t === 'function') return 'null';
        if (v instanceof Array) {
            var a = [];
            for (var i = 0; i < v.length; i++) a.push(stringify(v[i], depth + 1));
            return '[' + a.join(',') + ']';
        }
        try {
            if (v.constructor === Object) {
                var parts = [];
                for (var k in v) {
                    if (k === '__proto__') continue;
                    if (v.hasOwnProperty(k) && typeof v[k] !== 'function' && v[k] !== undefined) {
                        parts.push(quote(k) + ':' + stringify(v[k], depth + 1));
                    }
                }
                return '{' + parts.join(',') + '}';
            }
            // Host DOM objects (Sequence, TrackItem, Time...): return their string form.
            return quote(String(v));
        } catch (e) {
            return quote('[unserializable: ' + e + ']');
        }
    }

    function run(__src, __isFile) {
        try {
            var __r = __isFile ? $.evalFile(new File(__src)) : eval(__src);
            return '{"ok":true,"result":' + stringify(__r, 0) + '}';
        } catch (e) {
            return '{"ok":false,"error":' + quote(String(e)) + ',"line":' + (e.line || 0) + '}';
        }
    }

    return { run: run, stringify: stringify, version: 2 };
})();
