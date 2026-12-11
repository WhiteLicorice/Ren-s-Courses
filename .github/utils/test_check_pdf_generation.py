"""Unit tests for .github/utils/check_pdf_generation.py."""

import tempfile
import unittest
from pathlib import Path

from check_pdf_generation import check_log_text, main


class CheckPdfGenerationTests(unittest.TestCase):
    def test_zero_unavailable_passes(self) -> None:
        log = (
            "info: PdfGeneratorService[0]\n"
            "      PDF gen: 62 docs, 0 gen, 61 cached, 1 external, 0 fallback, 0 unavailable [00:00:01.20]\n"
        )
        ok, msg = check_log_text(log)
        self.assertTrue(ok, msg)
        self.assertIn("0 unavailable", msg)

    def test_single_unavailable_fails(self) -> None:
        log = (
            "warn: PdfGeneratorService[0]\n"
            "      Tectonic exit 1: unexpected HTTP response code 429 Too Many Requests\n"
            "info: PdfGeneratorService[0]\n"
            "      PDF gen: 2 docs, 0 gen, 0 cached, 1 external, 0 fallback, 1 unavailable [00:00:03.40]\n"
        )
        ok, msg = check_log_text(log)
        self.assertFalse(ok)
        self.assertIn("1 PDF(s) were unavailable", msg)

    def test_mass_429_unavailable_fails(self) -> None:
        log = "PDF gen: 62 docs, 0 gen, 3 cached, 1 external, 0 fallback, 58 unavailable [00:01:12.00]\n"
        ok, msg = check_log_text(log)
        self.assertFalse(ok)
        self.assertIn("58 PDF(s) were unavailable", msg)

    def test_missing_summary_line_fails(self) -> None:
        ok, msg = check_log_text("Now listening on: http://127.0.0.1:5000\nApplication started.\n")
        self.assertFalse(ok)
        self.assertIn("summary missing", msg)

    def test_fatal_pdf_generation_exception_fails(self) -> None:
        log = (
            "warn: Program[0]\n"
            "      PDF generation failed. Materials without a downloadLink lose their Download action.\n"
        )
        ok, msg = check_log_text(log)
        self.assertFalse(ok)
        self.assertIn("PDF generation failed", msg)

    def test_unexpected_pdf_generation_error_fails(self) -> None:
        log = (
            "warn: PdfGeneratorService[0]\n"
            "      Unexpected PDF generation error while processing material.\n"
            "PDF gen: 10 docs, 10 gen, 0 cached, 0 external, 0 fallback, 0 unavailable [00:00:02.00]\n"
        )
        ok, msg = check_log_text(log)
        self.assertFalse(ok)
        self.assertIn("Unexpected PDF generation error", msg)

    def test_zero_docs_processed_fails(self) -> None:
        log = "PDF gen: 0 docs, 0 gen, 0 cached, 0 external, 0 fallback, 0 unavailable [00:00:00.01]\n"
        ok, msg = check_log_text(log)
        self.assertFalse(ok)
        self.assertIn("0 docs were processed", msg)

    def test_cli_reads_log_file_and_sets_exit_code(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            good_log = Path(tmp) / "good.log"
            good_log.write_text(
                "PDF gen: 10 docs, 2 gen, 8 cached, 0 external, 0 fallback, 0 unavailable [00:00:02.00]\n",
                encoding="utf-8",
            )
            bad_log = Path(tmp) / "bad.log"
            bad_log.write_text(
                "PDF gen: 10 docs, 0 gen, 8 cached, 0 external, 0 fallback, 2 unavailable [00:00:02.00]\n",
                encoding="utf-8",
            )

            self.assertEqual(main([str(good_log)]), 0)
            self.assertEqual(main([str(bad_log)]), 1)
            self.assertEqual(main([str(Path(tmp) / "missing.log")]), 1)


if __name__ == "__main__":
    unittest.main()
