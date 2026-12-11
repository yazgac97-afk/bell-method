"""Build + sign the Bell Method APK with no Android SDK.

    python3 build_apk.py            -> dist/BellMethod-<version>.apk

Weekly update: bump VERSION_CODE / VERSION_NAME in version.json, rebuild the web app
(npm run build:www), then run this again. The signing key is derived from signing_seed.txt,
so every build has the same certificate and installs over the previous version (data kept).
"""
import hashlib
import io
import json
import os
import random
import struct
import sys
import zipfile
from datetime import datetime, timezone

from PIL import ImageFont
from PIL import Image, ImageDraw, ImageFilter
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.x509.oid import NameOID

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from dexgen import build_dex  # noqa: E402
from resgen import adaptive_icon, arsc, manifest, res_config  # noqa: E402

# 11.3: new package id — the 11.2 signing seed was lost with the old build machine, so the
# app installs next to the old one instead of failing as an update; data moves via backup copy/paste.
PKG = 'com.erayyazgac.sherlockgym'
ROOT = os.path.dirname(HERE)


# ---------------------------------------------------------------- icon art
def draw_psi_eye(size, scale=1.0, bg=True, round_rect=True, eye=True):
    """App icon (10.0): an almond eye whose blue iris carries a capital Psi."""
    S = size * 4  # supersample
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if bg:
        mask = Image.new('L', (S, S), 0)
        if round_rect:
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.225), fill=255)
        else:
            mask.paste(255, [0, 0, S, S])
        im.paste(Image.new('RGBA', (S, S), (14, 14, 20, 255)), (0, 0), mask)
    if not eye:
        return im.resize((size, size), Image.LANCZOS)
    u = S / 120 * scale
    ox = oy = S / 2 - 60 * u

    def P(x, y):
        return (ox + x * u, oy + y * u)

    def quad(p0, p1, p2, n=60):
        return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
                 (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in [i / n for i in range(n + 1)]]
    almond = quad(P(12, 60), P(60, 18), P(108, 60)) + quad(P(108, 60), P(60, 102), P(12, 60))[1:]
    d.polygon(almond, fill=(244, 241, 234, 255))
    cx, cy = P(60, 60)
    r = 25 * u
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(74, 158, 255, 255))
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', int(34 * u))
    d.text((cx, cy + 1 * u), '\u03a8', font=font, fill=(14, 14, 20, 255), anchor='mm')
    return im.resize((size, size), Image.LANCZOS)


def draw_lens(size, scale=1.0, bg=True, round_rect=True, lens=True):
    S = size * 4  # supersample
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if bg:
        top, bot = (27, 31, 41), (10, 11, 14)
        grad = Image.new('RGBA', (S, S))
        gd = ImageDraw.Draw(grad)
        for y in range(S):
            t = y / S
            gd.line([(0, y), (S, y)], fill=tuple(int(top[i] * (1 - t) + bot[i] * t) for i in range(3)) + (255,))
        # warm glow upper-right
        glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse([S * 0.45, -S * 0.35, S * 1.35, S * 0.55], fill=(209, 168, 94, 70))
        glow = glow.filter(ImageFilter.GaussianBlur(S * 0.12))
        grad = Image.alpha_composite(grad, glow)
        mask = Image.new('L', (S, S), 0)
        if round_rect:
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
        else:
            mask.paste(255, [0, 0, S, S])
        im.paste(grad, (0, 0), mask)
    if not lens:
        return im.resize((size, size), Image.LANCZOS)
    # magnifier (brass)
    c = S / 2
    r = S * 0.2 * scale
    w = S * 0.055 * scale
    cx, cy = c - S * 0.05 * scale, c - S * 0.05 * scale
    brass = (225, 184, 108, 255)
    brass_dark = (156, 118, 51, 255)
    # handle
    hx0, hy0 = cx + r * 0.72, cy + r * 0.72
    hx1, hy1 = cx + r * 1.75, cy + r * 1.75
    d.line([(hx0, hy0), (hx1, hy1)], fill=brass_dark, width=int(w * 2.1))
    d.ellipse([hx1 - w * 1.05, hy1 - w * 1.05, hx1 + w * 1.05, hy1 + w * 1.05], fill=brass_dark)
    # lens glass
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(209, 168, 94, 38))
    # ring
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=brass, width=int(w))
    # glint
    d.arc([cx - r * 0.62, cy - r * 0.62, cx + r * 0.62, cy + r * 0.62], 200, 250, fill=(255, 236, 196, 220), width=int(w * 0.45))
    return im.resize((size, size), Image.LANCZOS)


def png_bytes(im):
    b = io.BytesIO()
    im.save(b, 'PNG', optimize=True)
    return b.getvalue()


