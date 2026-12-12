"""Smart Email Triage — single-link launcher.

Builds the React frontend (if needed) and starts ONE server that serves
both the UI and the API:

    py app.py            ->  http://127.0.0.1:8000

Options:
    --port 8000          Port to listen on (default 8000, or $PORT)
    --host 127.0.0.1     Bind address (default 127.0.0.1; use 0.0.0.0 to expose)
    --rebuild            Force a frontend rebuild even if dist/ exists
    --no-build           Skip the build step (fail if dist/ is missing)
    --skip-install       Skip pip/npm dependency installation
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(ROOT, "frontend")
FRONTEND_DIST = os.path.join(FRONTEND_DIR, "dist")
REQUIREMENTS = os.path.join(ROOT, "backend", "requirements.txt")


def run(command: list[str], cwd: str | None = None) -> None:
    print(f"\n> {' '.join(command)}", flush=True)
    completed = subprocess.run(command, cwd=cwd or ROOT)
    if completed.returncode != 0:
        raise SystemExit(completed.returncode)


def ensure_python_deps(skip_install: bool) -> None:
    try:
        import fastapi  # noqa: F401
        import sqlalchemy  # noqa: F401
        import uvicorn  # noqa: F401

        return
    except ImportError:
        if skip_install:
            raise SystemExit(
                "Backend dependencies are missing. Run: "
                "py -m pip install -r backend/requirements.txt"
            )
    run([sys.executable, "-m", "pip", "install", "-r", REQUIREMENTS])


def ensure_frontend(rebuild: bool, no_build: bool, skip_install: bool) -> None:
    index_html = os.path.join(FRONTEND_DIST, "index.html")
    if os.path.isfile(index_html) and not rebuild:
        print("Frontend build found — skipping build (use --rebuild to force).")
        return
    if no_build:
        raise SystemExit(
            f"Frontend build not found at {FRONTEND_DIST}. "
            "Run `npm run build` or drop --no-build."
        )

    npm = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm:
        raise SystemExit(
            "npm not found on PATH. Install Node.js 20+, or build the "
            "frontend elsewhere and copy the output to frontend/dist."
        )
    if not skip_install and not os.path.isdir(
        os.path.join(FRONTEND_DIR, "node_modules")
    ):
        run([npm, "install"], cwd=FRONTEND_DIR)
    run([npm, "run", "build"], cwd=FRONTEND_DIR)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=None, help="Port (default: $PORT or 8000)")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default 127.0.0.1)")
    parser.add_argument("--rebuild", action="store_true", help="Force frontend rebuild")
    parser.add_argument("--no-build", action="store_true", help="Skip frontend build step")
    parser.add_argument("--skip-install", action="store_true", help="Skip dependency installation")
    args = parser.parse_args()

    port = args.port or int(os.getenv("PORT", "8000"))

    ensure_python_deps(args.skip_install)
    ensure_frontend(args.rebuild, args.no_build, args.skip_install)

    os.environ.setdefault("FRONTEND_DIST", FRONTEND_DIST)

    import uvicorn

    url_host = "localhost" if args.host in {"0.0.0.0", "::"} else args.host
    print(f"\nSmart Email Triage is running at http://{url_host}:{port}")
    print("Press Ctrl+C to stop.\n")

    uvicorn.run("backend.main:app", host=args.host, port=port, reload=False)


if __name__ == "__main__":
    main()
