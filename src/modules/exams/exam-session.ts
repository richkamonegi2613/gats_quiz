export type ExamItem = {
  id: string;
  content: string;
  imageUrl: string | null;
};

export type ExamQuestion = ExamItem & {
  options: ExamItem[];
  selectedOptionId: string | null;
};

export type ExamPaper = {
  examName: string;
  endAt: string;
  questions: ExamQuestion[];
};

export type ExamCandidate = {
  examId: string;
  token: string;
  enteredCitizenId?: string;
  roomName: string;
  examName: string;
  total: number;
  passingScore: number;
  startAt: string;
  endAt: string;
  candidate: {
    fullName: string;
    citizenId: string;
    phoneNumber?: string | null;
  };
};

export type ExamResult = {
  examName: string;
  total: number;
  correctCount: number;
  passingScore: number;
  isPassed: boolean;
  questions: (ExamQuestion & {
    correctOptionId: string;
    isCorrect: boolean;
  })[];
};

export const examSessionKey = "verified-exam";
export const examCandidateKey = "exam-candidate";
export const examResultKey = "exam-result";
