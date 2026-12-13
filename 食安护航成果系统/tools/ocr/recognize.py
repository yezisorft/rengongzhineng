"""Single-use, local label OCR. Read untrusted image bytes, never a path or URL."""

import contextlib
import io
import json
import math
import sys

MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 16_000_000
MAX_LINES = 128


class InvalidImage(ValueError):
    pass


def decode(raw):
    if not raw or len(raw) > MAX_BYTES:
        raise InvalidImage

    from PIL import Image, ImageOps

    try:
        with Image.open(io.BytesIO(raw), formats=("JPEG", "PNG")) as image:
            w, h = image.size
            if (min(w, h) < 32 or max(w, h) > 8192 or w * h > MAX_PIXELS
                    or max(w, h) > 32 * min(w, h)
                    or getattr(image, "is_animated", False)):
                raise InvalidImage
            # Coordinates should agree with browsers that apply EXIF orientation.
            image = ImageOps.exif_transpose(image)
            if image.has_transparency_data:
                rgba = image.convert("RGBA")
                background = Image.new("RGB", image.size, "white")
                background.paste(rgba, mask=rgba.getchannel("A"))
                return background
            return image.convert("RGB")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
        raise InvalidImage from exc


def quality_warnings(bgr):
    """Coarse camera hints only. No confidence or regulatory verdicts."""
    import cv2
    import numpy as np

    h, w = bgr.shape[:2]
    scale = min(1.0, 960 / max(h, w))
    if scale < 1.0:
        bgr = cv2.resize(bgr, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    warnings = []
    if cv2.Laplacian(gray, cv2.CV_32F).var() < 45:
        warnings.append("文字边缘较少或可能模糊，请检查焦点和清晰度。")
    # Ignore evenly white paper. Look for a large, saturated patch against a
    # darker background, not isolated highlights or individual white letters.
    white = (bgr.min(axis=2) >= 250).astype(np.uint8)
    if 0.025 <= white.mean() < 0.65 and np.median(gray) < 225:
        _, _, stats, _ = cv2.connectedComponentsWithStats(white)
        if stats[1:, cv2.CC_STAT_AREA].max(initial=0) >= white.size * 0.025:
            warnings.append("局部过亮，可能反光。请检查文字是否被遮挡，必要时换个角度补拍。")
    return warnings


def create_engine():
    import cv2
    from rapidocr_onnxruntime import RapidOCR

    cv2.setNumThreads(2)
    # Cap the long side instead of enlarging an extremely narrow image.
    return RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1,
                    det_limit_type="max", max_side_len=1536,
                    det_max_candidates=256, print_verbose=False)


def recognize(image, engine):
    import cv2
    import numpy as np

    bgr = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2BGR)
    warnings = quality_warnings(bgr)
    detections, _ = engine(bgr)
    lines = []
    for corners, text, score in detections or []:
        text = text.strip()
        if not text or not math.isfinite(score) or not 0 <= score <= 1:
            continue
        if len(lines) >= MAX_LINES or len(text) > 256:
            warnings.append("文字过多，部分内容未返回，请分区拍摄。")
            break
        box = [[max(0, min(image.width - 1, round(x))),
                max(0, min(image.height - 1, round(y)))] for x, y in corners]
        lines.append({"text": text, "score": float(score), "box": box})
    if not lines:
        warnings.append("未识别到可读文字，请补拍或手动录入。")
    return {"lines": lines, "warnings": warnings}


def main():
    try:
        # Keep the stdout protocol clean even if dependencies print diagnostics.
        with contextlib.redirect_stdout(sys.stderr):
            image = decode(sys.stdin.buffer.read(MAX_BYTES + 1))
            output = recognize(image, create_engine())
        sys.stdout.buffer.write(json.dumps(output, ensure_ascii=False, allow_nan=False).encode("utf-8"))
        return 0
    except InvalidImage:
        print("Invalid or unsupported image.", file=sys.stderr)
        return 2
    except ImportError:
        print("OCR dependencies unavailable.", file=sys.stderr)
        return 3
    except Exception:
        print("Local OCR failed.", file=sys.stderr)
        return 4


if __name__ == "__main__":
    sys.exit(main())
