package com.agri.platform.ocr;

import com.agri.platform.controller.LabelOcrController;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class LabelPrefillTest {
    private final LabelPrefill extractor = new LabelPrefill();
    private OcrEngine.Line line(int x, int y, String text) {
        return new OcrEngine.Line(text, 0.97, new int[][]{{x,y},{x+80,y},{x+80,y+24},{x,y+24}});
    }
    private LabelPrefill.Draft read(OcrEngine.Line... lines) {
        return extractor.extract(new OcrEngine.Reading(List.of(lines), List.of()));
    }

    @Test void joinsThreeColumnsAndKeepsThePrintedMistakeForReview() {
        var result = read(line(0,0,"项目"), line(300,1,"每100克"), line(600,0,"NRV%"),
                line(600,50,"18％"),line(1,52,"能量"),line(300,50,"1380 kJ"));
        assertEquals(List.of(new LabelPrefill.Suggestion("energyKj","1380",1,false),
                new LabelPrefill.Suggestion("energyNrv","18",1,false)), result.suggestions());
        assertEquals(680,result.rows().get(1).right());
    }

    @Test void noGuessForWrongUnitOrBasis() {
        for (String unit : List.of("干焦","kcal","千卡","克","")) {
            var draft = read(line(0,0,"每100g"), line(0,40,"能量 1380"+unit+" 18%"));
            assertTrue(draft.suggestions().isEmpty());
            assertFalse(draft.warnings().isEmpty());
        }
        for (String basis : List.of("每100毫升", "每份50克", "每100g 每份", "每100毫克")) {
            assertTrue(read(line(0,0,basis),line(0,40,"钠 125mg 6%")).suggestions().isEmpty());
        }
    }

    @Test void preserveZeroAndFlagUncertainReading() {
        var draft = read(line(0,0,"每100g"),new OcrEngine.Line("脂肪 0克 0%",0.7,line(0,50,"").box()));
        assertEquals(2,draft.suggestions().size());
        assertTrue(draft.suggestions().stream().allMatch(s -> s.value().equals("0") && s.uncertain()));
    }

    @Test void newEditionReadsSubrowsWithoutCreatingSugarNrv() {
        var draft = read(line(0,0,"项目每100克NRV%"),line(0,40,"—饱和脂肪酸 1.2g 6%"),line(0,80,"—糖 8克"));
        assertEquals(List.of("saturatedFatG","saturatedFatNrv","sugarG"),
                draft.suggestions().stream().map(LabelPrefill.Suggestion::key).toList());
    }

    @Test void duplicatesAndMultilineIngredientsNeedReview() {
        var draft = read(line(0,0,"净含量：100克"),line(0,40,"净含量:50克"),line(0,80,"配料：面粉、糖"));
        assertEquals(List.of(new LabelPrefill.Suggestion("ingredients","面粉、糖",2,true)),draft.suggestions());
        assertFalse(draft.warnings().isEmpty());
    }

    @Test void conflictingNutrientDoesNotLeaveOrphanNrv() {
        var draft = read(line(0,0,"每100g"),line(0,40,"钠 125mg 6%"),line(0,80,"钠 50mg"));
        assertTrue(draft.suggestions().isEmpty());
    }

    @Test void doNotConfuseNetAndServingWeight() {
        var mixed = read(line(0,0,"净含量：200克 每份重量：50克"));
        assertEquals(2,mixed.suggestions().size());
        assertTrue(mixed.suggestions().stream().anyMatch(s->s.key().equals("pieceWeight") && s.value().equals("50")));
        assertFalse(read(line(0,0,"净含量：200克")).suggestions().stream().anyMatch(s->s.key().equals("pieceWeight")));
    }

    @Test void localOnlyAndBoundedBeforeCallingEngine() {
        var ctrl = new LabelOcrController(image -> { throw new AssertionError("worker should not start"); },extractor);
        var request = new MockHttpServletRequest();
        request.setRemoteAddr("192.0.2.1");
        assertEquals(403,ctrl.prefill(request).getStatusCode().value());
        request.setRemoteAddr("127.0.0.1");
        request.setContentType("text/plain");
        assertEquals(415,ctrl.prefill(request).getStatusCode().value());
        request.setContentType("image/png");
        request.setContent(new byte[0]);
        assertEquals(400,ctrl.prefill(request).getStatusCode().value());
        request.setContent(new byte[5 * 1024 * 1024 + 1]);
        assertEquals(413,ctrl.prefill(request).getStatusCode().value());
    }

    @Test void missingPythonIsAnExplicitNonPersistentFailure() {
        var engine = new LocalOcrEngine(new ObjectMapper(),"","tools/ocr/recognize.py",30);
        var request = new MockHttpServletRequest();
        request.setContentType("image/jpeg");
        request.setContent(new byte[]{1,2,3});
        var result = new LabelOcrController(engine,extractor).prefill(request);
        assertEquals(503,result.getStatusCode().value());
        assertEquals("no-store",result.getHeaders().getCacheControl());
        assertNull(result.getBody().getData());
    }
}
