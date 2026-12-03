package edu.utdallas.cs4485.assessmenthelper.service;

import java.time.Instant;
import java.time.LocalDate;

/**
 * One scheduled observation as a calendar entry. A timed event has {@code start} and {@code end} and a null
 * {@code date}. An all-day event, used when the observation has a date but no start time, has {@code date} and null
 * {@code start} and {@code end}. Instants are UTC, so a calendar app shows them in the viewer's own time zone.
 */
public record CalendarEvent(
        int observationId,
        String title,
        String description,
        String location,
        boolean allDay,
        LocalDate date,
        Instant start,
        Instant end) {}
