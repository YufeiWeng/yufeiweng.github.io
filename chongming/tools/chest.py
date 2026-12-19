"""Pack only the reviewed 23-plane excerpt, with no headers or file identifiers.

Input is the reviewed 23 x 512 x 512 little-endian int16 block in acquisition
order (LUNA16 MetaImage). No clinical source files belong in the site.
"""
import hashlib
from pathlib import Path
import sys

import numpy as np


def encode(plane):
    # Lossless horizontal differences. The low bit carries the sign.
    x = np.diff(plane.astype(np.int32), axis=1, prepend=0)
    u = (2 * np.abs(x) - (x < 0)).ravel()
    assert u.max() < 16384
    has_high = u >= 128
    pos = np.arange(u.size) + np.cumsum(has_high) - has_high
    out = np.zeros(u.size + has_high.sum(), dtype=np.uint8)
    out[pos] = (u & 127) | (128 * has_high)
    out[pos[has_high] + 1] = u[has_high] >> 7
    return out.tobytes()


def pack(volume):
    field = volume[:, 120:440, 40:440]
    detail = volume[:, 195:291, 136:232]
    return (encode(field[11]) +
            b''.join(encode(a[::2, ::2]) + encode(b) for a, b in zip(field, detail)))


if __name__ == '__main__':
    data = pack(np.fromfile(sys.argv[1], '<i2').reshape(23, 512, 512))
    # Prevent accidental substitution of a different patient or field of view.
    if hashlib.sha256(data).hexdigest() != '11c034afa1032843a40d39d0f74392646c2acef18e13eab869082aada83640cd':
        raise ValueError('Unreviewed sample. Recheck provenance, privacy and spatial alignment.')
    (Path(__file__).resolve().parents[1] / 'media/chest.dat').write_bytes(data)
