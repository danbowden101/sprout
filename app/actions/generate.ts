"use server";

import path from "path";
import { GoogleAuth } from "google-auth-library";
import { Firestore } from "@google-cloud/firestore";
import { Storage } from "@google-cloud/storage";

const EASTER_EGGS = [
  "tiny sleeping mouse",
  "hidden shooting star with a face",
  "small smiling butterfly",
  "secret heart shape",
  "little frog on a leaf",
  "tiny snail",
  "baby dragon curled up asleep",
  "hidden four-leaf clover",
  "small spotted mushroom",
  "tiny treasure chest",
  "little owl hiding in a tree",
  "hidden crescent moon",
  "tiny teddy bear",
  "small rainbow hidden in the clouds",
  "little mermaid peeking out",
];

const keyFilename = path.join(process.cwd(), "service-account.json");
const auth = new GoogleAuth({ keyFilename, scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID, keyFilename });
const storage = new Storage({ projectId: process.env.GCP_PROJECT_ID, keyFilename });

export async function generateSheet(
  prompt: string,
  copies: number
): Promise<{ imageUrl: string; easterEgg: string }> {
  const easterEgg = EASTER_EGGS[Math.floor(Math.random() * EASTER_EGGS.length)];

  const fullPrompt = [
    "Create a black and white colouring book page for children aged 4-8.",
    "Style: clean bold outlines only, no shading, no grey fills, pure white background, thick lines easy to colour in.",
    "Fill the entire page edge-to-edge with the scene — no large empty areas.",
    `Scene: ${prompt}.`,
    `Hide a ${easterEgg} somewhere in the scene — make it small and tucked away so children have fun searching for it.`,
  ].join(" ");

  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  const token = tokenResponse.token;

  const endpoint = `https://us-central1-aiplatform.googleapis.com/v1/projects/${process.env.GCP_PROJECT_ID}/locations/us-central1/publishers/google/models/imagen-3.0-generate-002:predict`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      instances: [{ prompt: fullPrompt }],
      parameters: { sampleCount: 1, aspectRatio: "3:4", outputMimeType: "image/png", addWatermark: false },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Imagen API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const base64 = data.predictions?.[0]?.bytesBase64Encoded;
  if (!base64) throw new Error("No image returned from Imagen");

  const imageBuffer = Buffer.from(base64, "base64");
  const filename = `${Date.now()}.png`;

  await storage
    .bucket(process.env.GCS_BUCKET!)
    .file(filename)
    .save(imageBuffer, {
      contentType: "image/png",
      metadata: { cacheControl: "public, max-age=31536000" },
    });

  const imageUrl = `https://storage.googleapis.com/${process.env.GCS_BUCKET}/${filename}`;

  await firestore.collection("sheets").add({
    prompt,
    imageUrl,
    easterEgg,
    copies,
    createdAt: new Date(),
  });

  return { imageUrl, easterEgg };
}
