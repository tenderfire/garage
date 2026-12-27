"""Run exact existing pinned fixture recipes, limiting network concurrency and
retrying transient failures. No changes to image selection, encoding or URLs."""
import concurrent.futures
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
