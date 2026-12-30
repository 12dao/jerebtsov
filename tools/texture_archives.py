"""Build one downloadable ZIP of the original WebP files per texture gallery."""
import argparse
import re
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile, ZipInfo

from gen import ITEMS, REMOTE


def original(src, source_dir):
    if src.startswith(REMOTE + '/upload/'):
        if source_dir:
            data = (source_dir / Path(src).name).read_bytes()
        else:
            with urlopen(src, timeout=30) as response:
                data = response.read()
    else:
        data = Path(src).read_bytes()
    if (data[:4] != b'RIFF' or data[8:12] != b'WEBP'
            or int.from_bytes(data[4:8], 'little') + 8 != len(data)):
        raise ValueError(f'Invalid or incomplete WebP: {src}')
    return data


def build(source_dir):
    out = Path('assets/textures')
    out.mkdir(parents=True, exist_ok=True)
    for item in ITEMS:
        if not item.get('tex'):
            continue
        buf = BytesIO()
        with ZipFile(buf, 'w') as archive:
            for number, (src, label) in enumerate(item['tex'], 1):
                name = re.sub(r'[^\w-]+', ' ', label).strip()
                # Stable metadata keeps rebuilds identical. Numbers disambiguate repeated labels.
                info = ZipInfo(f'{number:02} - {name}.webp')
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                archive.writestr(info, original(src, source_dir))
        target = out / (item['slug'] + '.zip')
        target.write_bytes(buf.getvalue())
        print(target, len(item['tex']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, help='Use local WebP originals by filename')
    build(parser.parse_args().source_dir)
