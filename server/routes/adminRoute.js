import express from 'express';
import rateLimit from 'express-rate-limit';
import passport from 'passport';
import { ResetPassword, ForgotPassword, loginAdmin } from '../controller/adminController.js';
import {
  deleteProduct,
  getAdminProduct,
  getAdminProducts,
  productController,
  updateProduct,
} from '../controller/productController.js';
import {
  getAdminOrders,
  updateOrderStatus,
} from '../controller/orderController.js';
import { getAdminDashboardSummary } from '../controller/dashboardController.js';
import {
  getAdminCustomers,
  updateCustomerBlockStatus,
} from '../controller/userController.js';
import { deleteReview, getAdminReviews } from '../controller/reviewController.js';
import { bannerUpload, upload } from '../middleware/upload.js';
import {
  createCoupon,
  deleteCoupon,
  getAdminCoupons,
  updateCoupon,
} from '../controller/couponController.js';
import {
  createBanner,
  deleteBanner,
  getAdminBanners,
  updateBanner,
} from '../controller/bannerController.js';
import mongoose from 'mongoose';
import ChatMessage from '../model/chatMessage.js';

const adminRouter = express.Router();
const adminAuth = passport.authenticate('admin-jwt', { session: false });

adminRouter.get('/support/conversations', adminAuth, async (req, res) => {
  try {
    const conversations = await ChatMessage.aggregate([
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$userId',
          lastMessage: { $first: '$$ROOT' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: '$customer' },
      {
        $project: {
          userId: '$_id',
          name: '$customer.fullname',
          email: '$customer.email',
          lastMessage: {
            text: '$lastMessage.text',
            senderRole: '$lastMessage.senderRole',
            createdAt: '$lastMessage.createdAt',
          },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
    ]);
    return res.json({ conversations });
  } catch (error) {
    console.error('Load support conversations error:', error);
    return res.status(500).json({ message: 'Could not load support conversations.' });
  }
});

adminRouter.get('/support/conversations/:userId/messages', adminAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: 'Invalid customer ID.' });
    }
    const messages = await ChatMessage.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error('Load support conversation error:', error);
    return res.status(500).json({ message: 'Could not load this conversation.' });
  }
});

const uploadProductImage = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        error: { image: error.message || "Image upload failed" },
      });
    }

    next();
  });
};

const uploadBannerImage = (req, res, next) => {
  bannerUpload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Banner image upload failed.",
      });
    }
    next();
  });
};

// rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  ipv6Subnet: 56,
});

// admin login route

// admin dashboard (protected route)
adminRouter.get('/dashboard/summary', adminAuth, getAdminDashboardSummary);
adminRouter.get(
  '/dashboard',
  passport.authenticate('admin-jwt', { session: false }),
  (req, res) => {
    res.json({
      success: true,
      message: 'Welcome Admin Dashboard',
    });
  }
);

adminRouter.get(
  '/orders',
  passport.authenticate('admin-jwt', { session: false }),
  getAdminOrders
);
adminRouter.patch(
  '/orders/:orderId/status',
  passport.authenticate('admin-jwt', { session: false }),
  updateOrderStatus
);
adminRouter.get('/customers', adminAuth, getAdminCustomers);
adminRouter.patch(
  '/customers/:customerId/status',
  adminAuth,
  updateCustomerBlockStatus
);
adminRouter.get('/reviews', adminAuth, getAdminReviews);
adminRouter.delete('/reviews/:reviewId', adminAuth, deleteReview);
adminRouter.get('/coupons', adminAuth, getAdminCoupons);
adminRouter.post('/coupons', adminAuth, createCoupon);
adminRouter.patch('/coupons/:couponId', adminAuth, updateCoupon);
adminRouter.delete('/coupons/:couponId', adminAuth, deleteCoupon);
adminRouter.get('/banners', adminAuth, getAdminBanners);
adminRouter.post('/banners', adminAuth, uploadBannerImage, createBanner);
adminRouter.patch('/banners/:bannerId', adminAuth, uploadBannerImage, updateBanner);
adminRouter.delete('/banners/:bannerId', adminAuth, deleteBanner);

adminRouter.get('/products/:productId', adminAuth, getAdminProduct);
adminRouter.get('/products', adminAuth, getAdminProducts);
adminRouter.patch(
  '/products/:productId',
  adminAuth,
  uploadProductImage,
  updateProduct
);
adminRouter.delete('/products/:productId', adminAuth, deleteProduct);
adminRouter.post('/add-product', adminAuth, uploadProductImage, productController);


export default adminRouter;