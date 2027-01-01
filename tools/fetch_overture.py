"""Scarica da Overture Maps (S3 pubblico) i dati di Bologna usati dal simulatore.

    pip install pyarrow shapely numpy
    python3 tools/fetch_overture.py .cache
    python3 tools/build_city.py .cache
"""
import os, sys
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq

RELEASE = 'overturemaps-us-west-2/release/2026-12-16.0/'
W, S, E, N = 11.330, 44.488, 11.366, 44.517
TYPES = ['buildings/type=building', 'transportation/type=segment', 'base/type=land_use',
         'base/type=infrastructure', 'base/type=land', 'places/type=place']

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
opts = {}
if os.environ.get('HTTPS_PROXY'):
    opts['proxy_options'] = os.environ['HTTPS_PROXY']
if os.environ.get('SSL_CERT_FILE'):
    opts['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **opts)
b = lambda k: pc.field('bbox', k)
for t in TYPES:
    table = ds.dataset(RELEASE + 'theme=' + t, filesystem=s3, format='parquet').to_table(
        filter=(b('xmin') < E) & (b('xmax') > W) & (b('ymin') < N) & (b('ymax') > S))
    name = t.split('type=')[1]
    pq.write_table(table, f'{out}/{name}.parquet')
    print(name, table.num_rows)
