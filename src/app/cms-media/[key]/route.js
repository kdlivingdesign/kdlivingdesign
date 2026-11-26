import { getRuntime } from "@cms/runtime";
import { mediaResponse } from "../../../../cms/server/media.mjs";
export const dynamic = "force-dynamic";
export async function GET(request, { params }) {
  const { key } = await params;
  if (!/^[a-f0-9-]+\.(?:webp|jpg|png|gif)$/.test(key)) return new Response(null, { status: 404 });
  try {
    return await mediaResponse(getRuntime(), "/cms-media/" + key, request);
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }
}
