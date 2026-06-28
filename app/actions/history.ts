"use server";

import path from "path";
import { Firestore } from "@google-cloud/firestore";

const keyFilename = path.join(process.cwd(), "service-account.json");
const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID, keyFilename });

export type Sheet = {
  id: string;
  prompt: string;
  imageUrl: string;
  easterEgg: string;
  copies: number;
  createdAt: string;
};

export async function getHistory(): Promise<Sheet[]> {
  const snap = await firestore
    .collection("sheets")
    .orderBy("createdAt", "desc")
    .limit(10)
    .get();

  return snap.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      prompt: data.prompt,
      imageUrl: data.imageUrl,
      easterEgg: data.easterEgg,
      copies: data.copies,
      createdAt: data.createdAt.toDate().toISOString(),
    };
  });
}
