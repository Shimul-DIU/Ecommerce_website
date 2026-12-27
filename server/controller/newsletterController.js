import NewsletterSubscriber from "../model/newsletterSubscriber.js";

export const subscribeToNewsletter = async (req, res) => {
  const email =
    typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: "Please provide a valid email address." });
  }

  try {
    await NewsletterSubscriber.updateOne(
      { email },
      { $setOnInsert: { email } },
      { upsert: true, runValidators: true }
    );
    return res.status(200).json({
      success: true,
      message: "You are subscribed to store updates.",
    });
  } catch (error) {
    console.error("Newsletter subscription failed:", error);
    return res.status(500).json({
      message: "Could not subscribe right now. Please try again.",
    });
  }
};
