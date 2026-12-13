#!/usr/bin/env python3
"""
Dishari (দিশারী) Automated Test Runner
======================================
Usage:
    python run_tests.py
    python run_tests.py -v
    python run_tests.py --strict   # Fails if any live integration tests are skipped/blocked
"""

import os
import sys
import time
import unittest
from pathlib import Path


def main():
    root_dir = Path(__file__).resolve().parent
    tests_dir = root_dir / "tests"
    strict_mode = "--strict" in sys.argv or os.environ.get("CI") == "true"

    print("=" * 70)
    print("🇧🇩  Dishari (দিশারী) — Automated QA & Verification Suite")
    print(f"    Python Environment: Python {sys.version.split()[0]} on {sys.platform}")
    print(f"    Test Root: {tests_dir}")
    print("=" * 70)

    loader = unittest.TestLoader()
    suite = loader.discover(start_dir=str(tests_dir), pattern="test_*.py")

    verbosity = 2 if ("-v" in sys.argv or "--verbose" in sys.argv) else 1
    runner = unittest.TextTestRunner(verbosity=verbosity)

    start_time = time.time()
    result = runner.run(suite)
    elapsed = time.time() - start_time

    failed = len(result.failures) + len(result.errors)
    skipped = len(result.skipped)
    passed = result.testsRun - failed - skipped

    print("\n" + "=" * 70)
    print(
        f"🏁  Summary ({elapsed:.3f}s): total={result.testsRun} | "
        f"passed={passed} | failed={failed} | skipped/blocked={skipped}"
    )

    if failed > 0:
        print(f"❌  FAILURES: {len(result.failures)} | ERRORS: {len(result.errors)}")
        print("=" * 70)
        sys.exit(1)

    if skipped > 0:
        print(f"⚠️   INCOMPLETE / BLOCKED: {skipped} integration test(s) skipped (live backend unavailable)")
        print("=" * 70)
        sys.exit(2 if strict_mode else 0)

    print(f"✅  ALL TESTS PASSED ({passed}/{result.testsRun})")
    print("=" * 70)
    sys.exit(0)


if __name__ == "__main__":
    main()
