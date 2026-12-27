import Wishlist from "../model/wishlist.model.js";
import Product from "../model/products.js";
import mongoose from "mongoose";

// GET /api/wishlist
export const getWishlist = async (req, res) => {
  try {
    const wl = await Wishlist.findOne({ user: req.user._id }).populate({
      path: "products",
      match: { status: "Active" },
    });
    const items = wl ? wl.products.filter(Boolean) : [];
    res.json({ items, ids: items.map((p) => String(p._id)) });
  } catch (error) {
    console.error("Failed to fetch wishlist:", error);
    res.status(500).json({ message: "Failed to fetch wishlist" });
  }
};

// POST /api/wishlist/toggle   body: { productId }
export const toggleWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "A valid product ID is required." });
    }
    const product = await Product.findOne({ _id: productId, status: "Active" });
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    let wl = await Wishlist.findOne({ user: req.user._id });
    if (!wl) wl = new Wishlist({ user: req.user._id, products: [] });

    const exists = wl.products.some((p) => String(p) === String(productId));
    if (exists) {
      wl.products = wl.products.filter((p) => String(p) !== String(productId));
    } else {
      wl.products.push(productId);
    }
    await wl.save();

    return res.json({ added: !exists, ids: wl.products.map(String) });
  } catch (error) {
    console.error("Failed to update wishlist:", error);
    res.status(500).json({ message: "Failed to update wishlist" });
  }
};

// POST /api/wishlist/merge   body: { ids: [] }  (login-এর সময় localStorage মেলানোর জন্য)
export const mergeWishlist = async (req, res) => {
  try {
    const requestedIds = Array.isArray(req.body?.ids)
      ? [...new Set(req.body.ids.filter(mongoose.isValidObjectId).map(String))]
      : [];
    const wl =
      (await Wishlist.findOne({ user: req.user._id })) ||
      new Wishlist({ user: req.user._id, products: [] });
    const candidateIds = [
      ...new Set([...wl.products.map(String), ...requestedIds]),
    ];
    const products = await Product.find({
      _id: { $in: candidateIds },
      status: "Active",
    }).select("_id");
    wl.products = products.map((product) => product._id);
    await wl.save();

    return res.json({ ids: wl.products.map(String) });
  } catch (error) {
    console.error("Failed to merge wishlist:", error);
    res.status(500).json({ message: "Failed to merge wishlist" });
  }
};