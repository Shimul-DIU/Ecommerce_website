import dotenv from 'dotenv';
dotenv.config();
import cookieParser from 'cookie-parser';
import express from 'express';

import cors from 'cors';
import passport from 'passport';
import dns from 'dns';
dns.setDefaultResultOrder('ipv4first');
import './config/passport/userJwtStrategy.js';
import './config/passport/adminJwtStrategy.js';

import userRouter from './routes/userRoute.js';
import adminRouter from './routes/adminRoute.js';
import productRouter from './routes/product.route.js';
import orderRouter from './routes/orderRoute/clientOrderRoute.js';
import authRouter from './routes/authRoute.js';
import reviewRouter from './routes/reviewRouter.js';
import wishlistRouter from './routes/wishlist.route.js';
import supportRouter from './routes/supportRoute.js';
import newsletterRouter from './routes/newsletterRoute.js';
import couponRouter from './routes/couponRoute.js';
import bannerRouter from './routes/bannerRoute.js';

const app = express();

app.set('trust proxy', 1);

app.use(cookieParser())
app.use(
  cors({
    origin: ["http://localhost:5173", process.env.CLIENT_URL],
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

app.use(passport.initialize());

/* ================= ROUTES ================= */
app.get('/', (req, res) => {
  res.json({ message: 'wellcome to the server' });
});

app.use('/api/user', userRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/products', productRouter);
app.use('/api/orders', orderRouter);


app.use("/api/reviews", reviewRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/support', supportRouter);
app.use('/api/newsletter', newsletterRouter);
app.use('/api/coupons', couponRouter);
app.use('/api/banners', bannerRouter);

export default app;