package edu.utdallas.cs4485.assessmenthelper.controller;

import edu.utdallas.cs4485.assessmenthelper.service.CycleDashboardSnapshotService;
import edu.utdallas.cs4485.assessmenthelper.service.ObserverEligibilityService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Generated observer lists, committee release and assignment, and observer responses. Signups are saved through
 * {@link EvaluationSignupController} and requests sent through {@link FacultyObserverRequestController}.
 */
@RestController
@RequestMapping("/api/observer-eligibility")
public class ObserverEligibilityController {
    private final ObserverEligibilityService service;
    private final CycleDashboardSnapshotService snapshots;

    public ObserverEligibilityController(ObserverEligibilityService service, CycleDashboardSnapshotService snapshots) {
        this.service = service;
        this.snapshots = snapshots;
    }

    public record ResponseBody(Boolean accept, java.time.LocalDate observationDate) {}

    public record AssignBody(Integer observerId) {}

    @GetMapping("/faculty/{id}")
    @PreAuthorize("@professorAccess.canView(principal, #id)")
    public ObserverEligibilityService.FacultyState state(@PathVariable int id) {
        return service.facultyState(id);
    }

    @GetMapping("/ac")
    @PreAuthorize("hasRole('AC')")
    public ObserverEligibilityService.AcState ac() {
        return service.acState();
    }

    @GetMapping("/ac/cycles/{cycleId}")
    @PreAuthorize("hasRole('AC')")
    public ObserverEligibilityService.AcState acCycle(@PathVariable int cycleId) {
        return snapshots.get(cycleId).matching();
    }

    @PostMapping("/generate")
    @PreAuthorize("hasRole('AC')")
    public ObserverEligibilityService.AcState generate() {
        return service.generate();
    }

    @PutMapping("/cycles/{cycleId}/deadlines")
    @PreAuthorize("hasRole('AC')")
    public ObserverEligibilityService.Cycle updateDeadlines(
            @PathVariable int cycleId, @RequestBody ObserverEligibilityService.Deadlines body) {
        return service.updateDeadlines(cycleId, body);
    }

    @PostMapping("/signups/{id}/release")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('AC')")
    public void release(@PathVariable int id) {
        service.release(id);
    }

    @PostMapping("/signups/{id}/regenerate")
    @PreAuthorize("hasRole('AC')")
    public ObserverEligibilityService.AcState regenerate(@PathVariable int id) {
        return service.regenerate(id);
    }

    @GetMapping("/signups/{id}/eligible")
    @PreAuthorize("hasRole('AC')")
    public List<ObserverEligibilityService.Candidate> eligible(@PathVariable int id) {
        return service.eligibleObservers(id);
    }

    @PostMapping("/signups/{id}/assign")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('AC')")
    public void assign(@PathVariable int id, @RequestBody AssignBody body) {
        if (body.observerId() == null) throw new IllegalArgumentException("Choose an observer to assign.");
        service.assign(id, body.observerId());
    }

    public record DeferBody(String reason) {}

    @PostMapping("/signups/{id}/defer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('AC')")
    public void defer(
            @PathVariable int id,
            @RequestBody DeferBody body,
            @org.springframework.security.core.annotation.AuthenticationPrincipal
                    edu.utdallas.cs4485.assessmenthelper.security.AccountPrincipal principal) {
        if (principal.user().professorId() == null)
            throw new IllegalArgumentException("An AC faculty profile is required.");
        service.defer(id, principal.user().professorId(), body.reason());
    }

    @PostMapping("/faculty/{id}/requests/{requestId}/respond")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@professorAccess.isSelf(principal, #id)")
    public void respond(@PathVariable int id, @PathVariable int requestId, @RequestBody ResponseBody body) {
        if (body.accept() == null) throw new IllegalArgumentException("Choose accept or decline.");
        service.respond(id, requestId, body.accept(), body.observationDate());
    }

    @PostMapping("/faculty/{id}/requests/{requestId}/select")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@professorAccess.isSelf(principal, #id)")
    public void select(@PathVariable int id, @PathVariable int requestId) {
        service.selectOffer(id, requestId);
    }

    @GetMapping("/faculty/{id}/requests/{requestId}/dates")
    @PreAuthorize("@professorAccess.isSelf(principal, #id)")
    public List<java.time.LocalDate> dates(@PathVariable int id, @PathVariable int requestId) {
        return service.availableDates(id, requestId);
    }

    public record ScheduleBody(java.time.LocalDate observationDate) {}

    @PostMapping("/faculty/{id}/requests/{requestId}/schedule")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@professorAccess.isSelf(principal, #id)")
    public void schedule(@PathVariable int id, @PathVariable int requestId, @RequestBody ScheduleBody body) {
        service.scheduleObservation(id, requestId, body.observationDate());
    }
}
