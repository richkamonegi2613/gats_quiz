import { identifyCandidate } from "@/modules/exams/handler";

export async function POST(request: Request) {
  return identifyCandidate(request);
}
