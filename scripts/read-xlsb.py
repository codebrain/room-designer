"""Read the original XLSB cached equipment data without recalculating the file.

Usage: python scripts/read-xlsb.py INPUT.xlsb OUTPUT.json
Uses only the Python standard library. This is a reader for cached cell values,
not a formula evaluator. The source workbook remains unchanged.
"""
import json
import posixpath
import struct
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree


def records(data):
    pos = 0
    while pos < len(data):
        tag = size = 0
        for i in range(4):
            b = data[pos]; pos += 1
            tag |= b << (8 * i)
            if not b & 128: break
        for i in range(4):
            b = data[pos]; pos += 1
            size |= (b & 127) << (7 * i)
            if not b & 128: break
        yield tag, data[pos:pos + size]
        pos += size


def u32(data, pos=0):
    return struct.unpack_from('<I', data, pos)[0]


def text(data, pos=0):
    length = u32(data, pos)
    return data[pos+4:pos+4+length*2].decode('utf-16le')


def address(col, row):
    label = ''
    while col:
        col, r = divmod(col-1, 26)
        label = chr(65+r) + label
    return f'{label}{row}'


selected = {'HT-Active', 'Surrounds Active', 'HT1-way', 'Surrounds',
            'Screen1-Way', 'HTSubwoofersActive', 'HTSurrSubwoofersActive',
            'Subwoofers', 'SurrSubwoofers', 'Amplifiers', 'Commissioning'}
result = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    strings = [text(data, 1) for tag, data in records(z.read('xl/sharedStrings.bin')) if tag == 0x13]
    relationships = {r.attrib['Id']:r.attrib['Target'] for r in ElementTree.fromstring(z.read('xl/_rels/workbook.bin.rels'))}
    for tag, data in records(z.read('xl/workbook.bin')):
        if tag != 0x19c: continue
        relationship = text(data, 8)
        name = text(data, 12+2*u32(data, 8))
        if name not in selected: continue
        target = relationships[relationship]
        path = target.lstrip('/') if target.startswith('/') else posixpath.normpath('xl/'+target)
        cells = {}; row = 0
        for kind, cell in records(z.read(path)):
            if kind == 0: row = u32(cell)
            if not 2 <= kind <= 11 or len(cell) < 9: continue
            col = u32(cell)
            if kind == 2:
                raw = u32(cell, 8)
                value = struct.unpack('<i', struct.pack('<I', raw))[0] >> 2 if raw & 2 else struct.unpack('<d', struct.pack('<II', 0, raw & 0xFFFFFFFC))[0]
                if raw & 1: value /= 100
            elif kind in (3,11): value = {'error':cell[8]}
            elif kind in (4,10): value = bool(cell[8])
            elif kind in (5,9): value = struct.unpack_from('<d', cell, 8)[0]
            elif kind == 7: value = strings[u32(cell, 8)]
            else: value = text(cell, 8)
            if value is not None and value != '':
                cells[address(col+1, row+1)] = {'v':value, 'calculated':kind>=8}
        result[name] = cells
Path(sys.argv[2]).write_text(json.dumps(result, ensure_ascii=False, separators=(',',':')))
print(f'Read {len(result)} original cached sheets into {sys.argv[2]}')
