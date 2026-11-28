package edu.utdallas.cs4485.assessmenthelper.repository;

import edu.utdallas.cs4485.assessmenthelper.entity.ProcessFeedback;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.ListCrudRepository;

public interface ProcessFeedbackRepository extends ListCrudRepository<ProcessFeedback, Integer> {

    List<ProcessFeedback> findByProfessorId(Integer professorId);

    List<ProcessFeedback> findByCycleId(Integer cycleId);

    record CommitteeFeedbackRow(
            Integer professorId,
            String name,
            LocalDate submittedDate,
            Integer clarityRating,
            Integer schedulingRating,
            Integer communicationRating,
            Integer organizationRating,
            Integer usefulnessRating,
            Integer overallRating,
            String comments) {}

    @Query("""
            SELECT p.professor_id, p.first_name || ' ' || p.last_name AS name, f.submitted_date,
                   f.clarity_rating, f.scheduling_rating, f.communication_rating, f.organization_rating,
                   f.usefulness_rating, f.overall_rating, f.observee_comment AS comments
            FROM process_feedback f JOIN professor p ON p.professor_id=f.professor_id
            WHERE f.cycle_id=:cycleId ORDER BY p.last_name, p.first_name, p.professor_id
            """)
    List<CommitteeFeedbackRow> findCommitteeFeedback(Integer cycleId);
}
