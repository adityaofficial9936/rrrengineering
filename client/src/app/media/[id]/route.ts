import { api } from "@/lib/api";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 404 });
  const file = await fetch(api + "/media/" + id, { cache: "no-store" });
  const type = file.headers.get("content-type");
  if (!file.ok || !type || !["application/pdf", "image/webp"].includes(type))
    return new Response(null, { status: 404 });
  const headers = new Headers({
    "Content-Type": type,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  });
  if (type === "application/pdf")
    headers.set(
      "Content-Disposition",
      'attachment; filename="product-brochure.pdf"',
    );
  return new Response(file.body, { headers });
}
