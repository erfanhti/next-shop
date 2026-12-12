# BUSINESS-RULES.md — Next Shop Business Rules

This document records the current behavior of the application and serves as a decision-making reference for future changes. These rules are extracted from the existing implementation; whenever the code changes, this document must be updated as well.

## 1. Identity and Access

- New passwords used during signup, password change, and password reset must be at least 8 characters and contain at least one English letter and one number. Signup, password change, and password reset also require password confirmation.
- Cart, checkout, wallet, address, wishlist, and review operations require an authenticated user.
- User dashboard pages require authentication; unauthenticated users are redirected to `/signin`.
- Panel operations are restricted to users with the `ADMIN` role. Admin authorization must be checked through `requireAdmin`.
- A user may cancel only their own orders. An admin may cancel any order within the allowed statuses.
- The public order-tracking flow uses the order number and must not expose sensitive order information.
- Signup requests are limited to 5 per client IP per 15 minutes. Password-reset requests are limited to 5 per IP per 15 minutes and 3 per normalized email per hour. These limits use Upstash Redis and fail closed when Redis is unavailable.
- Signup request bodies are capped at 16 KiB, including streamed bodies without a trustworthy `Content-Length` header.
- Server-only financial and order-fulfillment helpers live in `src/services/`; exported Server Actions must enforce authorization and validate all untrusted arguments themselves.
- Production IP-based controls use `x-real-ip`. Do not use a client-supplied forwarded-IP value as the production identity.

Sources: [`proxy.ts`](../src/proxy.ts), [`dashboard/layout.tsx`](../src/app/dashboard/layout.tsx), [`requireAdminFn.ts`](../src/utils/requireAdminFn.ts), [`orderActions.ts`](../src/actions/orderActions.ts)

## 2. Products, Pricing, and Cart

- Product comments are visible immediately after submission. Each user has one current rating per product; changing the score updates that rating. Users may submit any number of comments independently of their rating. Product rating totals and averages use unique user ratings, not comments. An administrator reply is public and is displayed below the matching comment. Deleting a comment does not delete its author's rating. Replying notifies the comment author and links to that comment; new-comment notifications link administrators to that comment in `/panel/reviews`.

- Products may be active or inactive, and stock must never become negative.
- The final product price is calculated from the base price and an active product discount. Product discounts must be between 0% and 100%.
- A product discount with no end date is permanent. A timed discount is active only while its saved end date is in the future; expired discounts no longer affect displayed prices, cart totals, checkout totals, or new order snapshots.
- Admins can set timed discounts for 12 hours, 24 hours, 48 hours, or 7 days. Editing a product without changing its selected duration preserves the original duration and restarts it only when the product is saved.
- Adding a product to the cart increases the quantity of that product by one. Decreasing an item at quantity one removes it from the cart.
- Each user has one unique cart.
- Final stock validation happens during checkout. Product availability when an item is added to the cart does not guarantee availability at checkout.
- Product name, price, and quantity are stored in the order so that historical orders do not depend on later product changes.

Sources: [`Product.ts`](../src/models/Product.ts), [`productPricing.ts`](../src/utils/productPricing.ts), [`Cart.ts`](../src/models/Cart.ts), [`cartActions.ts`](../src/actions/cartActions.ts), [`orderActions.ts`](../src/actions/orderActions.ts)

## 3. Checkout and Amount Calculation

- Checkout requires a non-empty cart, an address belonging to the current user, a valid shipping method, and either `card` or `wallet` as the payment method.
- The order total is calculated as: `total = product subtotal + shipping cost - coupon discount`.
- The coupon discount is calculated from the coupon percentage and product subtotal, then rounded. Shipping cost is not included in the coupon percentage calculation.
- The shipping method and its price are loaded from the database; the price submitted by the form is not trusted.
- A new order starts with shipping status `pending` and payment status `pending`.
- Gateway orders have a 30-minute payment deadline from creation.
- Failed gateway orders remain retryable until their payment deadline, then are archived from the customer's order list. Their database records are retained so late successful callbacks can be reconciled.
- For wallet payments, the balance is checked before the payment flow begins; the actual deduction uses an atomic `balance >= amount` condition.

