package com.agri.platform.controller;

import com.agri.platform.common.Result;
import com.agri.platform.ocr.LabelPrefill;
import com.agri.platform.ocr.OcrEngine;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.net.InetAddress;
import java.util.Locale;

/** Available only in the loopback demo. Read the raw body so photos never enter public uploads. */
@Profile("demo")
@RestController
@RequiredArgsConstructor
public class LabelOcrController {
    private final OcrEngine engine;
    private final LabelPrefill extractor;
    private static final int LIMIT = 5 * 1024 * 1024;

    @PostMapping("/label/ocr/prefill")
    public ResponseEntity<Result<LabelPrefill.Draft>> prefill(HttpServletRequest request) {
        try {
            if (!InetAddress.getByName(request.getRemoteAddr()).isLoopbackAddress()) {
                return error(403, "仅允许在本机使用。");
            }
            String type = request.getContentType() == null ? "" :
                    request.getContentType().split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
            if (!"image/jpeg".equals(type) && !"image/png".equals(type)) return error(415, "仅支持 PNG 或 JPEG。");
            if (request.getContentLengthLong() > LIMIT) return error(413, "图片不能超过 5 MiB。");
            byte[] image = request.getInputStream().readNBytes(LIMIT + 1);
            if (image.length > LIMIT) return error(413, "图片不能超过 5 MiB。");
            if (image.length == 0) return error(400, "请先选择图片。");
            LabelPrefill.Draft draft = extractor.extract(engine.recognize(image));
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Result.success(draft));
        } catch (OcrEngine.Failure e) {
            return error(e.status, e.getMessage());
        } catch (IOException e) {
            return error(400, "未能读完图片，请重新选择。");
        }
    }

    private ResponseEntity<Result<LabelPrefill.Draft>> error(int status, String message) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(Result.error(status, message));
    }
}
