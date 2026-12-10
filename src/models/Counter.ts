import { Schema, model, models, type Model } from "mongoose";

const CounterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });
type CounterDoc = { _id: string; seq: number };
export const Counter = (models.Counter as Model<CounterDoc>) || model<CounterDoc>("Counter", CounterSchema);

export async function nextSeq(name: string) {
  const c = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  return c!.seq;
}
