"""Minimal DEX (version 035) writer for the Bell Method WebView shell.

Emits one class:

    public class <pkg>.MainActivity extends android.app.Activity {
        private WebView web;
        public MainActivity() { super(); }
        protected void onCreate(Bundle b) {
            super.onCreate(b);
            Window w = getWindow();
            w.setStatusBarColor(BG); w.setNavigationBarColor(BG);
            web = new WebView(this);
            web.setBackgroundColor(BG);
            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
            web.loadUrl("file:///android_asset/www/index.html");
            setContentView(web);
        }
        public void onBackPressed() {
            WebView v = web;
            if (v != null) {
                String u = v.getUrl();
                if (u != null && !u.endsWith("#/") && !u.endsWith("index.html") && v.canGoBack()) { v.goBack(); return; }
            }
            super.onBackPressed();
        }
    }
"""
import hashlib
import struct
import zlib

NO_INDEX = 0xFFFFFFFF


def uleb(n):
    out = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def mutf8(s):
    # ASCII-only strings in this file; MUTF-8 == UTF-8 for them.
    assert all(ord(c) < 0x80 and c != '\x00' for c in s), s
    return uleb(len(s)) + s.encode('ascii') + b'\x00'


def align(buf, n=4):
    while len(buf) % n:
        buf.append(0)


class Dex:
    def __init__(self):
        self.strings = set()
        self.types = set()
        self.protos = set()  # (shorty, ret, params tuple)
        self.fields = set()  # (cls, type, name)
        self.methods = set()  # (cls, name, (ret, params))

    def shorty(self, ret, params):
        def s(t):
            return 'L' if t[0] in 'L[' else t
        return s(ret) + ''.join(s(p) for p in params)

    def add_type(self, t):
        self.types.add(t)
        self.strings.add(t)

    def add_proto(self, ret, params):
        sh = self.shorty(ret, params)
        self.strings.add(sh)
        self.add_type(ret)
        for p in params:
            self.add_type(p)
        self.protos.add((sh, ret, tuple(params)))

    def add_field(self, cls, typ, name):
        self.add_type(cls)
        self.add_type(typ)
        self.strings.add(name)
        self.fields.add((cls, typ, name))

    def add_method(self, cls, name, ret, params):
        self.add_type(cls)
        self.strings.add(name)
        self.add_proto(ret, params)
        self.methods.add((cls, name, (ret, tuple(params))))

    def finalize(self):
        self.s_list = sorted(self.strings)  # ASCII: byte order == UTF-16 order
        self.s_idx = {s: i for i, s in enumerate(self.s_list)}
        self.t_list = sorted(self.types, key=lambda t: self.s_idx[t])
        self.t_idx = {t: i for i, t in enumerate(self.t_list)}

        def proto_key(p):
            sh, ret, params = p
            return (self.t_idx[ret], [self.t_idx[x] for x in params])
        self.p_list = sorted(self.protos, key=proto_key)
        self.p_idx = {(p[1], p[2]): i for i, p in enumerate(self.p_list)}

        self.f_list = sorted(self.fields, key=lambda f: (self.t_idx[f[0]], self.s_idx[f[2]], self.t_idx[f[1]]))
        self.f_idx = {f: i for i, f in enumerate(self.f_list)}

        self.m_list = sorted(self.methods, key=lambda m: (self.t_idx[m[0]], self.s_idx[m[1]], self.p_idx[(m[2][0], m[2][1])]))
        self.m_idx = {m: i for i, m in enumerate(self.m_list)}

    def mid(self, cls, name, ret, params):
        return self.m_idx[(cls, name, (ret, tuple(params)))]


# ---- instruction encoders (all return lists of 16-bit code units) ----
def i_return_void():
    return [0x000E]


def i_const4(a, lit):
    return [0x12 | (((lit & 0xF) << 4 | a) << 8)]


def i_const(a, lit32):
    lit32 &= 0xFFFFFFFF
    return [0x14 | (a << 8), lit32 & 0xFFFF, lit32 >> 16]


def i_const_string(a, sidx):
    return [0x1A | (a << 8), sidx]


def i_new_instance(a, tidx):
    return [0x22 | (a << 8), tidx]


