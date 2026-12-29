const env = process.env;
export function whatsappReady() {
  return Boolean(
    env.WA_ENABLED === "true" &&
    env.WA_ACCESS_TOKEN &&
    /^\d+$/.test(env.WA_PHONE_ID || "") &&
    /^v\d+\.\d+$/.test(env.WA_VERSION || "") &&
    /^[a-z0-9_]+$/.test(env.WA_QUOTE_TEMPLATE || "") &&
    env.WA_LANGUAGE,
  );
}
export async function sendDocument(phone: string, number: string, pdf: Buffer) {
  if (!whatsappReady()) throw Error("WhatsApp disabled");
  const base =
    "https://graph.facebook.com/" +
    env.WA_VERSION +
    "/" +
    env.WA_PHONE_ID +
    "/";
  const headers = { Authorization: "Bearer " + env.WA_ACCESS_TOKEN };
  const form = new FormData();
  form.set("messaging_product", "whatsapp");
  form.set(
    "file",
    new Blob([new Uint8Array(pdf)], { type: "application/pdf" }),
    number + ".pdf",
  );
  const upload = await fetch(base + "media", {
    method: "POST",
    headers,
    body: form,
    signal: AbortSignal.timeout(20000),
  });
  if (!upload.ok) throw Error("Upload failed");
  const { id } = await upload.json();
  if (!id) throw Error("Missing media ID");
  const message = await fetch(base + "messages", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: "91" + phone,
      type: "template",
      template: {
        name: env.WA_QUOTE_TEMPLATE,
        language: { code: env.WA_LANGUAGE },
        components: [
          {
            type: "header",
            parameters: [
              { type: "document", document: { id, filename: number + ".pdf" } },
            ],
          },
        ],
      },
    }),
  });
  if (!message.ok) throw Error("Message rejected");
  const receipt = (await message.json()).messages?.[0]?.id;
  if (!receipt) throw Error("Missing receipt");
  return receipt;
}
