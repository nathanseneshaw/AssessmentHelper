package edu.utdallas.cs4485.assessmenthelper.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class IcsWriterTests {
    private static final Instant STAMP = Instant.parse("2026-11-01T12:00:00Z");

    private static CalendarEvent timed(String title, String description, String location) {
        // 8:30 AM Central on 2026-11-04 is 14:30 UTC; the class is 75 minutes long.
        return new CalendarEvent(
                7,
                title,
                description,
                location,
                false,
                null,
                Instant.parse("2026-11-04T14:30:00Z"),
                Instant.parse("2026-11-04T15:45:00Z"));
    }

    @Test
    void aTimedEventIsWrittenInUtcWithCrlfLineEndings() {
        String ics = IcsWriter.write("Cal", List.of(timed("Observe Ada", "Notes", "ECSS 2.201")), STAMP);

        assertThat(ics).startsWith("BEGIN:VCALENDAR\r\n").endsWith("END:VCALENDAR\r\n");
        assertThat(ics)
                .contains("UID:observation-7@assessmenthelper\r\n")
                .contains("DTSTART:20261104T143000Z\r\n")
                .contains("DTEND:20261104T154500Z\r\n")
                .contains("LOCATION:ECSS 2.201\r\n")
                .contains("TRIGGER:-PT1H\r\n");
        assertThat(ics.replace("\r\n", "")).doesNotContain("\n");
    }

    @Test
    void anEventWithoutATimeIsAnAllDayEventEndingTheNextDay() {
        var event = new CalendarEvent(8, "Observe Ada", null, null, true, LocalDate.of(2026, 12, 31), null, null);

        String ics = IcsWriter.write("Cal", List.of(event), STAMP);

        assertThat(ics)
                .contains("DTSTART;VALUE=DATE:20261231\r\n")
                .contains("DTEND;VALUE=DATE:20270101\r\n")
                .doesNotContain("VALARM")
                .doesNotContain("LOCATION")
                .doesNotContain("DESCRIPTION");
    }

    @Test
    void specialCharactersAndLineBreaksAreEscaped() {
        String ics = IcsWriter.write("Cal", List.of(timed("A, B; C\\D", "line one\nline two", null)), STAMP);

        assertThat(ics).contains("SUMMARY:A\\, B\\; C\\\\D\r\n").contains("DESCRIPTION:line one\\nline two\r\n");
    }

    @Test
    void longLinesAreFoldedAtSeventyFiveOctetsWithoutSplittingACharacter() {
        String ics = IcsWriter.write("Cal", List.of(timed("é".repeat(100), null, null)), STAMP);

        for (String physical : ics.split("\r\n"))
            assertThat(physical.getBytes(java.nio.charset.StandardCharsets.UTF_8).length)
                    .isLessThanOrEqualTo(75);
        // Unfolding (removing CRLF plus the space) gives back the whole title.
        assertThat(ics.replace("\r\n ", "")).contains("SUMMARY:" + "é".repeat(100) + "\r\n");
    }

    @Test
    void theSequenceGrowsWithTheStampSoANewerFileUpdatesAnImportedEvent() {
        var event = timed("Observe Ada", null, null);

        String first = IcsWriter.write("Cal", List.of(event), STAMP);
        String later = IcsWriter.write("Cal", List.of(event), STAMP.plusSeconds(3600));

        assertThat(first).contains("SEQUENCE:" + STAMP.getEpochSecond() / 60 + "\r\n");
        assertThat(later).contains("SEQUENCE:" + (STAMP.getEpochSecond() / 60 + 60) + "\r\n");
    }

    @Test
    void theEventLengthIsTheClassLengthOrSeventyFiveMinutes() {
        assertThat(ObservationCalendarService.length(LocalTime.of(9, 0), LocalTime.of(10, 30)))
                .isEqualTo(Duration.ofMinutes(90));
        assertThat(ObservationCalendarService.length(null, LocalTime.of(10, 30)))
                .isEqualTo(Duration.ofMinutes(75));
        assertThat(ObservationCalendarService.length(LocalTime.of(10, 30), LocalTime.of(9, 0)))
                .isEqualTo(Duration.ofMinutes(75));
    }
}
