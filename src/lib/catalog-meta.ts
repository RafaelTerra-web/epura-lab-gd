/**
 * Lightweight catalog metadata for SubjectPortal & Progress summaries (~1.5 kB).
 * Decouples SubjectPortal from importing 257 kB of full episode scripts and exam solutions.
 */
export const CATALOG_META = {
  gd: {
    motionEpisodeCount: 7,
    epuraBlockCount: 3,
    epuraPointIds: [] as readonly string[],
    chapterCount: 6,
  },
  calc1: {
    videoEpisodeCount: 5,
    listEpisodeCount: 18,
    syllabusTopicIds: [] as readonly string[],
    chapterCount: 8,
  },
  fis1: {
    videoEpisodeCount: 9,
    examQuestionIds: ["p1-q01","p1-q02","p1-q03","p1-q04","p1-q05","p1-q06","p1-q07","p1-q08","p1-q09","p1-q10","p1-q11","p1-q12","p1-q13","p1-q14","p1-q15","p1-q16","p1-q17","p1-q18","p2-q01","p2-q02","p2-q03","p2-q04","p2-q05","p2-q06","p2-q07","p2-q08","p2-q09","p2-q10","p2-q11","p2-q12","p2-q13","p2-q14","p2-q15"] as readonly string[],
  },
} as const;
