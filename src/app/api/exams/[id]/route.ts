import { handlePaper } from "@/modules/exams/handler";
export async function POST(
  request: Request,
  context: RouteContext<"/api/exams/[id]">,
) {
  return handlePaper(request, (await context.params).id, "start");
}
export async function GET(
  request: Request,
  context: RouteContext<"/api/exams/[id]">,
) {
  return handlePaper(request, (await context.params).id, "read");
}
export async function PATCH(
  request: Request,
  context: RouteContext<"/api/exams/[id]">,
) {
  return handlePaper(request, (await context.params).id, "answer");
}
export async function PUT(
  request: Request,
  context: RouteContext<"/api/exams/[id]">,
) {
  return handlePaper(request, (await context.params).id, "submit");
}
