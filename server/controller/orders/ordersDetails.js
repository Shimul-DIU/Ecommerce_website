import Order from "../../model/order/order.js";

const ordersDetails = async (req, res) => {
  try {

    const orders = await Order.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({ orders });

  } catch (error) {
    console.error("Failed to fetch user orders:", error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

export default ordersDetails;