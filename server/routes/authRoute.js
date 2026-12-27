import express from 'express';
import passport from 'passport';
import rateLimit from 'express-rate-limit';
import { createUser,logout, loginUser ,forgotPassword,resetPassword, SocialLogin, refreshAccessToken} from '../controller/authController.js';
import { ForgotPassword, loginAdmin, logoutAdmin, refreshAdminAccessToken, ResetPassword } from '../controller/adminController.js';

const authRouter = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: 'Too many requests. Please try again after 15 minutes.',
  ipv6Subnet: 56,
});

authRouter.post('/user/register', createUser);
authRouter.post('/user/login', limiter, loginUser);
authRouter.post('/user/refresh', refreshAccessToken);
authRouter.post('/user/logout', logout);
authRouter.post("/user/forgot-password", limiter, forgotPassword);
authRouter.post(
  "/user/reset-password/:token",
  resetPassword
);

// Firebase-routing
authRouter.post('/user/google-login',SocialLogin)
authRouter.post('/user/facebook-login',SocialLogin)
authRouter.post('/user/github-login',SocialLogin)
authRouter.post('/user/social-login',SocialLogin)

// ========================




// ====adminRoute================
authRouter.post('/admin/login', limiter, loginAdmin);
authRouter.post('/admin/refresh', refreshAdminAccessToken);
authRouter.post('/admin/logout', logoutAdmin);
authRouter.post('/admin/forgot-password', limiter, ForgotPassword)
authRouter.post("/admin/reset-password", ResetPassword);

export default authRouter;