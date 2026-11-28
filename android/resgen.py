"""Binary XML (AXML) and resources.arsc writers — just enough for this app."""
import struct

# Android framework attribute IDs (from androguard's copy of AOSP public.xml)
A = {
    'theme': 0x01010000, 'label': 0x01010001, 'icon': 0x01010002, 'name': 0x01010003,
    'exported': 0x01010010, 'screenOrientation': 0x0101001E, 'configChanges': 0x0101001F,
    'minSdkVersion': 0x0101020C, 'versionCode': 0x0101021B, 'versionName': 0x0101021C,
    'windowSoftInputMode': 0x0101022B, 'targetSdkVersion': 0x01010270, 'allowBackup': 0x01010280,
    'hardwareAccelerated': 0x010102D3, 'drawable': 0x01010199, 'roundIcon': 0x0101052C,
}
THEME_MATERIAL_NOACTIONBAR = 0x0103022E
ANDROID_NS = 'http://schemas.android.com/apk/res/android'

T_REF, T_STRING, T_DEC, T_HEX, T_BOOL = 0x01, 0x03, 0x10, 0x11, 0x12


def pad4(b):
    return b + b'\x00' * ((4 - len(b) % 4) % 4)


def string_pool(strings, utf8=False):
    offs, data = [], bytearray()
    for s in strings:
        offs.append(len(data))
        if utf8:
            e = s.encode('utf-8')
            assert len(s) < 128 and len(e) < 128
            data += bytes([len(s), len(e)]) + e + b'\x00'
        else:
            assert len(s) < 0x8000
            data += struct.pack('<H', len(s)) + s.encode('utf-16le') + b'\x00\x00'
    data = pad4(bytes(data))
    hdr = 28
    strings_start = hdr + 4 * len(strings)
    body = b''.join(struct.pack('<I', o) for o in offs) + data
    size = hdr + len(body)
    flags = 0x100 if utf8 else 0
    return struct.pack('<HHIIIIII', 0x0001, hdr, size, len(strings), 0, flags, strings_start, 0) + body


class AXML:
    """Builds a binary XML document from a nested (tag, attrs, children) tree.
    attrs: list of (ns_or_None, name, type, value) where for T_STRING value is a str."""

    def __init__(self, root):
        self.root = root

    def build(self):
        # collect attribute names that have resource ids first (resource map order)
        res_names, other = [], []

        def walk(node):
            tag, attrs, kids = node
            for ns, name, typ, val in attrs:
                if ns and name in A:
                    if name not in res_names:
                        res_names.append(name)
                else:
                    other.append(name)
                if typ == T_STRING:
                    other.append(val)
            other.append(tag)
            for k in kids:
                walk(k)
        walk(self.root)
        strings = list(res_names)
        for s in [ANDROID_NS, 'android'] + other:
            if s not in strings:
                strings.append(s)
        idx = {s: i for i, s in enumerate(strings)}

        out = bytearray()
        out += string_pool(strings)
        rm = b''.join(struct.pack('<I', A[n]) for n in res_names)
        out += struct.pack('<HHI', 0x0180, 8, 8 + len(rm)) + rm
        line = [1]

        def node_hdr(t, size):
            l = line[0]; line[0] += 1
            return struct.pack('<HHIII', t, 16, size, l, 0xFFFFFFFF)

        out += node_hdr(0x0100, 24) + struct.pack('<II', idx['android'], idx[ANDROID_NS])

        def emit(node):
            tag, attrs, kids = node
            # attributes must be sorted by resource id (non-resource attrs first)
            def akey(a):
                ns, name, typ, val = a
                return (1, A[name]) if (ns and name in A) else (0, idx[name])
            attrs = sorted(attrs, key=akey)
            ab = bytearray()
            for ns, name, typ, val in attrs:
                raw = idx[val] if typ == T_STRING else 0xFFFFFFFF
                data = idx[val] if typ == T_STRING else (val & 0xFFFFFFFF)
                ab += struct.pack('<IIIHBBI', idx[ANDROID_NS] if ns else 0xFFFFFFFF, idx[name], raw, 8, 0, typ, data)
            body = struct.pack('<IIHHHHHH', 0xFFFFFFFF, idx[tag], 20, 20, len(attrs), 0, 0, 0) + ab
            emit.out += node_hdr(0x0102, 16 + len(body)) + body
            for k in kids:
                emit(k)
            emit.out += node_hdr(0x0103, 24) + struct.pack('<II', 0xFFFFFFFF, idx[tag])
        emit.out = bytearray()
        emit(self.root)
        out += emit.out
        out += node_hdr(0x0101, 24) + struct.pack('<II', idx['android'], idx[ANDROID_NS])
        return struct.pack('<HHI', 0x0003, 8, 8 + len(out)) + bytes(out)


