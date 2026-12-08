// Photoshop MCP bridge — ExtendScript side.
// Loaded by each request's wrapper via $.evalFile, then:
//   __mcp.run(scriptPath, undoName) -> JSON string
//   {"ok":true,"result":<value>}  or  {"ok":false,"error":"...","line":N}
// Photoshop's ExtendScript has no built-in JSON, so a small serializer lives here.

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
            // UnitValue (e.g. doc.width): return the number in its own unit.
            if (typeof UnitValue !== 'undefined' && v instanceof UnitValue) return stringify(v.value, depth);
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
            // Host DOM objects (Document, ArtLayer, ...): return their string form.
            return quote(String(v));
        } catch (e) {
            return quote('[unserializable: ' + e + ']');
        }
    }

    var state = {};

    // Called (possibly from inside suspendHistory) to evaluate the user's script file.
    function exec() {
        try {
            state.result = $.evalFile(new File(state.path));
            state.ok = true;
        } catch (e) {
            state.ok = false;
            state.error = String(e);
            state.line = e.line || 0;
        }
    }

    function run(path, undoName) {
        state = { path: path };
        var oldDialogs = app.displayDialogs;
        app.displayDialogs = DialogModes.NO; // a modal dialog would hang the AppleScript call
        try {
            if (undoName && app.documents.length) {
                // One history state for the whole script.
                app.activeDocument.suspendHistory(undoName, '__mcp.exec()');
            } else {
                exec();
            }
        } catch (e) {
            state.ok = false;
            state.error = String(e);
            state.line = e.line || 0;
        } finally {
            app.displayDialogs = oldDialogs;
        }
        if (state.ok) return '{"ok":true,"result":' + stringify(state.result, 0) + '}';
        return '{"ok":false,"error":' + quote(state.error) + ',"line":' + state.line + '}';
    }

    return { run: run, exec: exec, stringify: stringify, version: 1 };
})();
