import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const ExpenseSchema = new Schema(
  {
    date: { type: Date, required: true, index: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    note: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type ExpenseDoc = InferSchemaType<typeof ExpenseSchema>;
export const Expense = (models.Expense as Model<ExpenseDoc>) || model<ExpenseDoc>("Expense", ExpenseSchema);
