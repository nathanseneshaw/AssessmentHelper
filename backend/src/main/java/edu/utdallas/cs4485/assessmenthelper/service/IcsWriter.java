package edu.utdallas.cs4485.assessmenthelper.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Writes an iCalendar (RFC 5545) file that Google Calendar, Outlook and Apple Calendar can import. Times are written
 * in UTC, so the file needs no VTIMEZONE block. Lines end in CRLF and are folded at 75 octets, as the format requires.
 */
public final class IcsWriter {
    private static final DateTimeFormatter UTC_STAMP =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final int MAX_OCTETS = 75;

    private IcsWriter() {}

    /**
     * A calendar holding {@code events}. {@code stamp} is when the file was made. It also numbers the revision
     * (SEQUENCE), so importing a newer file updates an event that was imported before instead of adding a copy.
     */
    public static String write(String calendarName, List<CalendarEvent> events, Instant stamp) {
        StringBuilder out = new StringBuilder();
        line(out, "BEGIN:VCALENDAR");
        line(out, "VERSION:2.0");
        line(out, "PRODID:-//AssessmentHelper//Observation Calendar//EN");
        line(out, "CALSCALE:GREGORIAN");
        line(out, "METHOD:PUBLISH");
        line(out, "X-WR-CALNAME:" + escape(calendarName));
        for (CalendarEvent event : events) writeEvent(out, event, stamp);
        line(out, "END:VCALENDAR");
        return out.toString();
    }

    private static void writeEvent(StringBuilder out, CalendarEvent e, Instant stamp) {
        line(out, "BEGIN:VEVENT");
        line(out, "UID:observation-" + e.observationId() + "@assessmenthelper");
        line(out, "DTSTAMP:" + UTC_STAMP.format(stamp));
        line(out, "SEQUENCE:" + stamp.getEpochSecond() / 60);
        if (e.allDay()) {
            line(out, "DTSTART;VALUE=DATE:" + DAY.format(e.date()));
            line(out, "DTEND;VALUE=DATE:" + DAY.format(e.date().plusDays(1)));
        } else {
            line(out, "DTSTART:" + UTC_STAMP.format(e.start()));
            line(out, "DTEND:" + UTC_STAMP.format(e.end()));
        }
        line(out, "SUMMARY:" + escape(e.title()));
        if (e.description() != null && !e.description().isBlank()) line(out, "DESCRIPTION:" + escape(e.description()));
        if (e.location() != null && !e.location().isBlank()) line(out, "LOCATION:" + escape(e.location()));
        if (!e.allDay()) {
            line(out, "BEGIN:VALARM");
            line(out, "ACTION:DISPLAY");
            line(out, "DESCRIPTION:" + escape(e.title()));
            line(out, "TRIGGER:-PT1H");
            line(out, "END:VALARM");
        }
        line(out, "END:VEVENT");
    }

    /** Backslash, semicolon and comma are escaped and a line break becomes the two characters \n. */
    static String escape(String text) {
        if (text == null) return "";
        return text.replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replace("\r\n", "\\n")
                .replace("\n", "\\n")
                .replace("\r", "\\n");
    }

    /** Appends one content line, folded so that no physical line is over 75 octets. A fold never splits a character. */
    private static void line(StringBuilder out, String content) {
        int octets = 0;
        for (int i = 0; i < content.length(); ) {
            int codePoint = content.codePointAt(i);
            int size = new String(Character.toChars(codePoint)).getBytes(StandardCharsets.UTF_8).length;
            if (octets + size > MAX_OCTETS) {
                out.append("\r\n ");
                octets = 1; // the leading space of a continuation line counts toward its length
            }
            out.appendCodePoint(codePoint);
            octets += size;
            i += Character.charCount(codePoint);
        }
        out.append("\r\n");
    }
}
