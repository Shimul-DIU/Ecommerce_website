import mongoose from "mongoose";
import Banner from "../model/banner.js";

const parseBanner = (body = {}) => {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const ctaText = typeof body.ctaText === "string" ? body.ctaText.trim() : "";
  const ctaLink = typeof body.ctaLink === "string" ? body.ctaLink.trim() : "";
  const isActive =
    body.isActive === true || body.isActive === "true";
  const sortOrder = Number(body.sortOrder);

  if (!title || title.length > 120) {
    return { error: "Title is required and must be 120 characters or fewer." };
  }
  if (description.length > 400 || ctaText.length > 40) {
    return { error: "Description or CTA text is too long." };
  }
  const safeLink =
    ctaLink.startsWith("/") &&
    !ctaLink.startsWith("//") &&
    !ctaLink.includes("\\");
  const externalLink = /^https?:\/\/\S+$/i.test(ctaLink);
  if (!safeLink && !externalLink) {
    return { error: "CTA link must be a site path or an HTTP(S) URL." };
  }
  if (!Number.isInteger(sortOrder) || sortOrder < 0) {
    return { error: "Display order must be a non-negative whole number." };
  }
  if (body.isActive !== true && body.isActive !== false &&
      body.isActive !== "true" && body.isActive !== "false") {
    return { error: "Choose whether the banner is active." };
  }

  return {
    value: {
      title,
      description,
      ctaText,
      ctaLink,
      isActive,
      sortOrder,
    },
  };
};

export const getActiveBanners = async (_req, res) => {
  try {
    const banners = await Banner.find({ isActive: true })
      .sort({ sortOrder: 1, createdAt: -1 })
      .select("image title description ctaText ctaLink sortOrder")
      .lean();
    return res.status(200).json({ success: true, data: banners });
  } catch (error) {
    console.error("Failed to fetch active banners:", error);
    return res.status(500).json({ message: "Failed to fetch banners." });
  }
};

export const getAdminBanners = async (_req, res) => {
  try {
    const banners = await Banner.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
    return res.status(200).json({ success: true, data: banners });
  } catch (error) {
    console.error("Failed to fetch banners:", error);
    return res.status(500).json({ message: "Failed to fetch banners." });
  }
};

export const createBanner = async (req, res) => {
  const parsed = parseBanner(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }
  if (!req.file?.path) {
    return res.status(400).json({ message: "A banner image is required." });
  }

  try {
    const banner = await Banner.create({
      ...parsed.value,
      image: req.file.path,
    });
    return res.status(201).json({ success: true, data: banner });
  } catch (error) {
    console.error("Failed to create banner:", error);
    return res.status(500).json({ message: "Failed to create banner." });
  }
};

export const updateBanner = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.bannerId)) {
    return res.status(400).json({ message: "Invalid banner ID." });
  }
  const parsed = parseBanner(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const update = { ...parsed.value };
    if (req.file?.path) update.image = req.file.path;
    const banner = await Banner.findByIdAndUpdate(
      req.params.bannerId,
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!banner) {
      return res.status(404).json({ message: "Banner not found." });
    }
    return res.status(200).json({ success: true, data: banner });
  } catch (error) {
    console.error("Failed to update banner:", error);
    return res.status(500).json({ message: "Failed to update banner." });
  }
};

export const deleteBanner = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.bannerId)) {
    return res.status(400).json({ message: "Invalid banner ID." });
  }
  try {
    const banner = await Banner.findByIdAndDelete(req.params.bannerId);
    if (!banner) {
      return res.status(404).json({ message: "Banner not found." });
    }
    return res.status(200).json({ success: true, message: "Banner deleted." });
  } catch (error) {
    console.error("Failed to delete banner:", error);
    return res.status(500).json({ message: "Failed to delete banner." });
  }
};
