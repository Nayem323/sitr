import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Images live in MongoDB so the app needs no extra storage service on Vercel's free tier.
const ImageSchema = new Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: Number,
  },
  { timestamps: true },
);

export type ImageDoc = InferSchemaType<typeof ImageSchema>;
export const ImageFile = (models.ImageFile as Model<ImageDoc>) || model<ImageDoc>("ImageFile", ImageSchema);
