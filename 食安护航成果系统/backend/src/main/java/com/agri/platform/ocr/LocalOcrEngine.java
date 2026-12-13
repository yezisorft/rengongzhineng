package com.agri.platform.ocr;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.concurrent.*;

@Component
@Profile("demo")
public class LocalOcrEngine implements OcrEngine {
    private final Semaphore worker = new Semaphore(1);
    private final ObjectMapper mapper;
    private final String python;
    private final Path script;
    private final int timeoutSeconds;
    private static final int MAX_OUTPUT = 256 * 1024;

    public LocalOcrEngine(ObjectMapper mapper,
                          @Value("${shian.ocr.python:}") String python,
                          @Value("${shian.ocr.script:tools/ocr/recognize.py}") String script,
                          @Value("${shian.ocr.timeout-seconds:30}") int timeoutSeconds) {
        this.mapper = mapper;
        this.python = python;
        this.script = Path.of(script).toAbsolutePath();
        this.timeoutSeconds = Math.min(90, Math.max(1, timeoutSeconds));
    }

    @Override
    public Reading recognize(byte[] image) {
        if (python.isBlank() || !Files.isRegularFile(script)) throw unavailable();
        if (!worker.tryAcquire()) throw new Failure(429, "已有照片正在识别，请稍后重试。");
        try {
            ProcessBuilder builder = new ProcessBuilder(python, "-B", "-I", script.toString());
            // Only pass the runtime environment needed by the interpreter, never application secrets.
            Set<String> allowed = Set.of("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "TMPDIR", "LANG",
                    "LC_ALL", "HOME", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "SYSTEMDRIVE");
            builder.environment().keySet().removeIf(k -> !allowed.contains(k.toUpperCase(java.util.Locale.ROOT)));
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            return communicate(builder.start(), image);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (IOException | ExecutionException | TimeoutException e) {
            throw unavailable();
        } finally {
            worker.release();
        }
    }

    // Read and write concurrently. The deadline also covers a worker stalled before reading stdin.
    private Reading communicate(Process process, byte[] image)
            throws IOException, InterruptedException, ExecutionException, TimeoutException {
        ExecutorService io = Executors.newFixedThreadPool(2);
        try {
            var input = io.submit(() -> {
                try (var stream = process.getOutputStream()) { stream.write(image); }
                return null;
            });
            var output = io.submit(() -> {
                try (var stream = process.getInputStream()) { return stream.readNBytes(MAX_OUTPUT + 1); }
            });
            if (!process.waitFor(timeoutSeconds, TimeUnit.SECONDS)) {
                throw new Failure(504, "本地识别超时，请改用清晰的局部照片或手动填写。");
            }
            if (process.exitValue() == 2) throw new Failure(422, "无法读取该图片，请提供清晰的 PNG 或 JPEG，最多 1600 万像素。");
            if (process.exitValue() != 0) throw unavailable();
            input.get(1, TimeUnit.SECONDS);
            byte[] bytes = output.get(1, TimeUnit.SECONDS);
            if (bytes.length > MAX_OUTPUT) throw unavailable();
            Reading result = mapper.readValue(bytes, Reading.class);
            if (result == null || result.lines() == null || result.warnings() == null ||
                    result.lines().size() > 128 || result.lines().stream().anyMatch(LocalOcrEngine::invalid)) {
                throw unavailable();
            }
            return result;
        } finally {
            if (process.isAlive()) process.destroyForcibly();
            io.shutdownNow();
        }
    }

    private static boolean invalid(Line line) {
        if (line == null || line.text() == null || line.text().length() > 512 ||
                !Double.isFinite(line.score()) || line.score() < 0 || line.score() > 1 ||
                line.box() == null || line.box().length != 4) return true;
        for (int[] p : line.box()) if (p == null || p.length != 2 || p[0] < 0 || p[1] < 0 ||
                p[0] >= 8192 || p[1] >= 8192) return true;
        return false;
    }

    private static Failure unavailable() {
        return new Failure(503, "本机 OCR 暂不可用，请检查识别环境或继续手动填写。");
    }
}