# ---------------------------------------------------------------- signing key
def _is_probable_prime(n, rng):
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for _ in range(40):
        a = rng.randrange(2, n - 2)
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def deterministic_key(seed):
    rng = random.Random(hashlib.sha256(seed.encode()).digest())
    e = 65537

    def prime(bits):
        while True:
            c = rng.getrandbits(bits) | (1 << (bits - 1)) | (1 << (bits - 2)) | 1
            if _is_probable_prime(c, rng) and (c - 1) % e != 0:
                return c
    p = prime(1024)
    q = prime(1024)
    while q == p:
        q = prime(1024)
    n = p * q
    phi = (p - 1) * (q - 1)
    d = pow(e, -1, phi)
    pub = rsa.RSAPublicNumbers(e, n)
    priv = rsa.RSAPrivateNumbers(p, q, d, rsa.rsa_crt_dmp1(d, p), rsa.rsa_crt_dmq1(d, q), rsa.rsa_crt_iqmp(p, q), pub)
    key = priv.private_key()
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Bell Method'), x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'Eray Yazgac')])
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(0x1B3E11)
        .not_valid_before(datetime(2026, 1, 1, tzinfo=timezone.utc))
        .not_valid_after(datetime(2076, 1, 1, tzinfo=timezone.utc))
        .sign(key, hashes.SHA256())
    )
    return key, cert


# ---------------------------------------------------------------- zip with alignment
FIXED_DT = (2026, 1, 1, 0, 0, 0)


