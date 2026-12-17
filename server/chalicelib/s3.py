from functools import cache
import boto3
import botocore
import zlib

BUCKET = "mbtashutdowns.info"


@cache
def _client():
    # Created on first use, not at import: the travel-time routes never touch S3, so local dev
    # works even when AWS credentials can't be loaded (e.g. `aws login` without botocore[crt]).
    return boto3.client("s3", config=botocore.client.Config(max_pool_connections=15))


# General downloading/uploading
def download(key, encoding="utf8", compressed=True):
    obj = _client().get_object(Bucket=BUCKET, Key=key)
    s3_data = obj["Body"].read()
    if not compressed:
        return s3_data.decode(encoding)
    # 32 should detect zlib vs gzip
    decompressed = zlib.decompress(s3_data, zlib.MAX_WBITS | 32).decode(encoding)
    return decompressed
