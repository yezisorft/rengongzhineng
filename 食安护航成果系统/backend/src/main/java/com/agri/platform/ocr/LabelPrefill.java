package com.agri.platform.ocr;

import org.springframework.stereotype.Component;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

/** Conservative transcription. A suggestion always refers to a visible source row. */
@Component
public class LabelPrefill {
    public record SourceRow(String text, int left, int top, int right, int bottom, boolean uncertain) {}
    public record Suggestion(String key, String value, int row, boolean uncertain) {}
    public record Draft(List<SourceRow> rows, List<Suggestion> suggestions, List<String> warnings) {}

    private record Nutrient(String label, String key, Pattern pattern) {
        String percentKey() {
            return key.replaceFirst("(?:Kj|Mg|G)$", "Nrv");
        }

        Nutrient(String label, String key, String unit) {
            this(label, key, Pattern.compile("^" + label + "[:：]?([0-9]{1,6}(?:\\.[0-9]{1,5})?)(?:" +
                    unit + ")(?:([0-9]{1,4})%)?$", Pattern.CASE_INSENSITIVE));
        }
    }
    private static final List<Nutrient> NUTRIENTS = List.of(
            new Nutrient("能量", "energyKj", "kJ|千焦"), new Nutrient("蛋白质", "proteinG", "g|克"),
            new Nutrient("脂肪", "fatG", "g|克"), new Nutrient("饱和脂肪", "saturatedFatG", "g|克"),
            new Nutrient("碳水化合物", "carbG", "g|克"), new Nutrient("糖", "sugarG", "g|克"),
            new Nutrient("钠", "sodiumMg", "mg|毫克"));
    private static final Map<String,Pattern> FIELDS = Map.of(
            "foodName", Pattern.compile("^(?:食品名称|产品名称|品名):(.{1,80})$"),
            "netWeight", Pattern.compile("^净含量[:]?(.+?)(?=每份(?:重量|净含量|含量)?[:]|$)"),
            "pieceWeight", Pattern.compile("(?:^|克|g)每份(?:重量|净含量|含量)?:([0-9]{1,5}(?:\\.[0-9]{1,3})?)(?:克|g)$", Pattern.CASE_INSENSITIVE),
            "scCode", Pattern.compile("^(?:食品生产许可证编号:?)?(SC[0-9]{14})$"),
            "standardCode", Pattern.compile("^(?:产品标准代号|执行标准):(.{1,64})$"),
            "shelfLife", Pattern.compile("^保质期:(.{1,80})$"),
            "storage", Pattern.compile("^(?:储存条件|贮存条件):(.{1,128})$"),
            "ingredients", Pattern.compile("^配料(?:表)?:(.{1,500})$"));
    private static final Pattern PER_100 = Pattern.compile("每100(?:克|g)(?=$|NRV|营养素参考值|含量|[（(])", Pattern.CASE_INSENSITIVE);
    private static final Pattern OTHER_BASIS = Pattern.compile("每份|每100(?:毫升|ml)|每包装", Pattern.CASE_INSENSITIVE);

    public Draft extract(OcrEngine.Reading reading) {
        List<SourceRow> rows = rows(reading.lines());
        Set<String> warnings = new LinkedHashSet<>(reading.warnings());
        List<Suggestion> candidates = new ArrayList<>();
        boolean per100 = false;
        boolean conflicting = false;
        for (int i = 0; i < rows.size(); i++) {
            SourceRow row = rows.get(i);
            String text = Normalizer.normalize(row.text(), Normalizer.Form.NFKC).replaceAll("\\s+", "");
            text = text.replaceFirst("^[—–-](?=饱和脂肪|糖)", "").replaceFirst("^饱和脂肪酸", "饱和脂肪");
            for (var field : FIELDS.entrySet()) {
                var m = field.getValue().matcher(text);
                if (m.find()) candidates.add(new Suggestion(field.getKey(), m.group(1), i,
                        row.uncertain() || field.getKey().equals("ingredients")));
            }
            if (text.contains("营养成分表")) per100 = false;
            if (OTHER_BASIS.matcher(text).find() && (per100 || text.contains("项目") ||
                    text.contains("NRV") || PER_100.matcher(text).find())) conflicting = true;
            if (PER_100.matcher(text).find()) {
                if (per100) conflicting = true;
                per100 = !row.uncertain();
            }
            for (Nutrient n : NUTRIENTS) {
                if (!text.startsWith(n.label())) continue;
                var m = n.pattern().matcher(text);
                if (!per100 || !m.matches()) {
                    warnings.add(n.label() + "的基准、数值或单位不清晰，请对照原图手动填写。");
                    continue;
                }
                candidates.add(new Suggestion(n.key(), m.group(1), i, row.uncertain()));
                if (m.group(2) != null && !n.key().equals("sugarG"))
                    candidates.add(new Suggestion(n.percentKey(), m.group(2), i, row.uncertain()));
            }
        }
        if (conflicting) {
            warnings.add("存在多种计量基准，请手动核对整张营养表。");
            candidates.removeIf(s -> !FIELDS.containsKey(s.key()));
        }
        Set<String> seen = new HashSet<>(), duplicate = new HashSet<>();
        for (Suggestion s : candidates) if (!seen.add(s.key())) duplicate.add(s.key());
        if (!duplicate.isEmpty()) {
            warnings.add("同一字段出现多次，已跳过相关建议。");
            for (var n : NUTRIENTS) if (duplicate.contains(n.key())) duplicate.add(n.percentKey());
            candidates.removeIf(s -> duplicate.contains(s.key()));
        }
        return new Draft(rows, List.copyOf(candidates), List.copyOf(warnings));
    }

    private static int bound(OcrEngine.Line line, int axis, boolean min) {
        var stream = Arrays.stream(line.box()).mapToInt(p -> p[axis]);
        return (min ? stream.min() : stream.max()).orElseThrow();
    }

    // OCR often returns separate boxes for name, value and NRV. Group by vertical overlap,
    // preserving image coordinates for review. Numerical scores never appear in the UI.
    private static List<SourceRow> rows(List<OcrEngine.Line> lines) {
        var sorted = lines.stream().sorted(Comparator.comparingInt(l -> bound(l, 1, true))).toList();
        List<SourceRow> result = new ArrayList<>();
        for (int i = 0; i < sorted.size();) {
            var first = sorted.get(i++);
            int top = bound(first, 1, true), bottom = bound(first, 1, false);
            List<OcrEngine.Line> row = new ArrayList<>(List.of(first));
            while (i < sorted.size() && bound(sorted.get(i), 1, true) <= (top + bottom) / 2)
                row.add(sorted.get(i++));
            row.sort(Comparator.comparingInt(l -> bound(l, 0, true)));
            StringJoiner text = new StringJoiner(" ");
            int left = bound(row.get(0), 0, true), right = left;
            boolean uncertain = false;
            for (var l : row) {
                text.add(l.text());
                right = Math.max(right, bound(l, 0, false));
                bottom = Math.max(bottom, bound(l, 1, false));
                uncertain |= l.score() < 0.93;
            }
            result.add(new SourceRow(text.toString(), left, top, right, bottom, uncertain));
        }
        return List.copyOf(result);
    }
}
