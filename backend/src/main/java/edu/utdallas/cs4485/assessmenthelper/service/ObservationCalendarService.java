package edu.utdallas.cs4485.assessmenthelper.service;

import edu.utdallas.cs4485.assessmenthelper.repository.ObservationRepository;
import edu.utdallas.cs4485.assessmenthelper.repository.ObservationRepository.ObservationDetailRow;
import edu.utdallas.cs4485.assessmenthelper.security.AccountPrincipal;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Calendar entries for scheduled observations, for the observer and the observee. Both may see when and where an
 * observation is from the moment it is scheduled (the observation lists already show it), so unlike the form itself
 * the entry does not wait for the observer to submit. An observation with no date is not on the calendar.
 */
@Service
@Transactional(readOnly = true)
public class ObservationCalendarService {
    /** Used when the course section has no usable meeting times. */
    static final Duration DEFAULT_LENGTH = Duration.ofMinutes(75);

    private final ObservationRepository observations;
    private final Clock clock;

    public ObservationCalendarService(ObservationRepository observations, Clock clock) {
        this.observations = observations;
        this.clock = clock;
    }

    /** The entry for one observation, or a 404 when it has no date. Only its observer or observee may ask. */
    public CalendarEvent event(int observationId, AccountPrincipal principal) {
        ObservationDetailRow row = observations
                .findDetailByObservationId(observationId)
                .orElseThrow(() -> new NotFoundException("Observation not found."));
        Integer viewer = principal.user().professorId();
        if (!Objects.equals(viewer, row.observerProfessorId()) && !Objects.equals(viewer, row.observeeProfessorId()))
            throw new AccessDeniedException("You can only add your own observations to a calendar.");
        if (row.observationDate() == null) throw new NotFoundException("This observation has not been scheduled yet.");
        return toEvent(row, viewer);
    }

    public String observationIcs(int observationId, AccountPrincipal principal) {
        CalendarEvent event = event(observationId, principal);
        return IcsWriter.write("Observation: " + event.title(), List.of(event), clock.instant());
    }

    /** Every scheduled observation of this professor that is not completed yet, as one calendar. */
    public String professorIcs(int professorId) {
        List<CalendarEvent> events = observations.findDetailsByProfessorId(professorId).stream()
                .filter(row -> row.observationDate() != null && !"COMPLETED".equals(row.status()))
                .map(row -> toEvent(row, professorId))
                .toList();
        return IcsWriter.write("Assessment Helper observations", events, clock.instant());
    }

    private CalendarEvent toEvent(ObservationDetailRow r, int viewer) {
        boolean observing = viewer == r.observerProfessorId();
        String course = r.courseCode() + " " + r.courseNumber() + "." + r.sectionNumber();
        String title =
                observing ? "Observe " + r.observeeName() + ": " + course : r.observerName() + " observes " + course;
        String description = r.courseName()
                + " ("
                + r.term()
                + " "
                + r.academicYear()
                + ")\nObserver: "
                + r.observerName()
                + "\nObservee: "
                + r.observeeName()
                + "\nYour role: "
                + (observing ? "Observer" : "Observee");
        if (r.observationStart() == null)
            return new CalendarEvent(
                    r.observationId(), title, description, r.location(), true, r.observationDate(), null, null);
        var zone = clock.getZone();
        var start = LocalDateTime.of(r.observationDate(), r.observationStart()).atZone(zone);
        var end = start.plus(length(r.sectionStart(), r.sectionEnd()));
        return new CalendarEvent(
                r.observationId(), title, description, r.location(), false, null, start.toInstant(), end.toInstant());
    }

    /** How long the class meets, so the entry covers the class that is observed. */
    static Duration length(LocalTime start, LocalTime end) {
        if (start == null || end == null) return DEFAULT_LENGTH;
        Duration length = Duration.between(start, end);
        return length.isPositive() ? length : DEFAULT_LENGTH;
    }
}