def manifest(pkg, version_code, version_name, icon_ref, label='Bell Method', min_sdk=24, target_sdk=34):
    N = ANDROID_NS
    # configChanges: keyboard|keyboardHidden|navigation|orientation|screenLayout|uiMode|screenSize|
    # smallestScreenSize|density — fold/unfold and rotation are handled in place, so the WebView
    # (and every timer, input, zoom level and chat in it) is never torn down.
    cfg = 0x0010 | 0x0020 | 0x0040 | 0x0080 | 0x0100 | 0x0200 | 0x0400 | 0x0800 | 0x1000
    root = ('manifest', [
        (N, 'versionCode', T_DEC, version_code),
        (N, 'versionName', T_STRING, version_name),
        (None, 'package', T_STRING, pkg),
    ], [
        ('uses-sdk', [(N, 'minSdkVersion', T_DEC, min_sdk), (N, 'targetSdkVersion', T_DEC, target_sdk)], []),
        ('uses-permission', [(N, 'name', T_STRING, 'android.permission.INTERNET')], []),
        ('uses-permission', [(N, 'name', T_STRING, 'android.permission.VIBRATE')], []),
        ('application', [
            (N, 'label', T_STRING, label),
            (N, 'icon', T_REF, icon_ref),
            (N, 'roundIcon', T_REF, icon_ref),
            (N, 'theme', T_REF, THEME_MATERIAL_NOACTIONBAR),
            (N, 'allowBackup', T_BOOL, 0xFFFFFFFF),
            (N, 'hardwareAccelerated', T_BOOL, 0xFFFFFFFF),
        ], [
            ('activity', [
                (N, 'name', T_STRING, pkg + '.MainActivity'),
                (N, 'exported', T_BOOL, 0xFFFFFFFF),
                (N, 'screenOrientation', T_DEC, 13),  # fullUser: rotate on the unfolded screen, honour the rotation lock
                (N, 'configChanges', T_HEX, cfg),
                (N, 'windowSoftInputMode', T_HEX, 0x10),
            ], [
                ('intent-filter', [], [
                    ('action', [(N, 'name', T_STRING, 'android.intent.action.MAIN')], []),
                    ('category', [(N, 'name', T_STRING, 'android.intent.category.LAUNCHER')], []),
                ]),
            ]),
        ]),
    ])
    return AXML(root).build()


def adaptive_icon(bg_ref, fg_ref, mono_ref=None):
    N = ANDROID_NS
    kids = [
        ('background', [(N, 'drawable', T_REF, bg_ref)], []),
        ('foreground', [(N, 'drawable', T_REF, fg_ref)], []),
    ]
    if mono_ref is not None:  # Android 13+ themed icon
        kids.append(('monochrome', [(N, 'drawable', T_REF, mono_ref)], []))
    root = ('adaptive-icon', [], kids)
    return AXML(root).build()


# ---------------- resources.arsc ----------------
def res_config(density=0, sdk=0):
    # ResTable_config, 52-byte form
    b = struct.pack('<I', 52)
    b += struct.pack('<HH', 0, 0)              # mcc, mnc
    b += b'\x00\x00\x00\x00'                    # language, country
    b += struct.pack('<BBH', 0, 0, density)     # orientation, touchscreen, density
    b += b'\x00\x00\x00\x00'                    # keyboard, navigation, inputFlags, pad
    b += struct.pack('<HH', 0, 0)              # screenWidth, screenHeight
    b += struct.pack('<HH', sdk, 0)            # sdkVersion, minorVersion
    b += struct.pack('<BBH', 0, 0, 0)          # screenLayout, uiMode, smallestScreenWidthDp
    b += struct.pack('<HH', 0, 0)              # screenWidthDp, screenHeightDp
    b += b'\x00' * 4 + b'\x00' * 8             # localeScript, localeVariant
    b += struct.pack('<BBH', 0, 0, 0)          # screenLayout2, colorMode, pad
    assert len(b) == 52
    return b


def arsc(pkg_name, types):
    """types: ordered list of (type_name, [entry_name...], [(config_bytes, {entry_name: file_path})]).
    Returns (bytes, {(type, entry): res_id})."""
    gstrings = []
    for _, _, configs in types:
        for _, files in configs:
            for p in files.values():
                if p not in gstrings:
                    gstrings.append(p)
    gpool = string_pool(gstrings, utf8=True)
    type_names = [t[0] for t in types]
    keys = []
    for _, entries, _ in types:
        for e in entries:
            if e not in keys:
                keys.append(e)
    ids = {}
    chunks = bytearray()
    for ti, (tname, entries, configs) in enumerate(types):
        tid = ti + 1
        for ei, e in enumerate(entries):
            ids[(tname, e)] = 0x7F000000 | (tid << 16) | ei
        # typeSpec
        flags = b''.join(struct.pack('<I', 0x0100 | 0x0400) for _ in entries)
        chunks += struct.pack('<HHIBBHI', 0x0202, 16, 16 + len(flags), tid, 0, 0, len(entries)) + flags
        for cfg, files in configs:
            offsets, edata = [], bytearray()
            for e in entries:
                if e in files:
                    offsets.append(len(edata))
                    edata += struct.pack('<HHI', 8, 0, keys.index(e))
                    edata += struct.pack('<HBBI', 8, 0, 0x03, gstrings.index(files[e]))
                else:
                    offsets.append(0xFFFFFFFF)
            hdr = 20 + len(cfg)
            off_b = b''.join(struct.pack('<I', o) for o in offsets)
            start = hdr + len(off_b)
            chunk = struct.pack('<HHIBBHII', 0x0201, hdr, start + len(edata), tid, 0, 0, len(entries), start) + cfg + off_b + bytes(edata)
            chunks += chunk
    tpool = string_pool(type_names, utf8=False)
    kpool = string_pool(keys, utf8=False)
    name16 = pkg_name.encode('utf-16le')[:254].ljust(256, b'\x00')
    phdr = 288
    psize = phdr + len(tpool) + len(kpool) + len(chunks)
    package = struct.pack('<HHII', 0x0200, phdr, psize, 0x7F) + name16
    package += struct.pack('<IIIII', phdr, len(type_names), phdr + len(tpool), len(keys), 0)
    assert len(package) == phdr
    package += tpool + kpool + bytes(chunks)
    body = gpool + package
    table = struct.pack('<HHII', 0x0002, 12, 12 + len(body), 1) + body
    return table, ids
