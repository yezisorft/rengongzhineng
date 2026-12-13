"""Compare manually verified fields with OCR prefills. Do not log label contents."""

import argparse
from collections import Counter
import json
import math
from pathlib import Path
import sys
import unicodedata


def normalize(fields):
    if not isinstance(fields, dict):
        raise ValueError("字段应为 JSON 对象")
    result = {}
    for key, value in fields.items():
        if not key.strip() or not isinstance(value, str):
            raise ValueError("字段名不能为空，字段值应为字符串")
        result[key] = "".join(unicodedata.normalize("NFKC", value).split())
    return result


def evaluate(records):
    counts = Counter(samples=0, fields=0, correct=0, missed=0, wrong=0,
                     spurious=0, empty=0, retakes=0)
    totals = {"manualSeconds": 0.0, "assistedSeconds": 0.0}
    seen = set()
    for index, row in enumerate(records, 1):
        if not isinstance(row, dict) or not isinstance(row.get("id"), str):
            raise ValueError(f"第 {index} 条记录缺少样本编号")
        key = row["id"].strip()
        if not key or key in seen:
            raise ValueError(f"第 {index} 条记录的样本编号为空或重复")
        seen.add(key)
        a = normalize(row.get("reviewA"))
        b = normalize(row.get("reviewB"))
        prediction = normalize(row.get("predicted"))
        if not a or a.keys() != b.keys() or not prediction.keys() <= a.keys():
            raise ValueError(f"第 {index} 条记录请对齐字段名")
        if a != b:
            gold = normalize(row.get("adjudicated", {}))
            if gold.keys() != a.keys():
                raise ValueError(f"第 {index} 条双人标注不一致，请交叉复核并提供完整裁定结果")
        else:
            gold = a
        for field, reference in gold.items():
            actual = prediction.get(field, "")
            counts["fields"] += 1
            if not reference:
                counts["spurious" if actual else "empty"] += 1
            elif not actual:
                counts["missed"] += 1
            else:
                counts["correct" if actual == reference else "wrong"] += 1
        if not isinstance(row.get("retake"), bool):
            raise ValueError(f"第 {index} 条记录请填写补拍情况")
        counts["retakes"] += int(row["retake"])
        for name in totals:
            value = row.get(name)
            if type(value) not in (int, float) or not math.isfinite(value) or value <= 0:
                raise ValueError(f"第 {index} 条记录耗时应为正数")
            totals[name] += value
        counts["samples"] += 1
    if not seen:
        raise ValueError("没有可评测的样本")
    return {**counts, "retakeRate": round(counts["retakes"] / len(seen), 4),
            "meanSeconds": {k: round(v / len(seen), 2) for k, v in totals.items()}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("jsonl", type=Path)
    args = parser.parse_args()
    try:
        with args.jsonl.open(encoding="utf-8-sig") as stream:
            report = evaluate(json.loads(line) for line in stream if line.strip())
        print(json.dumps(report, indent=2))
    except (ValueError, OSError) as exc:
        print(exc, file=sys.stderr)
        sys.exit(2)