Sources: [`orderActions.ts`](../src/actions/orderActions.ts), [`validation.ts`](../src/lib/validation.ts)

## 4. Gateway Payments

- Gateway payments use Zarinpal. An order is not considered paid until a valid gateway callback is verified.
- The callback must validate the order ID, authority, `OK` status, payment deadline, and successful verification by Zarinpal.
- To prevent duplicate processing, the order is first claimed with `verifying` status and then finalized as `paid` inside a transaction.
- After successful payment, product stock is reduced, sales history is recorded, coupon usage is incremented, and the user's cart is deleted.
- If the payment is financially successful but order fulfillment fails, the order is set to `needs_review` rather than silently losing the payment.
- A repeated callback for an already-paid order must not reduce stock or consume the coupon again.
- If an order was cancelled before the callback but the gateway later reports a successful payment, the payment is not fulfilled automatically; the order is marked `needs_review`.
- A definitive non-success gateway callback marks the matching pending order as failed and cancelled, and releases its checkout lock. Ambiguous verification or connection failures leave the payment pending for later reconciliation.
- If the gateway explicitly rejects a payment request, the newly created pending order may be removed. If the request outcome is ambiguous, the order is retained without an authority so a later attempt can reuse it and a callback can still be reconciled.

Sources: [`payment/verify/route.ts`](../src/app/api/payment/verify/route.ts), [`orderActions.ts`](../src/actions/orderActions.ts), [`orderFulfillmentService.ts`](../src/services/orderFulfillmentService.ts), [`zarinpal.ts`](../src/utils/zarinpal.ts)

## 5. Wallet Payments

- Wallet payment is immediate and final. Balance deduction, marking the order paid, reducing stock, consuming the coupon, and deleting the cart are performed in one transactional operation.
- Every balance increase or decrease must go through `increaseWalletBalance` or `decreaseWalletBalance`; `Wallet.balance` must not be assigned directly.
- Every balance mutation must create a `WalletTransaction` containing its type, amount, resulting balance, and `completed` status.
- Transaction types are charge, payment, refund, admin add, and admin deduct.
- Wallet deductions fail when the balance is insufficient; negative balances are not allowed.
- A wallet charge creates a pending transaction with a 30-minute expiration. After a successful callback, the transaction becomes completed and the amount is added to the wallet transactionally.
- A wallet-charge callback must validate the transaction ID, authority, and amount through Zarinpal. A completed transaction must never be charged again.

Sources: [`walletActions.ts`](../src/actions/walletActions.ts), [`walletService.ts`](../src/services/walletService.ts), [`wallet/verify/route.ts`](../src/app/api/wallet/verify/route.ts), [`Wallet.ts`](../src/models/Wallet.ts), [`WalletTransaction.ts`](../src/models/WalletTransaction.ts)

## 6. Discount Coupons

- Coupon codes are trimmed and converted to uppercase before validation.
- A coupon is valid only when active, unexpired, and below its usage limit.
- If a submitted coupon is invalid or expired at checkout, order creation stops and returns the validation message; the coupon is not silently omitted from the total.
- `maxUse = null` means unlimited usage. Otherwise, `used` must remain below `maxUse`.
- Initial coupon validation only calculates the discount for checkout. `used` is incremented only after payment is confirmed.
- Coupon usage is incremented with a concurrent-safe condition so two orders cannot consume the last available usage simultaneously.
- If payment succeeds but the coupon cannot be consumed, the order is set to `needs_review`.
- When a paid order is cancelled, coupon usage is decremented by one, only when `used > 0`.

Sources: [`couponActions.ts`](../src/actions/couponActions.ts), [`Coupon.ts`](../src/models/Coupon.ts), [`orderActions.ts`](../src/actions/orderActions.ts)

## 7. Stock, Sales, and Order Cancellation

