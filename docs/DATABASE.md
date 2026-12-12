# Next Shop Database Guide

This document describes the MongoDB and Mongoose implementation currently used by Next Shop. It is a guide for working with the existing models, relations, query patterns, and consistency boundaries.

## Connection Management

`src/utils/connectDB.ts` owns the application connection setup.

- It reuses the existing Mongoose connection when `mongoose.connections[0].readyState` is truthy.
- It configures `strictQuery` and connects through `process.env.MONGO_LOCAL`.
- It pre-registers the `Category`, `Cart`, and `Product` schemas before queries that may populate them. This prevents Mongoose's `schema hasn't been registered` error during hot reloads and populate operations.
- Pages and Server Actions should call `await connectDB()` before querying. The helper is safe to call repeatedly.
- Application code should not close the shared connection after an individual request.

## Model Inventory

All models live in `src/models`. Models use the `models.X || model<T>(...)` pattern to avoid recompilation errors during Next.js development.

| Model               | Collection model name | Main responsibility                                                                |
| ------------------- | --------------------- | ---------------------------------------------------------------------------------- |
| `User_Shop`         | `User_Shop`           | Account identity, role, credentials, password-reset fields, and embedded addresses |
| `Product`           | `Product`             | Catalog product, pricing, stock, ratings, and sales history                        |
| `Category`          | `Category`            | Product categories and unique slugs                                                |
| `Cart`              | `Cart`                | One shopping cart per user and its product quantities                              |
| `Order`             | `Order`               | Order snapshot, shipping status, payment state, and cancellation data              |
| `Coupon`            | `Coupon`              | Percentage discount, activation, expiration, and usage limits                      |
| `Review`            | `Review`              | Product comments and public administrator replies                                  |
| `ProductRating`     | `ProductRating`       | One current rating per user and product                                            |
| `ShippingMethod`    | `ShippingMethod`      | Shipping key, Persian label, and price                                             |
| `Wallet`            | `Wallet`              | Current balance, one wallet per user                                               |
| `WalletTransaction` | `WalletTransaction`   | Auditable wallet charges, payments, refunds, and admin adjustments                 |
| `Wishlist`          | `Wishlist`            | One user's saved product IDs                                                       |

## Relations

Relations are represented with ObjectId references unless noted as embedded data.

```text
User_Shop
├── addresses[]                 embedded subdocuments
├── Cart.userId                 → User_Shop
├── Order.userId                → User_Shop
├── Product.userId              → User_Shop (creator/owner)
├── Review.user                 → User_Shop
├── Wallet.userId               → User_Shop
├── WalletTransaction.userId    → User_Shop
└── Wishlist.userId             → User_Shop

Category
└── Product.category            → Category

Product
├── Cart.items[].productId      → Product
├── Order.products[].productId  → Product
├── Review.product              → Product
├── Wishlist.products[]         → Product
└── Product.salesHistory[].orderId → Order