def build_zip(entries):
    """entries: list of (name, bytes, stored: bool). Stored entries 4-byte aligned (PNG/arsc)."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        for name, data, stored in entries:
            zi = zipfile.ZipInfo(name, date_time=FIXED_DT)
            zi.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
            zi.create_system = 0
            zi.external_attr = 0
            if stored:
                off = buf.tell()
                base = off + 30 + len(name.encode())
                # Android alignment extra field 0xD935: id, size, u16 alignment, zero padding
                need = (4 - (base + 6) % 4) % 4
                zi.extra = struct.pack('<HHH', 0xD935, 2 + need, 4) + b'\x00' * need
            z.writestr(zi, data)
    return buf.getvalue()


# ---------------------------------------------------------------- APK Signature Scheme v2
SIG_RSA_PKCS1_SHA256 = 0x0103
V2_ID = 0x7109871A
MAGIC = b'APK Sig Block 42'


def lp(b):
    return struct.pack('<I', len(b)) + b


def find_eocd(apk):
    i = apk.rfind(b'PK\x05\x06')
    assert i >= 0 and len(apk) - i == 22, 'unexpected EOCD/comment'
    cd_size, cd_off = struct.unpack('<II', apk[i + 12:i + 20])
    return i, cd_off, cd_size


def chunked_digest(sections):
    chunks = []
    for s in sections:
        for k in range(0, len(s), 1 << 20):
            c = s[k:k + (1 << 20)]
            chunks.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest())
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunks)) + b''.join(chunks)).digest()


def sign_v2(unsigned, key, cert):
    eocd_i, cd_off, cd_size = find_eocd(unsigned)
    assert cd_off + cd_size == eocd_i
    contents, cd, eocd = unsigned[:cd_off], unsigned[cd_off:eocd_i], unsigned[eocd_i:]
    digest = chunked_digest([contents, cd, eocd])  # EOCD's cd offset == future block offset
    cert_der = cert.public_bytes(serialization.Encoding.DER)
    signed_data = (
        lp(lp(struct.pack('<I', SIG_RSA_PKCS1_SHA256) + lp(digest)))
        + lp(lp(cert_der))
        + lp(b'')
    )
    sig = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = lp(signed_data) + lp(lp(struct.pack('<I', SIG_RSA_PKCS1_SHA256) + lp(sig))) + lp(pub)
    value = lp(lp(signer))
    pair = struct.pack('<Q', 4 + len(value)) + struct.pack('<I', V2_ID) + value
    size = len(pair) + 8 + 16
    block = struct.pack('<Q', size) + pair + struct.pack('<Q', size) + MAGIC
    new_eocd = eocd[:16] + struct.pack('<I', cd_off + len(block)) + eocd[20:]
    return contents + block + cd + new_eocd


def verify_v2(apk):
    """Independent check: parse the block, recompute the digest, verify signature + cert."""
    eocd_i, cd_off, cd_size = find_eocd(apk)
    assert apk[cd_off - 16:cd_off] == MAGIC, 'no signing block'
    size2 = struct.unpack('<Q', apk[cd_off - 24:cd_off - 16])[0]
    block_start = cd_off - size2 - 8
    size1 = struct.unpack('<Q', apk[block_start:block_start + 8])[0]
    assert size1 == size2
    pairs = apk[block_start + 8:cd_off - 24]
    p, v2 = 0, None
    while p < len(pairs):
        ln = struct.unpack('<Q', pairs[p:p + 8])[0]
        pid = struct.unpack('<I', pairs[p + 8:p + 12])[0]
        if pid == V2_ID:
            v2 = pairs[p + 12:p + 8 + ln]
        p += 8 + ln
    assert v2 is not None

    def rd(b, o):
        n = struct.unpack('<I', b[o:o + 4])[0]
        return b[o + 4:o + 4 + n], o + 4 + n
    signers, _ = rd(v2, 0)
    signer, _ = rd(signers, 0)
    sd, o = rd(signer, 0)
    sigs, o = rd(signer, o)
    pubder, o = rd(signer, o)
    sig_item, _ = rd(sigs, 0)
    algo = struct.unpack('<I', sig_item[:4])[0]
    sig, _ = rd(sig_item, 4)
    assert algo == SIG_RSA_PKCS1_SHA256
    pub = serialization.load_der_public_key(pubder)
    pub.verify(sig, sd, padding.PKCS1v15(), hashes.SHA256())
    digests, o2 = rd(sd, 0)
    certs, o2 = rd(sd, o2)
    d_item, _ = rd(digests, 0)
    d_algo = struct.unpack('<I', d_item[:4])[0]
    d_val, _ = rd(d_item, 4)
    cert_der, _ = rd(certs, 0)
    cert = x509.load_der_x509_certificate(cert_der)
    assert cert.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo) == pubder
    # recompute digest over the APK with the block removed and EOCD's cd offset pointing at the block
    contents = apk[:block_start]
    cd = apk[cd_off:eocd_i]
    eocd = apk[eocd_i:]
    eocd = eocd[:16] + struct.pack('<I', block_start) + eocd[20:]
    assert d_algo == algo and chunked_digest([contents, cd, eocd]) == d_val, 'digest mismatch'
    return hashlib.sha256(cert_der).hexdigest()


# ---------------------------------------------------------------- main
def main():
    ver = json.load(open(os.path.join(HERE, 'version.json')))
    seed = open(os.path.join(HERE, 'signing_seed.txt')).read().strip()
    www = open(os.path.join(ROOT, 'www', 'index.html'), 'rb').read()

    types = [
        ('mipmap', ['ic_launcher'], [
            (res_config(density=640, sdk=4), {'ic_launcher': 'res/mipmap-xxxhdpi-v4/ic_launcher.png'}),
            (res_config(density=0xFFFE, sdk=26), {'ic_launcher': 'res/mipmap-anydpi-v26/ic_launcher.xml'}),
        ]),
        ('drawable', ['ic_bg', 'ic_fg', 'ic_mono'], [
            (res_config(density=640, sdk=4), {
                'ic_bg': 'res/drawable-xxxhdpi-v4/ic_bg.png',
                'ic_fg': 'res/drawable-xxxhdpi-v4/ic_fg.png',
                'ic_mono': 'res/drawable-xxxhdpi-v4/ic_mono.png',
            }),
        ]),
    ]
    table, ids = arsc(PKG, types)
    icon_ref = ids[('mipmap', 'ic_launcher')]

    # 11.0: the Sherlock Gym mark (brand/png, rendered from brand/*.svg by brand/raster.py);
    # the drawn 10.0 eye stays as a fallback when the brand files are missing.
    bp = os.path.join(ROOT, 'brand', 'png')
    def brand(name, size):
        f = os.path.join(bp, name)
        return Image.open(f).convert('RGBA').resize((size, size), Image.LANCZOS) if os.path.exists(f) else None
    legacy = brand('icon-192.png', 192) or draw_psi_eye(192)
    bg_plain = brand('android-bg-432.png', 432) or draw_psi_eye(432, bg=True, round_rect=False, eye=False)
    fg = brand('android-fg-432.png', 432) or draw_psi_eye(432, scale=0.8, bg=False)
    mono = brand('android-mono-432.png', 432) or fg

    entries = [
        ('AndroidManifest.xml', manifest(PKG, ver['code'], ver['name'], icon_ref, label='Sherlock Gym'), False),
        ('classes.dex', build_dex(PKG), False),
        ('resources.arsc', table, True),
        ('res/mipmap-xxxhdpi-v4/ic_launcher.png', png_bytes(legacy), True),
        ('res/mipmap-anydpi-v26/ic_launcher.xml', adaptive_icon(ids[('drawable', 'ic_bg')], ids[('drawable', 'ic_fg')], ids[('drawable', 'ic_mono')]), False),
        ('res/drawable-xxxhdpi-v4/ic_bg.png', png_bytes(bg_plain), True),
        ('res/drawable-xxxhdpi-v4/ic_fg.png', png_bytes(fg), True),
        ('res/drawable-xxxhdpi-v4/ic_mono.png', png_bytes(mono), True),
        ('assets/www/index.html', www, False),
    ]
    unsigned = build_zip(entries)
    key, cert = deterministic_key(seed)
    apk = sign_v2(unsigned, key, cert)
    fp = verify_v2(apk)
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    out = os.path.join(ROOT, 'dist', f"BellMethod-{ver['name']}.apk")
    open(out, 'wb').write(apk)
    legacy.save(os.path.join(ROOT, 'dist', 'icon-preview.png'))
    print(out, len(apk), 'bytes; cert sha256', fp)


if __name__ == '__main__':
    main()
