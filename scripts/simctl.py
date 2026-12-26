"""Bound simulator calls separately from the GitHub Actions job timeout."""
import os
import signal
import subprocess
import sys

args = sys.argv[1:]
operation = args[0]
limit = {"listapps": 25, "io": 30, "get_app_container": 45, "shutdown": 45,
         "spawn": 180, "install": 180}.get(operation, 100)
print(f"simctl {operation} ({limit}s limit)", file=sys.stderr, flush=True)
process = subprocess.Popen(["xcrun", "simctl", *args], start_new_session=True)
try:
    sys.exit(process.wait(timeout=limit))
except subprocess.TimeoutExpired:
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    print(f"simctl {operation} stalled after {limit}s", file=sys.stderr)
    sys.exit(124)