Order
└── WalletTransaction.orderId   → Order
```

An order stores a snapshot of product name, price, quantity, image, shipping address, shipping method, discount, and totals. Historical order display must use this snapshot rather than recalculating from the current product or user records.

## User and Address Data

`User_Shop` stores the account's name, email, password hash, role, and embedded `addresses[]`.

- The Mongoose model name is `User_Shop`, not `User`.
- Email is unique.
- Reset-password token and expiry are `select: false` fields.
- Each embedded address has its own `_id`, title, province, city, full address, postal code, phone number, and `isDefault` flag.
- Address actions enforce the default-address rules: the first address becomes default, setting one clears the others, and deleting the default promotes the first remaining address.

## Catalog Models

### Product

Product fields include name, description, base price, discount percentage, optional discount end time and selected duration, category, brand, specifications, images, stock, SKU, active state, review statistics, total sold, and sales history.

- `name` and `sku` are unique.
- `stock` has a minimum of zero.
- `discount` is constrained to 0–100.
- `rating` is constrained to 0–5.
- `finalPrice` and `savedAmount` are virtuals, not stored fields.
- Virtuals are included in `toJSON` and `toObject`.
- `salesHistory[]` stores the order ID, quantity, and sale timestamp for fulfilled items.

The final product price uses the discount only while it is active. A missing end date means a permanent discount; timed discounts expire at `discountEndsAt`.

The discounted product price is calculated as:

```text
finalPrice = price - (price × discount / 100)
```

### Category

Category names and slugs are unique. Slugs are normalized to lowercase by the model/action layer.

### ShippingMethod

`value` is the unique internal key used in orders and forms. `label` is the Persian display label. `price` is stored in the database and must be read from the selected shipping-method record during checkout.

## Cart and Wishlist

### Cart

The `Cart` model has a unique `userId` and an `items[]` array. Each item contains a referenced `productId` and a quantity with a minimum of one.

Cart mutations increment, decrement, or pull items. They do not perform the final stock reservation. Stock is checked and atomically reduced only after payment is confirmed.

### Wishlist

The `Wishlist` model has one document per user and stores an array of product ObjectIds. Wishlist mutations should preserve the one-document-per-user invariant.

## Order Model

`Order` stores:

- a unique `orderNumber` and the owning `userId`;
- product snapshots with product ID, name, price, quantity, and image;
- `subtotal`, `discountAmount`, `shippingCost`, `taxAmount`, and `totalPrice`;
- a shipping-address snapshot and shipping-method key;
- shipping `status` and `statusHistory[]`;
- `paymentMethod`: `card` or `wallet`;
- `paymentStatus`: `pending`, `verifying`, `paid`, `failed`, `refunded`, or `needs_review`;
- gateway authority and reference ID;
- a 30-minute payment-expiration timestamp for pending gateway orders;
- coupon code, notes, cancellation reason/description, cancelling role, and timestamps.

Shipping statuses are `pending`, `confirmed`, `processing`, `shipped`, `delivered`, and `cancelled`. Cancellation is handled separately from the admin status-update action.

Indexes currently defined by the model:

```text
{ userId: 1, createdAt: -1 }
{ orderNumber: 1 }
{ status: 1 }
```

## Coupons

Coupons contain an uppercase unique `code`, a percentage from 1 to 100, an optional `maxUse`, a `used` counter, an optional expiry date, and an `isActive` flag.

- `maxUse: null` means unlimited usage.
- Validation checks active state, expiry, and usage capacity.
- The usage counter is not incremented during initial checkout validation.
- Consumption is performed after payment confirmation with a conditional update that checks capacity again.
- Cancellation of a paid order decrements usage when possible.

## Reviews

Reviews reference one product and one user, contain an optional comment and a rating snapshot, and use timestamps. A user may create any number of comments for the same product. `ProductRating` separately stores the user's current rating, with a unique `{ product: 1, user: 1 }` index; submitting another score updates that record. Product rating statistics aggregate `ProductRating` documents and write the vote count and average to `Product.numReviews` and `Product.rating`. Administrator replies are stored on a comment and shown publicly below it. Run `npm run migrate:reviews` once after deploying this split to migrate the latest existing score per user/product and replace the old review index.

## Wallet and Wallet Transactions

`Wallet` has a unique `userId` and a non-negative `balance`. `WalletTransaction` records:

- `userId`;
- type: `charge`, `payment`, `refund`, `admin_add`, or `admin_deduct`;
- amount and `balanceAfter`;
- status: `pending`, `completed`, or `failed`;
- description;
- optional order, authority, reference ID, admin ID, and expiration.

Wallet balance must not be assigned directly from actions or UI code. The authorized Server Action layer delegates mutations to the server-only `src/services/walletService.ts`; internal callers must use this service rather than exposing the mutation as a public Server Action.

- Increases use `$inc` with `findOneAndUpdate` and create a matching transaction.
- Decreases use an atomic `{ balance: { $gte: amount } }` condition and fail when funds are insufficient.
- Wallet transaction creation uses the session when one is provided.
- Session-aware `create` calls use the array form: `Model.create([document], { session })`.

`completeWalletChargeTransaction` finalizes a pending charge only when the transaction ID, owner, authority, pending status, and recorded amount match the callback. The gateway callback verifies using the persisted transaction amount; never accept a client-supplied amount as the source of truth.

Order stock and coupon fulfillment is implemented in the server-only `src/services/orderFulfillmentService.ts`. It is invoked only from validated, claimed payment flows. It is not a public Server Action and must not be callable independently of a verified paid order.

## Transactions and Consistency

`src/utils/dbTransaction.ts` provides two helpers:

### `runTransaction`

Starts a Mongoose session and executes `session.withTransaction`. It is used when the operation requires a real transaction, such as the current order payment and cancellation flows.

### `runWithOptionalTransaction`

Attempts a transaction and falls back to invoking the callback without a session when MongoDB reports that transactions or retryable writes are unsupported by a standalone deployment. The support result is cached in `transactionsSupported`.

The fallback does not provide all-or-nothing guarantees across collections. Atomic conditional updates and idempotent claim states remain essential.

Use a transaction for related writes such as:

- wallet deduction plus order payment;
- payment finalization plus stock and coupon fulfillment;
- cancellation plus stock restoration, refund, and coupon restoration;
- wallet-payment callback claim plus balance increase.

## Payment and Stock Atomicity

Stock and coupon usage must change only after payment is confirmed:

- Wallet payment: `createOrder` performs deduction, payment finalization, stock update, coupon consumption, and cart deletion together.
- Gateway payment: `api/payment/verify/route.ts` verifies Zarinpal, claims the order as `verifying`, then finalizes fulfillment.

Gateway order creation must not reduce stock because the customer may abandon or fail payment. `applyStockAndCoupon` uses a conditional stock update with `$gte`; if any item cannot be fulfilled, the operation fails and the order is moved to `needs_review` where appropriate.

When a paid order is cancelled, stock and sales totals are restored and the related sales-history entries are removed. The cancellation flow also credits the refund to the user's wallet.

## Serialization and Client Boundaries

Never pass a raw Mongoose document, ObjectId, Date, populated document, or aggregate result to a Client Component. Serialize it at the server boundary:

```ts
const serialize = (data: unknown) => JSON.parse(JSON.stringify(data));
```

Client types must describe the serialized shape. In particular, model `Date` fields become ISO strings and ObjectIds become strings.

## Query Rules and Patterns

### Authentication and authorization

Authenticate before user-scoped queries and authorize admin queries with `requireAdmin()`. Do not trust a user ID supplied by the browser when it can be derived from the session.

### Regex input

Any user-provided value used in a MongoDB `$regex` query must pass through `escapeRegex` from `src/utils/sanitizeRegex.ts`:

```ts
const searchRegex = {
  $regex: escapeRegex(input.trim()),
  $options: "i",
};
```

### Pagination

Use the existing fixed limits unless the feature explicitly defines another one:

- 8 for coupon and category lists;
- 10 for products, users, and orders;
- 15 for the storefront filter page.

The standard calculation is `skip = (page - 1) * limit`.

### Aggregations

Admin dashboard charts use `Order.aggregate` with grouping and `$dateToString` in the `Asia/Tehran` timezone. Storefront filter counts are calculated against the base query with the relevant filter removed, allowing the UI to display counts for alternative combinations.

## Adding or Changing a Model

1. Define or update the TypeScript interface without extending `Document`.
2. Define schema validation, defaults, indexes, and references in the model file.
3. Export the model through the existing `models.X || model<T>(...)` pattern.
4. Ensure populated models are imported or pre-registered before use.
5. Update the owning Server Action and validation schema.
6. Add serialization whenever the result crosses into a Client Component.
7. Update this document and `BUSINESS-RULES.md` when the change affects relationships, consistency, payment, stock, or other domain behavior.
