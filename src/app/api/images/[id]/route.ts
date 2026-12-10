import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ImageFile } from "@/models/Image";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!isValidObjectId(id)) return new Response("Not found", { status: 404 });
  await db();
  const img = await ImageFile.findById(id).lean();
  if (!img) return new Response("Not found", { status: 404 });
  // lean() may return a BSON Binary instead of a Buffer
  const raw = img.data as unknown as { _bsontype?: string; buffer: Uint8Array } & Uint8Array;
  const bytes: Uint8Array = raw._bsontype === "Binary" ? raw.buffer : raw;
  return new Response(new Blob([new Uint8Array(bytes)]), {
    headers: { "Content-Type": img.contentType, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
