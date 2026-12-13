"""Convert a private admin JSONL download into a CSV or Parquet file offline."""
import argparse
import csv
import json
import os
from pathlib import Path

fields = "seq at actor session type object peer x z online nearby variant registered version detail".split()
integers = set("seq at x z online nearby registered".split())


def rows(source):
    for text in source:
        event = json.loads(text)
        yield {k: event[k] for k in fields}


def parquet(source, dest):
    import pyarrow as pa
    import pyarrow.parquet as pq

    schema = pa.schema([(k, pa.int64() if k in integers else pa.string()) for k in fields])
    with pq.ParquetWriter(dest, schema) as writer:
        batch = []
        for row in rows(source):
            batch.append(row)
            if len(batch) == 5000:
                writer.write_table(pa.Table.from_pylist(batch, schema))
                batch.clear()
        if batch:
            writer.write_table(pa.Table.from_pylist(batch, schema))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("download", type=Path)
    parser.add_argument("--parquet", action="store_true", help="requires pyarrow")
    args = parser.parse_args()
    os.umask(0o077)
    output = args.download.with_suffix(".parquet" if args.parquet else ".csv")
    with args.download.open(encoding="utf-8") as source:
        if args.parquet:
            with output.open("xb") as dest:
                parquet(source, dest)
        else:
            with output.open("x", encoding="utf-8", newline="") as dest:
                writer = csv.DictWriter(dest, fieldnames=fields)
                writer.writeheader()
                writer.writerows(rows(source))


if __name__ == "__main__":
    main()
