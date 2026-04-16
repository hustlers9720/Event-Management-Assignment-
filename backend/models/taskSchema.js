import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        description: String,
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        name: { type: String }
    },
    { timestamps: true }
);

export default mongoose.model("Task", taskSchema);