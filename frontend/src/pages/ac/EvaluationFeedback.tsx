import { useState } from "react";
import { feedbackQuestions } from "../../api/feedback";
import { formatDate, useApiResource } from "../../api/observations";
import { PageHeader } from "../../components/PageHeader";

interface FeedbackResponse {
  professorId: number;
  name: string;
  submittedDate: string | null;
  clarityRating: number | null;
  schedulingRating: number | null;
  communicationRating: number | null;
  organizationRating: number | null;
  usefulnessRating: number | null;
  overallRating: number | null;
  comments: string | null;
}

const ratings = (r: FeedbackResponse) => [
  r.clarityRating,
  r.schedulingRating,
  r.communicationRating,
  r.organizationRating,
  r.usefulnessRating,
  r.overallRating,
];

export function AcEvaluationFeedback() {
  const { data, error, reload } =
    useApiResource<FeedbackResponse[]>("/api/ac-feedback");
  const [search, setSearch] = useState("");
  const responses = data ?? [];
  const comments = responses.filter((r) => r.comments?.trim());
  const visible = responses.filter((r) =>
    r.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div>
      <PageHeader
        title="Evaluation Feedback"
        subtitle="Review submitted process surveys for the selected evaluation cycle."
      />
      {error && (
        <p role="alert" className="mt-6 text-brand-red">
          {error}{" "}
          <button type="button" className="underline" onClick={reload}>
            Retry
          </button>
        </p>
      )}
      {!data && !error && (
        <p role="status" className="mt-6">
          Loading feedback...
        </p>
      )}
      {data && responses.length === 0 && (
        <p className="mt-6 rounded-lg border border-line bg-white p-5">
          No feedback surveys have been submitted for this cycle.
        </p>
      )}
      {data && responses.length > 0 && (
        <div className="mt-6 space-y-8">
          <p className="text-muted">
            {responses.length} submitted{" "}
            {responses.length === 1 ? "survey" : "surveys"}. Ratings use a 1–5
            scale, from strongly disagree to strongly agree.
          </p>
          <section aria-labelledby="feedback-ratings">
            <h2 id="feedback-ratings" className="text-2xl font-semibold">
              Rating breakdown
            </h2>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {feedbackQuestions.map((question, index) => {
                const values = responses
                  .map((r) => ratings(r)[index])
                  .filter((v): v is number => v != null && v >= 1 && v <= 5);
                const average = values.length
                  ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(
                      1,
                    )
                  : "—";
                return (
                  <article
                    key={question}
                    className="rounded-lg border border-line bg-white p-5"
                  >
                    <h3 className="font-semibold">{question}</h3>
                    <p className="mt-2 text-sm text-muted">
                      Average:{" "}
                      <strong className="text-brand-green">
                        {average}
                        {values.length ? " / 5" : ""}
                      </strong>{" "}
                      · {values.length}{" "}
                      {values.length === 1 ? "rating" : "ratings"}
                    </p>
                    <fieldset
                      className="mt-4 space-y-2"
                      aria-label={`Rating distribution for ${question}`}
                    >
                      {[5, 4, 3, 2, 1].map((value) => {
                        const count = values.filter((v) => v === value).length;
                        return (
                          <div
                            key={value}
                            className="grid grid-cols-[2rem_1fr_4rem] items-center gap-2 text-sm"
                          >
                            <span>{value}</span>
                            <div
                              aria-hidden="true"
                              className="h-3 overflow-hidden rounded-full bg-mist"
                            >
                              <div
                                className="h-full rounded-full bg-brand-orange"
                                style={{
                                  width: `${values.length ? (count / values.length) * 100 : 0}%`,
                                }}
                              />
                            </div>
                            <span className="text-right">
                              {count} (
                              {values.length
                                ? Math.round((count / values.length) * 100)
                                : 0}
                              %)
                            </span>
                          </div>
                        );
                      })}
                    </fieldset>
                  </article>
                );
              })}
            </div>
          </section>
          <section aria-labelledby="feedback-comments">
            <h2 id="feedback-comments" className="text-2xl font-semibold">
              Comments ({comments.length})
            </h2>
            {comments.length === 0 ? (
              <p className="mt-3 text-muted">
                No additional comments were submitted.
              </p>
            ) : (
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {comments.map((r) => (
                  <li
                    key={r.professorId}
                    className="rounded-lg border border-line bg-white p-4"
                  >
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-muted">
                      {r.submittedDate
                        ? `Submitted ${formatDate(r.submittedDate)}`
                        : "Submission date unavailable"}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap">{r.comments}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="individual-feedback">
            <h2 id="individual-feedback" className="text-2xl font-semibold">
              Individual responses
            </h2>
            <label
              className="mt-4 block text-sm font-medium"
              htmlFor="feedback-search"
            >
              Search faculty
            </label>
            <input
              id="feedback-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name"
              className="mt-1 w-full max-w-md rounded border border-line bg-white p-2"
            />
            {visible.length === 0 ? (
              <p className="mt-4 text-muted">No faculty match your search.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {visible.map((r) => (
                  <details
                    key={r.professorId}
                    className="rounded-lg border border-line bg-white p-4"
                  >
                    <summary className="cursor-pointer font-semibold">
                      {r.name}{" "}
                      <span className="font-normal text-sm text-muted">
                        {r.submittedDate
                          ? ` · ${formatDate(r.submittedDate)}`
                          : ""}
                      </span>
                    </summary>
                    <dl className="mt-4 space-y-3">
                      {feedbackQuestions.map((q, i) => (
                        <div
                          key={q}
                          className="flex flex-wrap justify-between gap-2 border-line border-b pb-2"
                        >
                          <dt>{q}</dt>
                          <dd className="font-semibold text-brand-green">
                            {ratings(r)[i] == null
                              ? "No rating recorded"
                              : `${ratings(r)[i]} / 5`}
                          </dd>
                        </div>
                      ))}
                      <div>
                        <dt className="font-semibold">Additional comments</dt>
                        <dd className="mt-1 whitespace-pre-wrap">
                          {r.comments?.trim() || "No additional comments."}
                        </dd>
                      </div>
                    </dl>
                  </details>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
