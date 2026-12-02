"""Cross-platform local development launcher for CommerceHub services.

Usage:
    python start_dev.py          # Starts Backend_API (:8000) + Frontend_User (:3000)
    python start_dev.py --all    # Also starts Frontend_Admin (:3001) + Frontend_Dashboard_User (:3002)
"""
import argparse
import os
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))


def _backend_python():
    win_py = os.path.join(ROOT, "Backend_API", ".venv", "Scripts", "python.exe")
    unix_py = os.path.join(ROOT, "Backend_API", ".venv", "bin", "python")
    if os.path.exists(win_py):
        return win_py
    if os.path.exists(unix_py):
        return unix_py
    return sys.executable


def _npm_cmd():
    return "npm.cmd" if os.name == "nt" else "npm"


def main():
    parser = argparse.ArgumentParser(description="Start CommerceHub local dev services")
    parser.add_argument("--all", action="store_true", help="Also launch admin and owner dashboards")
    args = parser.parse_args()

    services = [
        ("Backend_API", [_backend_python(), "-m", "uvicorn", "main:app", "--reload", "--port", "8000"], os.path.join(ROOT, "Backend_API"), {}),
        ("Frontend_User", [_npm_cmd(), "start"], os.path.join(ROOT, "Frontend_User"), {"PORT": "3000"}),
    ]
    if args.all:
        services.extend([
            ("Frontend_Admin", [_npm_cmd(), "start"], os.path.join(ROOT, "Frontend_Admin"), {"PORT": "3001"}),
            ("Frontend_Dashboard_User", [_npm_cmd(), "start"], os.path.join(ROOT, "Frontend_Dashboard_User"), {"PORT": "3002"}),
        ])

    procs = []
    try:
        for name, cmd, cwd, extra_env in services:
            env = os.environ.copy()
            env.update(extra_env)
            print(f"[start_dev] Starting {name} in {cwd}...")
            procs.append((name, subprocess.Popen(cmd, cwd=cwd, env=env)))

        print("[start_dev] Services launched. Press Ctrl+C to stop all.")
        while True:
            time.sleep(1)
            for name, proc in procs:
                if proc.poll() is not None:
                    print(f"[start_dev] {name} exited with code {proc.returncode}")
                    return proc.returncode
    except KeyboardInterrupt:
        print("\n[start_dev] Stopping services...")
    finally:
        for _, proc in procs:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
