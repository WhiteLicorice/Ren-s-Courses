#!/usr/bin/env python3
"""Fail CI builds when PDF generation reports any unavailable document or aborts."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

SUMMARY_RE = re.compile(
    r"PDF gen:\s*(?P<docs>\d+)\s+docs,\s*"
    r"(?P<gen>\d+)\s+gen,\s*"
    r"(?P<cached>\d+)\s+cached,\s*"
    r"(?P<external>\d+)\s+external,\s*"
    r"(?P<fallback>\d+)\s+fallback,\s*"
    r"(?P<unavailable>\d+)\s+unavailable"
)

FATAL_MARKERS = ("PDF generation failed.", "Unexpected PDF generation error")


def check_log_text(log_text: str) -> tuple[bool, str]:
    """Return (ok, message) after inspecting a static site build log."""
    for marker in FATAL_MARKERS:
        if marker in log_text:
            return (
                False,
                f"::error title=PDF generation failed::Build log reported an unhandled PDF generation failure ({marker}).",
            )

    matches = list(SUMMARY_RE.finditer(log_text))
    if not matches:
        return (
            False,
            "::error title=PDF generation summary missing::No 'PDF gen:' summary line found in build output.",
        )

    for match in matches:
        docs = int(match.group("docs"))
        if docs == 0:
            return (
                False,
                "::error title=PDF generation empty::"
                f"0 docs were processed ({match.group(0)}). "
                "Refusing to publish an empty PDF generation run.",
            )
        unavailable = int(match.group("unavailable"))
        if unavailable > 0:
            return (
                False,
                "::error title=PDF generation incomplete::"
                f"{unavailable} PDF(s) were unavailable ({match.group(0)}). "
                "Refusing to publish pages with missing PDF downloads.",
            )

    last = matches[-1]
    return (True, f"PDF generation verified: {last.group(0)}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Verify that a site build produced zero unavailable PDFs."
    )
    parser.add_argument(
        "log_file",
        type=Path,
        help="Path to the captured dotnet run build log.",
    )
    args = parser.parse_args(argv)

    if not args.log_file.is_file():
        print(
            f"::error title=PDF build log missing::Log file not found: {args.log_file}",
            file=sys.stderr,
        )
        return 1

    log_text = args.log_file.read_text(encoding="utf-8", errors="replace")
    ok, message = check_log_text(log_text)
    print(message)
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
