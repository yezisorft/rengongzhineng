package com.agri.platform.ocr;

import java.util.List;

/** Adapter boundary. No file paths, credentials, publication or persistence in this protocol. */
public interface OcrEngine {
    record Line(String text, double score, int[][] box) {}
    record Reading(List<Line> lines, List<String> warnings) {}

    Reading recognize(byte[] image);

    class Failure extends RuntimeException {
        public final int status;
        public Failure(int status, String hint) {
            super(hint);
            this.status = status;
        }
    }
}
