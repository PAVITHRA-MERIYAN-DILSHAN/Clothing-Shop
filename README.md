# PMClothing - clothing shop

- `backend/` : Node + Express + TypeScript + MySQL
- `mobile/`  : Expo (React Native, expo-router). English / Sinhala / Tamil, light and dark mode.

## 1. Backend
```
cd backend
npm install
cp .env.example .env      # fill DB, Mailtrap, PayHere values
npm run db:init           # creates tables, and upgrades an older database safely
npm run seed              # sample data
npm run dev
```
Seed accounts: `admin@PMClothing.lk / Admin@123`, `staff@PMClothing.lk / Staff@123`. Coupons: `WELCOME10` (10% over 3000), `SAVE500` (LKR 500 over 5000).
Needs Node 18 or newer.

PayHere `notify_url` must be public while developing:
```
ngrok http 4000          # put the https URL in PUBLIC_URL (backend/.env) and add the domain in PayHere sandbox
```

## 2. Mobile
```
cd mobile
npm install
npx expo install --fix    # aligns versions with your Expo SDK
cp .env.example .env      # EXPO_PUBLIC_API_URL=http://<PC LAN IP>:4000/api
npx expo start
```

## Features
Customer: home, search + filters, product page with stock per size/colour, reviews with photo (after delivery),
watchlist (price drop alert), history, cart, checkout with district delivery fee and coupon, PayHere,
order tracking timeline, cancel order, invoice PDF, forgot password, notifications (in-app + push), language and theme.

Admin: dashboard, orders (ship, deliver, cancel, refund), customers, monthly sales report, CSV export (orders, customers),
coupons, categories, products with per-variant stock, staff accounts.
Staff: orders only (view, ship, deliver, cancel). No products, reports, refunds.

## Emails (Mailtrap)
Signup code, password reset code, order confirmation (items, discount, delivery, total), shipped, delivered, cancelled, refunded.

## Push notifications
Notifications are always saved in the app (bell on the home screen). Real push needs a phone and a development build
(`npx expo run:android` or EAS). Expo Go on Android does not support push since SDK 53. Add your EAS project id in
`app.json` under `extra.eas.projectId` when you build with EAS.

## Refunds
Cancelling a paid order puts the stock back and marks the refund as pending. In the order screen the admin can
- press "Refund via PayHere" (needs `PAYHERE_APP_ID` and `PAYHERE_APP_SECRET` from a PayHere Business App), or
- refund in the PayHere dashboard and press "Mark as refunded".
Test the API refund in the PayHere sandbox first.

## Delivery fee
Western province (Colombo, Gampaha, Kalutara) `FEE_WESTERN`, other districts `FEE_OTHER`, free when the order
(after discount) is `FREE_DELIVERY_OVER` or more. All in `backend/.env`.

## API summary
| Area | Endpoints |
|---|---|
| Auth | POST /auth/signup, /verify, /resend, /login, /forgot, /reset; GET/PUT /auth/me; PUT /auth/me/password; PUT/DELETE /auth/push-token |
| Products | GET /products, GET /products/:id, POST/PUT/DELETE (admin), /products/categories |
| Reviews | GET/POST /reviews/product/:id, DELETE /reviews/:id |
| Watchlist, History | GET /watchlist, POST /watchlist/toggle/:id, GET/DELETE /history |
| Orders | GET /orders/delivery-info, POST /orders/quote, POST /orders, GET /orders, POST /orders/:id/cancel, GET /orders/:id/invoice-link |
| Payments | GET /payments/checkout/:orderId (WebView), POST /payments/notify (PayHere) |
| Notifications | GET /notifications, GET /notifications/unread, PUT /notifications/read-all, PUT /notifications/:id/read |
| Admin | /admin/stats, /admin/orders (+ status, cancel, refund, resend-email, invoice-link), /admin/customers, /admin/reports/monthly, /admin/reports/link, /admin/coupons, /admin/staff |
| Files | GET /files/invoice/:id?t= , GET /files/csv/:type?t= (short lived links) |

## Roles (who sees what)
| | Customer | Staff | Admin |
|---|---|---|---|
| App opens on | Shop tabs | Admin tabs (Dashboard, Orders, Products, Add product, Account) | Admin tabs |
| Shopping, cart, own orders | yes | no | no |
| Dashboard, customers, reports, coupons, categories | no | yes | yes |
| Add and edit products | no | yes | yes |
| Orders: ship, deliver, cancel | no | yes | yes |
| Delete products, refund via PayHere, manage staff accounts | no | no | yes |

- The role is read from the `users.role` column on every request, so changing it in the database works at once.
- To make someone admin: `UPDATE users SET role = 'admin' WHERE email = '...';` then reopen the app.
- To let staff also delete products or refund, change `adminOnly` to `staffOnly` on that route
  (`backend/src/routes/products.ts`, `backend/src/routes/admin.ts`).
- Never put real passwords or keys in `.env.example`. Keep them in `.env` only.
