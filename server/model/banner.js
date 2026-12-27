import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    image: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 400, default: "" },
    ctaText: { type: String, trim: true, maxlength: 40, default: "" },
    ctaLink: { type: String, trim: true, maxlength: 500, default: "/" },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Banner", bannerSchema);
