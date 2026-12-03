package edu.utdallas.cs4485.assessmenthelper.controller;

import edu.utdallas.cs4485.assessmenthelper.security.AccountPrincipal;
import edu.utdallas.cs4485.assessmenthelper.service.CalendarEvent;
import edu.utdallas.cs4485.assessmenthelper.service.ObservationCalendarService;
import java.nio.charset.StandardCharsets;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Calendar entries for observations: the data for "add to Google or Outlook", and .ics files to download. */
@RestController
@RequestMapping("/api")
public class ObservationCalendarController {
    private static final MediaType CALENDAR = MediaType.parseMediaType("text/calendar;charset=UTF-8");

    private final ObservationCalendarService service;

    public ObservationCalendarController(ObservationCalendarService service) {
        this.service = service;
    }

    @GetMapping("/observations/{observationId}/calendar-event")
    public CalendarEvent event(@PathVariable int observationId, @AuthenticationPrincipal AccountPrincipal principal) {
        return service.event(observationId, principal);
    }

    @GetMapping("/observations/{observationId}/calendar.ics")
    public ResponseEntity<byte[]> observationIcs(
            @PathVariable int observationId, @AuthenticationPrincipal AccountPrincipal principal) {
        return file(service.observationIcs(observationId, principal), "observation-" + observationId + ".ics");
    }

    /** Only the professor themself: this is their own schedule, so a committee member does not get it too. */
    @GetMapping("/professors/{professorId}/calendar.ics")
    @PreAuthorize("@professorAccess.isSelf(principal, #professorId)")
    public ResponseEntity<byte[]> professorIcs(@PathVariable Integer professorId) {
        return file(service.professorIcs(professorId), "assessment-helper-observations.ics");
    }

    private static ResponseEntity<byte[]> file(String ics, String filename) {
        return ResponseEntity.ok()
                .contentType(CALENDAR)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(filename)
                                .build()
                                .toString())
                .body(ics.getBytes(StandardCharsets.UTF_8));
    }
}
