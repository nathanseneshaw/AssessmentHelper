package edu.utdallas.cs4485.assessmenthelper.controller;

import edu.utdallas.cs4485.assessmenthelper.repository.EvaluationCycleRepository;
import edu.utdallas.cs4485.assessmenthelper.repository.ProcessFeedbackRepository;
import edu.utdallas.cs4485.assessmenthelper.service.NotFoundException;
import edu.utdallas.cs4485.assessmenthelper.service.ObserverEligibilityService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('AC')")
@RequestMapping("/api/ac-feedback")
public class CommitteeFeedbackController {
    private final ProcessFeedbackRepository feedback;
    private final EvaluationCycleRepository cycles;
    private final ObserverEligibilityService eligibility;

    public CommitteeFeedbackController(
            ProcessFeedbackRepository feedback,
            EvaluationCycleRepository cycles,
            ObserverEligibilityService eligibility) {
        this.feedback = feedback;
        this.cycles = cycles;
        this.eligibility = eligibility;
    }

    @GetMapping
    public List<ProcessFeedbackRepository.CommitteeFeedbackRow> current() {
        return feedback.findCommitteeFeedback(eligibility.cycle().cycleId());
    }

    @GetMapping("/cycles/{cycleId}")
    public List<ProcessFeedbackRepository.CommitteeFeedbackRow> cycle(@PathVariable int cycleId) {
        if (!cycles.existsById(cycleId)) throw new NotFoundException("Evaluation cycle not found.");
        return feedback.findCommitteeFeedback(cycleId);
    }
}