- Stock reduction and `totalSold` increment happen only after payment is confirmed. Creating a gateway order alone must not reduce stock.
- Each stock reduction requires sufficient stock and records a sales-history entry for the order.
- A user may cancel only `pending` orders.
- An admin may cancel `pending`, `confirmed`, or `processing` orders. Shipped and delivered orders cannot be cancelled.
- Cancellation is allowed only when payment status is `pending` or `paid`.
- Cancelling an unpaid order does not restore stock or coupon usage.
- Cancelling a paid order transactionally sets the order to `cancelled` and payment status to `refunded`, restores stock and `totalSold`, removes sales history, returns the full order amount to the user's wallet, and decrements coupon usage.
- Refunds for card payments are currently credited to the internal wallet; a direct gateway refund is not implemented.
- A cancellation reason is required. The `other` reason also requires a description.
- Cancellation is recorded in `statusHistory`, including whether it was performed by the user or an admin.

Source: [`orderActions.ts`](../src/actions/orderActions.ts)

## 8. Order Status and History

Order shipping statuses are:

`pending → confirmed → processing → shipped → delivered`

- The admin status-update action cannot set `cancelled`; cancellation uses a separate flow.
- The current implementation does not enforce forward-only transitions and allows moving back to an earlier status.
- When moving backwards, history entries for later stages are removed.
- A repeated status does not create a duplicate history entry.
- Shipping-status changes do not change payment status.

Sources: [`orderActions.ts`](../src/actions/orderActions.ts), [`Order.ts`](../src/models/Order.ts)

## 9. Addresses

- Addresses are embedded in the user document, and each address has its own identifier.
- The user's first address is automatically marked as default.
- Setting one address as default clears the default flag from all other addresses.
- Deleting the default address makes the first remaining address the default.
- At checkout, the address is stored as an order snapshot; later user-address changes must not modify historical orders.

Sources: [`User.ts`](../src/models/User.ts), [`profileActions.ts`](../src/actions/profileActions.ts), [`orderActions.ts`](../src/actions/orderActions.ts)

## 10. Product Reviews and Ratings

- Reviews may be submitted only by authenticated users, and the submitted `userId` must match the current session.
- Ratings must be integers from 1 to 5. Review text is limited to 500 characters.
- Each user may submit only one review per product; this is enforced by a database unique index.
- After a rating is created or updated, the product's vote count and average rating are recalculated from unique product ratings and stored. The average is rounded to one decimal place.
- The current implementation does not require a previous purchase before submitting a review.

Sources: [`reviewActions.ts`](../src/actions/reviewActions.ts), [`Review.ts`](../src/models/Review.ts)

## 11. Data Integrity

- Related multi-step operations involving money, orders, stock, and coupons must use `runTransaction`.
- If MongoDB is standalone and does not support replica-set transactions, the transaction helper falls back to running without a session. Operations must therefore remain as idempotent and claim-safe as possible.
- Payment callbacks must be safe to retry and must not repeat stock reduction, coupon consumption, or wallet charging.
- Any change to amount, stock, coupon usage, or payment status must be accompanied by the corresponding history or transaction record.

Sources: [`dbTransaction.ts`](../src/utils/dbTransaction.ts), [`orderActions.ts`](../src/actions/orderActions.ts), [`payment/verify/route.ts`](../src/app/api/payment/verify/route.ts), [`wallet/verify/route.ts`](../src/app/api/wallet/verify/route.ts)

## 12. Notifications

- Notifications are private to their recipient. Regular users can read their ticket and order notifications, including successful payment confirmations; order creation and new-review notifications are reserved for administrators.
- Administrators access their notification list from the panel. It includes operational notifications such as new orders, payments, reviews, and tickets.
- Marking one notification or all notifications as read only changes notifications visible to the current user. Repeating a mark-read request does not change the original read timestamp.
- Notification lists use a stable cursor so new notifications do not shift older entries between loads. The bell's unread count is refreshed from the database after read actions, new realtime events, and stream reconnections.
- Notification delivery is a side effect of the primary business operation. Failure to save or publish a notification must not make an already-completed order, ticket, or review action appear to fail.

Sources: [`notificationActions.ts`](../src/actions/notificationActions.ts), [`Notification.ts`](../src/models/Notification.ts), [`createNotification.ts`](../src/utils/createNotification.ts), [`NotificationBell.tsx`](../src/components/modules/notifications/NotificationBell.tsx)