def i_move_result(a):
    return [0x0A | (a << 8)]


def i_move_result_object(a):
    return [0x0C | (a << 8)]


def i_iget_object(a, b, fidx):
    return [0x54 | ((b << 4 | a) << 8), fidx]


def i_iput_object(a, b, fidx):
    return [0x5B | ((b << 4 | a) << 8), fidx]


def i_if_eqz(a, off):
    return [0x38 | (a << 8), off & 0xFFFF]


def i_if_nez(a, off):
    return [0x39 | (a << 8), off & 0xFFFF]


def invoke(op, regs, midx):
    n = len(regs)
    assert n <= 4
    rr = list(regs) + [0] * (4 - n)
    c, d, e, f = rr
    # format 35c: A|G|op  BBBB  F|E|D|C   (G unused, A = arg count)
    return [op | (n << 12), midx, c | (d << 4) | (e << 8) | (f << 12)]


def inv_virtual(regs, midx):
    return invoke(0x6E, regs, midx)


def inv_super(regs, midx):
    return invoke(0x6F, regs, midx)


def inv_direct(regs, midx):
    return invoke(0x70, regs, midx)


def build_dex(pkg, bg_argb=0xFF0A0B0E, url='file:///android_asset/www/index.html'):
    MA = 'L' + pkg.replace('.', '/') + '/MainActivity;'
    ACT = 'Landroid/app/Activity;'
    WV = 'Landroid/webkit/WebView;'
    WS = 'Landroid/webkit/WebSettings;'
    WIN = 'Landroid/view/Window;'
    BUNDLE = 'Landroid/os/Bundle;'
    CTX = 'Landroid/content/Context;'
    VIEW = 'Landroid/view/View;'
    STR = 'Ljava/lang/String;'

    d = Dex()
    d.add_type(MA)
    d.add_type(ACT)
    d.add_field(MA, WV, 'web')
    M = [
        (ACT, '<init>', 'V', []),
        (ACT, 'onCreate', 'V', [BUNDLE]),
        (ACT, 'onBackPressed', 'V', []),
        (ACT, 'getWindow', WIN, []),
        (ACT, 'setContentView', 'V', [VIEW]),
        (WIN, 'setStatusBarColor', 'V', ['I']),
        (WIN, 'setNavigationBarColor', 'V', ['I']),
        (WV, '<init>', 'V', [CTX]),
        (WV, 'setBackgroundColor', 'V', ['I']),
        (WV, 'getSettings', WS, []),
        (WV, 'loadUrl', 'V', [STR]),
        (WV, 'getUrl', STR, []),
        (WV, 'canGoBack', 'Z', []),
        (WV, 'goBack', 'V', []),
        (WS, 'setJavaScriptEnabled', 'V', ['Z']),
        (WS, 'setDomStorageEnabled', 'V', ['Z']),
        (STR, 'endsWith', 'Z', [STR]),
        (MA, '<init>', 'V', []),
        (MA, 'onCreate', 'V', [BUNDLE]),
        (MA, 'onBackPressed', 'V', []),
    ]
    for m in M:
        d.add_method(*m)
    for s in (url, '#/', 'index.html'):
        d.strings.add(s)
    d.finalize()
    m = lambda cls, name, ret, params: d.mid(cls, name, ret, params)
    fweb = d.f_idx[(MA, WV, 'web')]

    # ---- <init>: registers 1 (p0 = v0)
    init_code = inv_direct([0], m(ACT, '<init>', 'V', [])) + i_return_void()
    init = dict(regs=1, ins=1, outs=1, insns=init_code)

    # ---- onCreate: v0..v3 locals, p0=v4 (this), p1=v5 (bundle)
    c = []
    c += inv_super([4, 5], m(ACT, 'onCreate', 'V', [BUNDLE]))
    c += inv_virtual([4], m(ACT, 'getWindow', WIN, []))
    c += i_move_result_object(1)
    c += i_const(2, bg_argb)
    c += inv_virtual([1, 2], m(WIN, 'setStatusBarColor', 'V', ['I']))
    c += inv_virtual([1, 2], m(WIN, 'setNavigationBarColor', 'V', ['I']))
    c += i_new_instance(1, d.t_idx[WV])
    c += inv_direct([1, 4], m(WV, '<init>', 'V', [CTX]))
    c += i_iput_object(1, 4, fweb)
    c += inv_virtual([1, 2], m(WV, 'setBackgroundColor', 'V', ['I']))
    c += inv_virtual([1], m(WV, 'getSettings', WS, []))
    c += i_move_result_object(3)
    c += i_const4(0, 1)
    c += inv_virtual([3, 0], m(WS, 'setJavaScriptEnabled', 'V', ['Z']))
    c += inv_virtual([3, 0], m(WS, 'setDomStorageEnabled', 'V', ['Z']))
    c += i_const_string(3, d.s_idx[url])
    c += inv_virtual([1, 3], m(WV, 'loadUrl', 'V', [STR]))
    c += inv_virtual([4, 1], m(ACT, 'setContentView', 'V', [VIEW]))
    c += i_return_void()
    oncreate = dict(regs=6, ins=2, outs=2, insns=c)

    # ---- onBackPressed: v0 web, v1 url, v2 tmp/bool, p0 = v3
    # Labels resolved by building with placeholders.
    prog = []  # list of (kind, payload)

    def emit(units, label=None, branch=None):
        prog.append([units, label, branch])

    emit(i_iget_object(0, 3, fweb))
    emit(i_if_eqz(0, 0), branch='SUPER')
    emit(inv_virtual([0], m(WV, 'getUrl', STR, [])))
    emit(i_move_result_object(1))
    emit(i_if_eqz(1, 0), branch='SUPER')
    emit(i_const_string(2, d.s_idx['#/']))
    emit(inv_virtual([1, 2], m(STR, 'endsWith', 'Z', [STR])))
    emit(i_move_result(2))
    emit(i_if_nez(2, 0), branch='SUPER')
    emit(i_const_string(2, d.s_idx['index.html']))
    emit(inv_virtual([1, 2], m(STR, 'endsWith', 'Z', [STR])))
    emit(i_move_result(2))
    emit(i_if_nez(2, 0), branch='SUPER')
    emit(inv_virtual([0], m(WV, 'canGoBack', 'Z', [])))
    emit(i_move_result(2))
    emit(i_if_eqz(2, 0), branch='SUPER')
    emit(inv_virtual([0], m(WV, 'goBack', 'V', [])))
    emit(i_return_void())
    emit(inv_super([3], m(ACT, 'onBackPressed', 'V', [])), label='SUPER')
    emit(i_return_void())
    # resolve
    pos, labels = 0, {}
    for p in prog:
        p.append(pos)
        if p[1]:
            labels[p[1]] = pos
        pos += len(p[0])
    back_code = []
    for units, label, branch, at in prog:
        units = list(units)
        if branch:
            units[1] = (labels[branch] - at) & 0xFFFF
        back_code += units
    onback = dict(regs=4, ins=1, outs=2, insns=back_code)

    # ---------------- layout ----------------
    n_s, n_t, n_p, n_f, n_m = len(d.s_list), len(d.t_list), len(d.p_list), len(d.f_list), len(d.m_list)
    off = 0x70
    string_ids_off = off; off += 4 * n_s
    type_ids_off = off; off += 4 * n_t
    proto_ids_off = off; off += 12 * n_p
    field_ids_off = off; off += 8 * n_f
    method_ids_off = off; off += 8 * n_m
    class_defs_off = off; off += 32
    data_off = off

    data = bytearray()

    def here():
        return data_off + len(data)

    # code items
    code_offs = {}
    code_start = here()
    for key, ci in (('init', init), ('onCreate', oncreate), ('onBack', onback)):
        align(data, 4)
        code_offs[key] = here()
        data += struct.pack('<HHHHII', ci['regs'], ci['ins'], ci['outs'], 0, 0, len(ci['insns']))
        for u in ci['insns']:
            data += struct.pack('<H', u)
    n_code = 3

    # type lists (parameters) — one per distinct non-empty param tuple
    align(data, 4)
    tl_start = here()
    tl_offs = {}
    for sh, ret, params in d.p_list:
        if params and params not in tl_offs:
            align(data, 4)
            tl_offs[params] = here()
            data += struct.pack('<I', len(params))
            for p in params:
                data += struct.pack('<H', d.t_idx[p])
    n_tl = len(tl_offs)

    # string data
    sd_start = here()
    s_offs = []
    for s in d.s_list:
        s_offs.append(here())
        data += mutf8(s)

    # class data
    cd_off = here()
    direct = sorted([(m(MA, '<init>', 'V', []), 0x10001, code_offs['init'])])
    virtual = sorted([
        (m(MA, 'onCreate', 'V', [BUNDLE]), 0x4, code_offs['onCreate']),
        (m(MA, 'onBackPressed', 'V', []), 0x1, code_offs['onBack']),
    ])
    data += uleb(0) + uleb(1) + uleb(len(direct)) + uleb(len(virtual))
    data += uleb(fweb) + uleb(0x2)  # private
    prev = 0
    for idx, acc, co in direct:
        data += uleb(idx - prev) + uleb(acc) + uleb(co); prev = idx
    prev = 0
    for idx, acc, co in virtual:
        data += uleb(idx - prev) + uleb(acc) + uleb(co); prev = idx

    # map list
    align(data, 4)
    map_off = here()
    items = [
        (0x0000, 1, 0),
        (0x0001, n_s, string_ids_off),
        (0x0002, n_t, type_ids_off),
        (0x0003, n_p, proto_ids_off),
        (0x0004, n_f, field_ids_off),
        (0x0005, n_m, method_ids_off),
        (0x0006, 1, class_defs_off),
        (0x2001, n_code, code_offs['init']),
    ]
    if n_tl:
        items.append((0x1001, n_tl, min(tl_offs.values())))
    items += [(0x2002, n_s, sd_start), (0x2000, 1, cd_off)]
    items.append((0x1000, 1, map_off))
    items.sort(key=lambda x: x[2])
    data += struct.pack('<I', len(items))
    for t, sz, o in items:
        data += struct.pack('<HHII', t, 0, sz, o)

    # ---- ids sections ----
    ids = bytearray()
    for o in s_offs:
        ids += struct.pack('<I', o)
    for t in d.t_list:
        ids += struct.pack('<I', d.s_idx[t])
    for sh, ret, params in d.p_list:
        ids += struct.pack('<III', d.s_idx[sh], d.t_idx[ret], tl_offs[params] if params else 0)
    for cls, typ, name in d.f_list:
        ids += struct.pack('<HHI', d.t_idx[cls], d.t_idx[typ], d.s_idx[name])
    for cls, name, (ret, params) in d.m_list:
        ids += struct.pack('<HHI', d.t_idx[cls], d.p_idx[(ret, params)], d.s_idx[name])
    ids += struct.pack('<IIIIIIII', d.t_idx[MA], 0x1, d.t_idx[ACT], 0, NO_INDEX, 0, cd_off, 0)
    assert 0x70 + len(ids) == data_off

    file_size = data_off + len(data)
    header = bytearray(b'dex\n035\x00')
    header += b'\x00' * 4 + b'\x00' * 20  # checksum, signature
    header += struct.pack('<IIIIII', file_size, 0x70, 0x12345678, 0, 0, map_off)
    header += struct.pack('<II', n_s, string_ids_off)
    header += struct.pack('<II', n_t, type_ids_off)
    header += struct.pack('<II', n_p, proto_ids_off)
    header += struct.pack('<II', n_f, field_ids_off)
    header += struct.pack('<II', n_m, method_ids_off)
    header += struct.pack('<II', 1, class_defs_off)
    header += struct.pack('<II', len(data), data_off)
    assert len(header) == 0x70, len(header)
    out = bytearray(header + ids + data)
    out[12:32] = hashlib.sha1(bytes(out[32:])).digest()
    out[8:12] = struct.pack('<I', zlib.adler32(bytes(out[12:])) & 0xFFFFFFFF)
    return bytes(out)


if __name__ == '__main__':
    b = build_dex('com.erayyazgac.bellmethod')
    open('/tmp/classes.dex', 'wb').write(b)
    print(len(b), 'bytes')
