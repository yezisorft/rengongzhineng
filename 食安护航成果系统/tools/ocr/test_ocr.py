"""Run with python -B -m unittest discover -s tools/ocr from the app directory."""

from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
import unittest

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from evaluate import evaluate
from recognize import InvalidImage, MAX_BYTES, MAX_LINES, decode, quality_warnings, recognize


def image_bytes(image, fmt="PNG", **kwargs):
    with BytesIO() as buf:
        image.save(buf, fmt, **kwargs)
        return buf.getvalue()


def run_ocr(raw):
    script = Path(__file__).with_name("recognize.py")
    return subprocess.run([sys.executable, "-I", "-B", str(script)],
                          input=raw, capture_output=True, timeout=30)


class OCRTests(unittest.TestCase):
    def test_image_constraints(self):
        for raw in (b"", b"https://example.org/unused", b"x" * (MAX_BYTES + 1),
                    image_bytes(Image.new("1", (64, 64)), "GIF"),
                    image_bytes(Image.new("1", (4001, 4000))),
                    image_bytes(Image.new("1", (40, 2000))),
                    image_bytes(Image.new("1", (31, 60)))):
            with self.assertRaises(InvalidImage):
                decode(raw)

    def test_failure_does_not_output_image_or_text(self):
        result = run_ocr(b"abc-private")
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, b"")
        self.assertNotIn(b"abc-private", result.stderr)

    def test_exif_and_transparency(self):
        exif = Image.Exif()
        exif[274] = 6
        data = image_bytes(Image.new("RGB", (80, 60)), "JPEG", exif=exif)
        self.assertEqual(decode(data).size, (60, 80))
        rgba = image_bytes(Image.new("RGBA", (60, 60), (0, 0, 0, 0)))
        self.assertEqual(decode(rgba).getpixel((5, 5)), (255, 255, 255))

    def test_quality_hints(self):
        white = np.full((160, 160, 3), 255, dtype=np.uint8)
        self.assertTrue(any("模糊" in s for s in quality_warnings(white)))
        self.assertFalse(any("反光" in s for s in quality_warnings(white)))
        white[40:, :, :] = 135
        self.assertTrue(any("反光" in s for s in quality_warnings(white)))

    def test_blank_and_bounded_results(self):
        img = Image.new("RGB", (100, 100), "white")
        result = recognize(img, lambda _: (None, None))
        self.assertEqual(result["lines"], [])
        self.assertTrue(any("未识别" in s for s in result["warnings"]))
        entry = ([[-1, 0], [100, 0], [100, 10], [0, 10]], "示例", 0.85)
        result = recognize(img, lambda _: ([entry] * (MAX_LINES + 1), None))
        self.assertEqual(len(result["lines"]), MAX_LINES)
        self.assertEqual(result["lines"][0]["box"][:2], [[0, 0], [99, 0]])
        self.assertTrue(any("过多" in s for s in result["warnings"]))

    def test_real_model_protocol(self):
        page = Image.new("RGB", (600, 170), "white")
        ImageDraw.Draw(page).text((35, 54), "Energy 1380 kJ", fill="black",
                                  font=ImageFont.load_default(size=53))
        result = run_ocr(image_bytes(page))
        self.assertEqual(result.returncode, 0, result.stderr)
        output = json.loads(result.stdout.decode("utf-8"))
        self.assertEqual(set(output), {"lines", "warnings"})
        self.assertIn("1380", "".join(line["text"] for line in output["lines"]))
        for line in output["lines"]:
            self.assertTrue(0 <= line["score"] <= 1)
            self.assertEqual(len(line["box"]), 4)
            self.assertTrue(all(0 <= x < 600 and 0 <= y < 170 for x, y in line["box"]))


class EvaluationTests(unittest.TestCase):
    def setUp(self):
        gold = {"a": "1380 kJ", "b": "3.6g", "c": "钠", "d": "", "e": ""}
        self.row = {"id": "demo", "reviewA": gold, "reviewB": gold,
                    "predicted": {"a": "１３８０kJ", "b": "36g", "d": "100g"},
                    "retake": True, "manualSeconds": 90, "assistedSeconds": 50}

    def test_field_counts(self):
        report = evaluate([self.row])
        for k in ("correct", "missed", "spurious", "wrong", "empty"):
            self.assertEqual(report[k], 1)
        self.assertEqual(report["retakeRate"], 1.0)
        self.assertEqual(report["meanSeconds"]["assistedSeconds"], 50)

    def test_requires_agreement_and_unique_ids(self):
        with self.assertRaises(ValueError):
            evaluate([self.row, self.row])
        self.row["reviewB"] = dict(self.row["reviewA"], b="36g")
        with self.assertRaises(ValueError):
            evaluate([self.row])
        self.row["adjudicated"] = self.row["reviewB"]
        self.assertEqual(evaluate([self.row])["correct"], 2)


if __name__ == "__main__":
    unittest.main()
