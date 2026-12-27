"""Run exact existing pinned fixture recipes, limiting network concurrency and
retrying transient failures. No changes to image selection, encoding or URLs."""
import concurrent.futures
import io
import json
import os
import subprocess
from pathlib import Path
import runpy
import sys
import time
import urllib.error
import urllib.request

_original_pool = concurrent.futures.ThreadPoolExecutor
_original_open = urllib.request.urlopen

class LimitedPool(_original_pool):
    def __init__(self, max_workers=None, *args, **kwargs):
        super().__init__(min(max_workers or 2, 2), *args, **kwargs)

def retry_open(*args, **kwargs):
    # The original recipe still chooses the exact same path/order and converts
    # bytes with Pillow. Only transport differs, via verified pinned Git tree.
    url = args[0] if args else kwargs.get("url")
    checkout = os.environ.get("NATOWI_FIXTURE_CHECKOUT")
    prefix = "https://raw.githubusercontent.com/natowi/dataset_flowerpot/bfef9dc6642da5f5b3cc0fdae5816d4bfd5d59b5/"
    tree_url = "https://api.github.com/repos/natowi/dataset_flowerpot/git/trees/bfef9dc6642da5f5b3cc0fdae5816d4bfd5d59b5?recursive=1"
    if checkout and url == tree_url:
        # The checked-out verified Git tree is the same tree. Avoid a redundant
        # GitHub API enumeration (whose anonymous rate limit can be exhausted).
        paths = subprocess.check_output(["git", "-C", checkout, "ls-tree", "-r", "--name-only", "-z", "HEAD"]).decode("utf-8").split("\0")
        return io.BytesIO(json.dumps({"tree": [{"path": p} for p in paths if p]}).encode())
    if checkout and isinstance(url, str) and url.startswith(prefix):
        root = Path(checkout).resolve()
        source = (root / url[len(prefix):]).resolve()
        if not source.is_relative_to(root / "full_dataset"):
            raise ValueError("fixture path must be in full_dataset")
        return source.open("rb")
    for attempt in range(5):
        try:
            return _original_open(*args, **kwargs)
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 4:
                raise
            delay = 2 ** (attempt + 1)
            retry_after = error.headers.get("Retry-After")
            if retry_after and retry_after.isdigit():
                delay = min(60, max(delay, int(retry_after)))
            print(f"Transient fixture HTTP {error.code}, retry in {delay}s", flush=True)
            error.close()
            time.sleep(delay)
        except (urllib.error.URLError, TimeoutError) as error:
            if attempt == 4:
                raise
            delay = 2 ** (attempt + 1)
            print(f"Transient fixture network issue, retry in {delay}s", flush=True)
            time.sleep(delay)
    raise RuntimeError("unreachable")

concurrent.futures.ThreadPoolExecutor = LimitedPool
urllib.request.urlopen = retry_open
for script in sys.argv[1:]:
    runpy.run_path(script, run_name="__main__")
