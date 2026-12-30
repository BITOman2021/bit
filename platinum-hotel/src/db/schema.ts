import { sql } from "drizzle-orm";
import { pgTable, uuid, text, integer, bigint, boolean, timestamp, date, jsonb, uniqueIndex, index, primaryKey, check, doublePrecision, type AnyPgColumn } from "drizzle-orm/pg-core";

/** All money is stored as integer baisa (1 OMR = 1000 baisa). */
const money = (n: string) => bigint(n, { mode: "number" });
const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (n: string) => timestamp(n, { withTimezone: true });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () => ts("updated_at").notNull().defaultNow().$onUpdate(() => new Date());

/* ───────────── property & configuration ───────────── */
export const properties = pgTable("properties", {
  id: id(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(),
  addressAr: text("address_ar"), addressEn: text("address_en"),
  phone: text("phone"), whatsapp: text("whatsapp"), email: text("email"),
  latitude: doublePrecision("latitude"), longitude: doublePrecision("longitude"),
  crNumber: text("cr_number"), vatNumber: text("vat_number"),
  checkInTime: text("check_in_time"), checkOutTime: text("check_out_time"),
  currency: text("currency").notNull().default("OMR"),
  targetUnits: integer("target_units").notNull().default(90),
  businessDate: date("business_date").notNull(),
  onlineBookingEnabled: boolean("online_booking_enabled").notNull().default(false),
  setupCompletedAt: ts("setup_completed_at"), updatedAt: updatedAt(),
});
export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(), value: jsonb("value").notNull(), updatedBy: uuid("updated_by"), updatedAt: updatedAt(),
});
export const counters = pgTable("counters", { key: text("key").primaryKey(), value: integer("value").notNull().default(0) });

export const departments = pgTable("departments", {
  code: text("code").primaryKey(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(),
  revenueCategory: text("revenue_category").notNull(),
  /** maximum people at the same time; null = not limited / not configured */
  capacity: integer("capacity"), openTime: text("open_time"), closeTime: text("close_time"),
  descriptionAr: text("description_ar"), descriptionEn: text("description_en"),
  active: boolean("active").notNull().default(true), sort: integer("sort").notNull().default(0),
});

/* ───────────── staff, roles, sessions ───────────── */
export const roles = pgTable("roles", {
  id: id(), code: text("code").notNull().unique(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(),
  system: boolean("system").notNull().default(false),
});
export const permissions = pgTable("permissions", {
  code: text("code").primaryKey(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(), group: text("group").notNull(),
});
export const rolePermissions = pgTable("role_permissions", {
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  permission: text("permission").notNull().references(() => permissions.code, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.roleId, t.permission] })]);
export const employees = pgTable("employees", {
  id: id(), name: text("name").notNull(), email: text("email").notNull().unique(), phone: text("phone"),
  position: text("position"), roleId: uuid("role_id").notNull().references(() => roles.id),
  passwordHash: text("password_hash"), mustChangePassword: boolean("must_change_password").notNull().default(false),
  active: boolean("active").notNull().default(true), hiredOn: date("hired_on"),
  failedLogins: integer("failed_logins").notNull().default(0), lockedUntil: ts("locked_until"), lastLoginAt: ts("last_login_at"),
  createdAt: createdAt(), updatedAt: updatedAt(),
});
export const employeeDepartments = pgTable("employee_departments", {
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  department: text("department").notNull().references(() => departments.code),
}, (t) => [primaryKey({ columns: [t.employeeId, t.department] })]);
export const sessions = pgTable("sessions", {
  id: id(), tokenHash: text("token_hash").notNull().unique(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  ip: text("ip"), userAgent: text("user_agent"), createdAt: createdAt(), lastSeenAt: ts("last_seen_at").notNull().defaultNow(), expiresAt: ts("expires_at").notNull(),
}, (t) => [index("sessions_employee").on(t.employeeId)]);
export const passwordResets = pgTable("password_resets", {
  id: id(), tokenHash: text("token_hash").notNull().unique(), employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(), usedAt: ts("used_at"), createdBy: uuid("created_by"), createdAt: createdAt(),
});
export const rateLimits = pgTable("rate_limits", { key: text("key").primaryKey(), count: integer("count").notNull(), resetAt: ts("reset_at").notNull() });
export const shifts = pgTable("shifts", {
  id: id(), employeeId: uuid("employee_id").notNull().references(() => employees.id), department: text("department").notNull().references(() => departments.code),
  startsAt: ts("starts_at").notNull(), endsAt: ts("ends_at").notNull(), openedAt: ts("opened_at"), closedAt: ts("closed_at"),
  openingFloat: money("opening_float"), countedCash: money("counted_cash"), expectedCash: money("expected_cash"), notes: text("notes"), createdAt: createdAt(),
}, (t) => [index("shifts_starts").on(t.startsAt), check("shift_range", sql`${t.endsAt} > ${t.startsAt}`), uniqueIndex("one_open_shift").on(t.employeeId).where(sql`opened_at is not null and closed_at is null`)]);

/* ───────────── rooms ───────────── */
export const roomTypes = pgTable("room_types", {
  id: id(), code: text("code").notNull().unique(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(),
  kind: text("kind", { enum: ["room", "suite"] }).notNull().default("room"),
  descriptionAr: text("description_ar"), descriptionEn: text("description_en"),
  maxAdults: integer("max_adults").notNull(), maxChildren: integer("max_children").notNull().default(0),
  bedsAr: text("beds_ar"), bedsEn: text("beds_en"), sizeSqm: integer("size_sqm"),
  basePrice: money("base_price").notNull(), active: boolean("active").notNull().default(true),
  public: boolean("public").notNull().default(true), sort: integer("sort").notNull().default(0), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [check("room_type_price", sql`${t.basePrice} > 0`), check("room_type_cap", sql`${t.maxAdults} between 1 and 20 and ${t.maxChildren} between 0 and 20`)]);
export const roomAmenities = pgTable("room_amenities", { id: id(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull().unique() });
export const roomTypeAmenities = pgTable("room_type_amenities", {
  roomTypeId: uuid("room_type_id").notNull().references(() => roomTypes.id, { onDelete: "cascade" }),
  amenityId: uuid("amenity_id").notNull().references(() => roomAmenities.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.roomTypeId, t.amenityId] })]);
export const rooms = pgTable("rooms", {
  id: id(), number: text("number").notNull().unique(), floor: integer("floor").notNull(),
  roomTypeId: uuid("room_type_id").notNull().references(() => roomTypes.id),
  housekeeping: text("housekeeping", { enum: ["clean", "dirty", "cleaning", "inspected"] }).notNull().default("clean"),
  active: boolean("active").notNull().default(true), notes: text("notes"), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("rooms_type").on(t.roomTypeId)]);
export const seasonalRates = pgTable("seasonal_rates", {
  id: id(), roomTypeId: uuid("room_type_id").notNull().references(() => roomTypes.id, { onDelete: "cascade" }), name: text("name").notNull(),
  startDate: date("start_date").notNull(), endDate: date("end_date").notNull(), price: money("price").notNull(),
  /** ISO weekdays the price applies to (1=Mon … 7=Sun); empty = all */
  weekdays: integer("weekdays").array().notNull().default(sql`'{}'::int[]`), minNights: integer("min_nights").notNull().default(1), createdAt: createdAt(),
}, (t) => [index("rates_type").on(t.roomTypeId, t.startDate), check("rate_range", sql`${t.endDate} >= ${t.startDate}`), check("rate_price", sql`${t.price} > 0`)]);

/* ───────────── guests & corporate ───────────── */
export const corporateAccounts = pgTable("corporate_accounts", {
  id: id(), name: text("name").notNull().unique(), crNumber: text("cr_number"), vatNumber: text("vat_number"), contactName: text("contact_name"),
  phone: text("phone"), email: text("email"), discountBp: integer("discount_bp").notNull().default(0), creditLimit: money("credit_limit").notNull().default(0),
  active: boolean("active").notNull().default(true), notes: text("notes"), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [check("corp_discount", sql`${t.discountBp} between 0 and 10000`)]);
export const guests = pgTable("guests", {
  id: id(), fullName: text("full_name").notNull(), phone: text("phone"), email: text("email"), nationality: text("nationality"),
  idType: text("id_type"), idNumber: text("id_number"), dateOfBirth: date("date_of_birth"), language: text("language", { enum: ["ar", "en"] }).notNull().default("ar"),
  vip: boolean("vip").notNull().default(false), blocked: boolean("blocked").notNull().default(false), marketingConsent: boolean("marketing_consent").notNull().default(false),
  corporateId: uuid("corporate_id").references(() => corporateAccounts.id), notes: text("notes"), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("guests_phone").on(t.phone), index("guests_name").on(t.fullName)]);

/* ───────────── folios & immutable finance ───────────── */
export const folios = pgTable("folios", {
  id: id(), number: text("number").notNull().unique(), kind: text("kind", { enum: ["stay", "visitor", "service", "order", "event"] }).notNull(),
  guestId: uuid("guest_id").references(() => guests.id), corporateId: uuid("corporate_id").references(() => corporateAccounts.id),
  title: text("title").notNull(), status: text("status", { enum: ["open", "closed"] }).notNull().default("open"), createdAt: createdAt(), closedAt: ts("closed_at"),
}, (t) => [index("folios_guest").on(t.guestId)]);
export const charges = pgTable("charges", {
  id: id(), folioId: uuid("folio_id").notNull().references(() => folios.id), category: text("category").notNull(), department: text("department").references(() => departments.code),
  descriptionAr: text("description_ar").notNull(), descriptionEn: text("description_en").notNull(),
  quantity: integer("quantity").notNull().default(1), unitPrice: money("unit_price").notNull(),
  net: money("net").notNull(), taxes: jsonb("taxes").$type<TaxLine[]>().notNull(), taxTotal: money("tax_total").notNull(), total: money("total").notNull(),
  sourceType: text("source_type").notNull(), sourceId: text("source_id").notNull(), serviceDate: date("service_date").notNull(), businessDate: date("business_date").notNull(),
  reversalOf: uuid("reversal_of").unique().references((): AnyPgColumn => charges.id), reason: text("reason"), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [index("charges_folio").on(t.folioId), index("charges_bd").on(t.businessDate, t.category), index("charges_source").on(t.sourceType, t.sourceId),
  check("charge_total", sql`${t.total} = ${t.net} + ${t.taxTotal}`)]);
export type TaxLine = { code: string; nameAr: string; nameEn: string; rateBp: number; amount: number };
export const payments = pgTable("payments", {
  id: id(), number: text("number").notNull().unique(), folioId: uuid("folio_id").notNull().references(() => folios.id),
  kind: text("kind", { enum: ["deposit", "payment", "refund", "reversal"] }).notNull(),
  method: text("method", { enum: ["cash", "card", "bank_transfer", "cheque", "online"] }).notNull(),
  /** positive = money received, negative = money returned */
  amount: money("amount").notNull(), reference: text("reference"), notes: text("notes"), shiftId: uuid("shift_id").references(() => shifts.id),
  businessDate: date("business_date").notNull(), reversalOf: uuid("reversal_of").unique().references((): AnyPgColumn => payments.id), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [index("payments_folio").on(t.folioId), index("payments_bd").on(t.businessDate), check("payment_sign", sql`(${t.kind} in ('deposit','payment') and ${t.amount} > 0) or (${t.kind} = 'refund' and ${t.amount} < 0) or (${t.kind} = 'reversal' and ${t.reversalOf} is not null)`)]);
export const expenses = pgTable("expenses", {
  id: id(), number: text("number").notNull().unique(), category: text("category").notNull(), department: text("department").references(() => departments.code),
  eventId: uuid("event_id").references(() => events.id), vendor: text("vendor"), description: text("description").notNull(), amount: money("amount").notNull(),
  method: text("method", { enum: ["cash", "card", "bank_transfer", "cheque"] }).notNull(), reference: text("reference"), businessDate: date("business_date").notNull(),
  shiftId: uuid("shift_id").references(() => shifts.id), reversalOf: uuid("reversal_of").unique().references((): AnyPgColumn => expenses.id), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [index("expenses_bd").on(t.businessDate), check("expense_sign", sql`(${t.reversalOf} is null and ${t.amount} > 0) or (${t.reversalOf} is not null and ${t.amount} < 0)`)]);
export const bankTransactions = pgTable("bank_transactions", {
  id: id(), number: text("number").notNull().unique(), kind: text("kind", { enum: ["cash_to_bank", "bank_to_cash", "bank_fee", "bank_credit", "bank_debit"] }).notNull(),
  amount: money("amount").notNull(), bankName: text("bank_name"), reference: text("reference"), notes: text("notes"), businessDate: date("business_date").notNull(),
  createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [check("bank_amount", sql`${t.amount} > 0`)]);
/** Written only by database triggers; hash-chained; never updated or deleted. */
export const financialLedger = pgTable("financial_ledger", {
  seq: bigint("seq", { mode: "number" }).primaryKey(), entryType: text("entry_type").notNull(), sourceTable: text("source_table").notNull(), sourceId: uuid("source_id").notNull(),
  folioId: uuid("folio_id"), category: text("category"), method: text("method"), amount: money("amount").notNull(), businessDate: date("business_date").notNull(),
  createdBy: uuid("created_by"), createdAt: createdAt(), prevHash: text("prev_hash").notNull(), hash: text("hash").notNull(),
}, (t) => [index("ledger_bd").on(t.businessDate), uniqueIndex("ledger_source").on(t.sourceTable, t.sourceId)]);
export const invoices = pgTable("invoices", {
  id: id(), number: text("number").notNull().unique(), kind: text("kind", { enum: ["invoice", "credit_note"] }).notNull().default("invoice"),
  folioId: uuid("folio_id").notNull().references(() => folios.id), snapshot: jsonb("snapshot").notNull(), net: money("net").notNull(), taxTotal: money("tax_total").notNull(),
  total: money("total").notNull(), paid: money("paid").notNull(), businessDate: date("business_date").notNull(), issuedBy: uuid("issued_by"), issuedAt: createdAt(),
}, (t) => [index("invoices_folio").on(t.folioId)]);
export const invoiceCharges = pgTable("invoice_charges", {
  invoiceId: uuid("invoice_id").notNull().references(() => invoices.id), chargeId: uuid("charge_id").notNull().unique().references(() => charges.id),
});
export const dailyClosings = pgTable("daily_closings", {
  businessDate: date("business_date").primaryKey(), totals: jsonb("totals").notNull(), expectedCash: money("expected_cash").notNull(), countedCash: money("counted_cash").notNull(),
  variance: money("variance").notNull(), notes: text("notes"), closedBy: uuid("closed_by"), closedAt: createdAt(),
});

/* ───────────── reservations ───────────── */
export const promotions = pgTable("promotions", {
  id: id(), code: text("code").notNull().unique(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(), descriptionAr: text("description_ar"), descriptionEn: text("description_en"),
  type: text("type", { enum: ["percent", "amount"] }).notNull(), value: integer("value").notNull(), startDate: date("start_date").notNull(), endDate: date("end_date").notNull(),
  minNights: integer("min_nights").notNull().default(1), maxUses: integer("max_uses"), usedCount: integer("used_count").notNull().default(0),
  public: boolean("public").notNull().default(true), active: boolean("active").notNull().default(true), createdAt: createdAt(),
}, (t) => [check("promo_value", sql`${t.value} > 0 and (${t.type} <> 'percent' or ${t.value} <= 10000)`), check("promo_range", sql`${t.endDate} >= ${t.startDate}`)]);
export const reservations = pgTable("reservations", {
  id: id(), ref: text("ref").notNull().unique(), accessToken: text("access_token").notNull(), guestId: uuid("guest_id").notNull().references(() => guests.id),
  corporateId: uuid("corporate_id").references(() => corporateAccounts.id), groupName: text("group_name"),
  source: text("source", { enum: ["website", "whatsapp", "phone", "walk_in", "reception", "corporate", "ota"] }).notNull(), externalRef: text("external_ref"),
  status: text("status", { enum: ["pending", "confirmed", "checked_in", "checked_out", "cancelled", "no_show"] }).notNull().default("pending"),
  checkIn: date("check_in").notNull(), checkOut: date("check_out").notNull(), adults: integer("adults").notNull(), children: integer("children").notNull().default(0),
  promotionId: uuid("promotion_id").references(() => promotions.id), folioId: uuid("folio_id").notNull().references(() => folios.id),
  estimatedNet: money("estimated_net").notNull(), estimatedTotal: money("estimated_total").notNull(), depositRequired: money("deposit_required").notNull().default(0),
  holdExpiresAt: ts("hold_expires_at"), specialRequests: text("special_requests"), internalNotes: text("internal_notes"), cancelReason: text("cancel_reason"),
  createdBy: uuid("created_by"), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("res_dates").on(t.checkIn, t.checkOut), index("res_status").on(t.status), index("res_guest").on(t.guestId), check("res_range", sql`${t.checkOut} > ${t.checkIn}`),
  uniqueIndex("res_external").on(t.source, t.externalRef).where(sql`external_ref is not null`)]);
export const reservationRooms = pgTable("reservation_rooms", {
  id: id(), reservationId: uuid("reservation_id").notNull().references(() => reservations.id), roomTypeId: uuid("room_type_id").notNull().references(() => roomTypes.id),
  roomId: uuid("room_id").references(() => rooms.id), checkIn: date("check_in").notNull(), checkOut: date("check_out").notNull(),
  /** nightly net price in baisa, one entry per night, frozen at booking time */
  nightly: jsonb("nightly").$type<{ date: string; price: number }[]>().notNull(),
  /** true while the row occupies inventory */
  holding: boolean("holding").notNull().default(true), checkedInAt: ts("checked_in_at"), checkedOutAt: ts("checked_out_at"),
}, (t) => [index("rr_res").on(t.reservationId), index("rr_type_dates").on(t.roomTypeId, t.checkIn, t.checkOut), check("rr_range", sql`${t.checkOut} > ${t.checkIn}`),
  uniqueIndex("one_inhouse_per_room").on(t.roomId).where(sql`checked_in_at is not null and checked_out_at is null`)]);
/** A physical room is occupied by exactly one row per night: exclusion constraint in migration 0001. */
export const roomAllocations = pgTable("room_allocations", {
  id: id(), roomId: uuid("room_id").notNull().references(() => rooms.id), kind: text("kind", { enum: ["stay", "block"] }).notNull(),
  reservationRoomId: uuid("reservation_room_id").unique().references(() => reservationRooms.id, { onDelete: "cascade" }), startDate: date("start_date").notNull(), endDate: date("end_date").notNull(),
  reason: text("reason"), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [check("alloc_range", sql`${t.endDate} > ${t.startDate}`)]);
export const reservationGuests = pgTable("reservation_guests", {
  id: id(), reservationId: uuid("reservation_id").notNull().references(() => reservations.id, { onDelete: "cascade" }), guestId: uuid("guest_id").notNull().references(() => guests.id),
  reservationRoomId: uuid("reservation_room_id").references(() => reservationRooms.id), isPrimary: boolean("is_primary").notNull().default(false),
}, (t) => [uniqueIndex("rg_unique").on(t.reservationId, t.guestId)]);
export const reservationHistory = pgTable("reservation_history", {
  id: id(), reservationId: uuid("reservation_id").notNull().references(() => reservations.id), action: text("action").notNull(), details: jsonb("details"), actorId: uuid("actor_id"), createdAt: createdAt(),
}, (t) => [index("rh_res").on(t.reservationId)]);

/* ───────────── services, visitors, facility bookings ───────────── */
export const services = pgTable("services", {
  id: id(), department: text("department").notNull().references(() => departments.code), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(),
  descriptionAr: text("description_ar"), descriptionEn: text("description_en"), kind: text("kind", { enum: ["pass", "appointment", "transport"] }).notNull(),
  passType: text("pass_type", { enum: ["hourly", "half_day", "full_day"] }), price: money("price").notNull(), childPrice: money("child_price"),
  durationMin: integer("duration_min").notNull(), /** simultaneous bookings, e.g. treatment rooms or vehicles */ capacity: integer("capacity"),
  public: boolean("public").notNull().default(true), active: boolean("active").notNull().default(true), createdAt: createdAt(),
}, (t) => [check("service_price", sql`${t.price} >= 0`), check("service_duration", sql`${t.durationMin} > 0`)]);
export const visitors = pgTable("visitors", { id: id(), fullName: text("full_name").notNull(), phone: text("phone"), email: text("email"), idNumber: text("id_number"), createdAt: createdAt() }, (t) => [index("visitors_phone").on(t.phone)]);
export const visitorTickets = pgTable("visitor_tickets", {
  id: id(), number: text("number").notNull().unique(), accessToken: text("access_token").notNull(), visitorId: uuid("visitor_id").notNull().references(() => visitors.id),
  department: text("department").notNull().references(() => departments.code), serviceId: uuid("service_id").notNull().references(() => services.id),
  partyType: text("party_type", { enum: ["individual", "family", "group"] }).notNull(), adults: integer("adults").notNull(), children: integer("children").notNull().default(0),
  startsAt: ts("starts_at").notNull(), endsAt: ts("ends_at").notNull(), status: text("status", { enum: ["booked", "inside", "completed", "cancelled"] }).notNull().default("booked"),
  source: text("source").notNull(), folioId: uuid("folio_id").notNull().references(() => folios.id), enteredAt: ts("entered_at"), leftAt: ts("left_at"), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [index("tickets_time").on(t.department, t.startsAt), check("ticket_party", sql`${t.adults} + ${t.children} > 0`)]);
export const serviceBookings = pgTable("service_bookings", {
  id: id(), number: text("number").notNull().unique(), accessToken: text("access_token").notNull(), department: text("department").notNull().references(() => departments.code), serviceId: uuid("service_id").notNull().references(() => services.id),
  guestId: uuid("guest_id").references(() => guests.id), customerName: text("customer_name").notNull(), customerPhone: text("customer_phone"), reservationId: uuid("reservation_id").references(() => reservations.id),
  startsAt: ts("starts_at").notNull(), endsAt: ts("ends_at").notNull(), persons: integer("persons").notNull().default(1), staffId: uuid("staff_id").references(() => employees.id),
  status: text("status", { enum: ["requested", "confirmed", "in_progress", "completed", "cancelled"] }).notNull().default("confirmed"),
  details: jsonb("details").$type<{ pickup?: string; dropoff?: string; flight?: string; vehicle?: string; notes?: string }>().notNull().default({}),
  folioId: uuid("folio_id").notNull().references(() => folios.id), source: text("source").notNull(), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [index("sb_time").on(t.department, t.startsAt)]);

/* ───────────── restaurant / café / laundry ───────────── */
export const products = pgTable("products", {
  id: id(), department: text("department").notNull().references(() => departments.code), categoryAr: text("category_ar").notNull(), categoryEn: text("category_en").notNull(),
  nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(), descriptionAr: text("description_ar"), descriptionEn: text("description_en"), price: money("price").notNull(),
  trackStock: boolean("track_stock").notNull().default(false), public: boolean("public").notNull().default(true), active: boolean("active").notNull().default(true), createdAt: createdAt(),
}, (t) => [index("products_dept").on(t.department), check("product_price", sql`${t.price} >= 0`)]);
export const inventory = pgTable("inventory", {
  productId: uuid("product_id").primaryKey().references(() => products.id), quantity: integer("quantity").notNull().default(0), reorderLevel: integer("reorder_level").notNull().default(0), updatedAt: updatedAt(),
}, (t) => [check("inventory_nonneg", sql`${t.quantity} >= 0`)]);
export const inventoryMovements = pgTable("inventory_movements", {
  id: id(), productId: uuid("product_id").notNull().references(() => products.id), delta: integer("delta").notNull(), reason: text("reason", { enum: ["purchase", "sale", "return", "waste", "count"] }).notNull(),
  reference: text("reference"), createdBy: uuid("created_by"), createdAt: createdAt(),
});
export const restaurantOrders = pgTable("restaurant_orders", {
  id: id(), number: text("number").notNull().unique(), department: text("department").notNull().references(() => departments.code),
  type: text("type", { enum: ["dine_in", "takeaway", "room_service", "laundry"] }).notNull(), tableNo: text("table_no"), customerName: text("customer_name"),
  reservationId: uuid("reservation_id").references(() => reservations.id), folioId: uuid("folio_id").notNull().references(() => folios.id),
  status: text("status", { enum: ["open", "preparing", "ready", "delivered", "closed", "cancelled"] }).notNull().default("open"), notes: text("notes"),
  createdBy: uuid("created_by"), createdAt: createdAt(), closedAt: ts("closed_at"),
}, (t) => [index("orders_dept").on(t.department, t.status)]);
export const orderItems = pgTable("order_items", {
  id: id(), orderId: uuid("order_id").notNull().references(() => restaurantOrders.id, { onDelete: "cascade" }), productId: uuid("product_id").notNull().references(() => products.id),
  nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(), quantity: integer("quantity").notNull(), unitPrice: money("unit_price").notNull(), notes: text("notes"),
}, (t) => [check("item_qty", sql`${t.quantity} > 0`)]);

/* ───────────── events & meeting rooms ───────────── */
/** Bookable venues: event halls and meeting rooms. */
export const meetingRooms = pgTable("meeting_rooms", {
  id: id(), kind: text("kind", { enum: ["hall", "meeting_room"] }).notNull(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(),
  descriptionAr: text("description_ar"), descriptionEn: text("description_en"), capacity: integer("capacity").notNull(), areaSqm: integer("area_sqm"),
  hourlyPrice: money("hourly_price"), dayPrice: money("day_price"), active: boolean("active").notNull().default(true), createdAt: createdAt(),
}, (t) => [check("venue_capacity", sql`${t.capacity} > 0`)]);
export const eventPackages = pgTable("event_packages", {
  id: id(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(), descriptionAr: text("description_ar"), descriptionEn: text("description_en"),
  kind: text("kind", { enum: ["package", "catering", "extra"] }).notNull(), pricing: text("pricing", { enum: ["per_person", "fixed"] }).notNull(), price: money("price").notNull(), active: boolean("active").notNull().default(true),
});
export const events = pgTable("events", {
  id: id(), ref: text("ref").notNull().unique(), category: text("category", { enum: ["events", "meetings"] }).notNull(), title: text("title").notNull(), eventType: text("event_type").notNull(),
  guestId: uuid("guest_id").notNull().references(() => guests.id), corporateId: uuid("corporate_id").references(() => corporateAccounts.id), attendees: integer("attendees").notNull(),
  status: text("status", { enum: ["inquiry", "quoted", "contracted", "confirmed", "completed", "cancelled"] }).notNull().default("inquiry"),
  folioId: uuid("folio_id").notNull().references(() => folios.id), source: text("source").notNull(), notes: text("notes"), billedAt: ts("billed_at"), createdBy: uuid("created_by"), createdAt: createdAt(), updatedAt: updatedAt(),
});
export const eventBookings = pgTable("event_bookings", {
  id: id(), eventId: uuid("event_id").notNull().references(() => events.id), venueId: uuid("venue_id").notNull().references(() => meetingRooms.id),
  startsAt: ts("starts_at").notNull(), endsAt: ts("ends_at").notNull(), price: money("price").notNull(), active: boolean("active").notNull().default(true),
}, (t) => [index("eb_event").on(t.eventId), check("eb_range", sql`${t.endsAt} > ${t.startsAt}`)]);
export const eventItems = pgTable("event_items", {
  id: id(), eventId: uuid("event_id").notNull().references(() => events.id), packageId: uuid("package_id").references(() => eventPackages.id), descriptionAr: text("description_ar").notNull(), descriptionEn: text("description_en").notNull(),
  quantity: integer("quantity").notNull(), unitPrice: money("unit_price").notNull(),
}, (t) => [check("ei_qty", sql`${t.quantity} > 0`)]);
export const eventDocuments = pgTable("event_documents", {
  id: id(), number: text("number").notNull().unique(), eventId: uuid("event_id").notNull().references(() => events.id), kind: text("kind", { enum: ["quotation", "contract"] }).notNull(),
  snapshot: jsonb("snapshot").notNull(), terms: text("terms"), validUntil: date("valid_until"), status: text("status", { enum: ["issued", "accepted", "superseded"] }).notNull().default("issued"),
  acceptedBy: text("accepted_by"), acceptedAt: ts("accepted_at"), createdBy: uuid("created_by"), createdAt: createdAt(),
});
export const eventPaymentSchedule = pgTable("event_payment_schedule", {
  id: id(), eventId: uuid("event_id").notNull().references(() => events.id), label: text("label").notNull(), dueDate: date("due_date").notNull(), amount: money("amount").notNull(),
}, (t) => [check("eps_amount", sql`${t.amount} > 0`)]);

/* ───────────── operations ───────────── */
export const housekeepingTasks = pgTable("housekeeping_tasks", {
  id: id(), roomId: uuid("room_id").notNull().references(() => rooms.id), type: text("type", { enum: ["checkout_clean", "stay_clean", "deep_clean", "inspection", "request"] }).notNull(),
  priority: text("priority", { enum: ["normal", "high"] }).notNull().default("normal"), status: text("status", { enum: ["open", "in_progress", "done"] }).notNull().default("open"),
  assignedTo: uuid("assigned_to").references(() => employees.id), notes: text("notes"), dueDate: date("due_date").notNull(), startedAt: ts("started_at"), completedAt: ts("completed_at"), createdAt: createdAt(),
}, (t) => [index("hk_status").on(t.status, t.dueDate)]);
export const maintenanceRequests = pgTable("maintenance_requests", {
  id: id(), number: text("number").notNull().unique(), roomId: uuid("room_id").references(() => rooms.id), department: text("department").references(() => departments.code), title: text("title").notNull(), description: text("description"),
  priority: text("priority", { enum: ["low", "normal", "high", "urgent"] }).notNull().default("normal"), status: text("status", { enum: ["open", "in_progress", "resolved"] }).notNull().default("open"),
  assignedTo: uuid("assigned_to").references(() => employees.id), blockId: uuid("block_id").references(() => roomAllocations.id, { onDelete: "set null" }), resolution: text("resolution"), createdBy: uuid("created_by"), createdAt: createdAt(), resolvedAt: ts("resolved_at"),
});

/* ───────────── communications ───────────── */
export const notifications = pgTable("notifications", {
  id: id(), channel: text("channel", { enum: ["whatsapp", "email"] }).notNull(), event: text("event").notNull(), recipient: text("recipient").notNull(), language: text("language").notNull(),
  payload: jsonb("payload").$type<Record<string, string>>().notNull(), relatedType: text("related_type"), relatedId: text("related_id"),
  status: text("status", { enum: ["queued", "sending", "sent", "failed", "not_configured", "cancelled"] }).notNull().default("queued"), attempts: integer("attempts").notNull().default(0), error: text("error"),
  providerId: text("provider_id"), sendAfter: ts("send_after").notNull().defaultNow(), sentAt: ts("sent_at"), createdAt: createdAt(),
}, (t) => [index("notif_queue").on(t.status, t.sendAfter), uniqueIndex("notif_once").on(t.channel, t.event, t.relatedId).where(sql`event like 'reminder%'`)]);
export const whatsappConversations = pgTable("whatsapp_conversations", {
  id: id(), waId: text("wa_id").notNull().unique(), name: text("name"), language: text("language").notNull().default("ar"), guestId: uuid("guest_id").references(() => guests.id),
  mode: text("mode", { enum: ["bot", "human"] }).notNull().default("bot"), status: text("status", { enum: ["open", "closed"] }).notNull().default("open"), assignedTo: uuid("assigned_to").references(() => employees.id),
  botState: jsonb("bot_state").$type<Record<string, string>>().notNull().default({}), unread: integer("unread").notNull().default(0), lastInboundAt: ts("last_inbound_at"), lastMessageAt: ts("last_message_at").notNull().defaultNow(), createdAt: createdAt(),
});
export const whatsappMessages = pgTable("whatsapp_messages", {
  id: id(), conversationId: uuid("conversation_id").notNull().references(() => whatsappConversations.id), direction: text("direction", { enum: ["in", "out"] }).notNull(), providerId: text("provider_id").unique(),
  type: text("type").notNull().default("text"), body: text("body").notNull(), status: text("status", { enum: ["received", "accepted", "sent", "delivered", "read", "failed", "not_configured"] }).notNull(), error: text("error"),
  sentBy: uuid("sent_by"), createdAt: createdAt(),
}, (t) => [index("wm_conv").on(t.conversationId, t.createdAt)]);
export const whatsappTemplates = pgTable("whatsapp_templates", {
  event: text("event").primaryKey(), nameAr: text("name_ar").notNull(), nameEn: text("name_en").notNull(), /** template name approved in Meta Business Manager */ metaName: text("meta_name"),
  bodyAr: text("body_ar").notNull(), bodyEn: text("body_en").notNull(), variables: text("variables").array().notNull(), enabled: boolean("enabled").notNull().default(true), updatedAt: updatedAt(),
});
export const contactMessages = pgTable("contact_messages", { id: id(), name: text("name").notNull(), phone: text("phone"), email: text("email"), message: text("message").notNull(), handledBy: uuid("handled_by"), handledAt: ts("handled_at"), createdAt: createdAt() });

/* ───────────── files & audit ───────────── */
export const documents = pgTable("documents", {
  id: id(), entityType: text("entity_type").notNull(), entityId: text("entity_id").notNull(), name: text("name").notNull(), mime: text("mime").notNull(), size: integer("size").notNull(), sha256: text("sha256").notNull(),
  storageKey: text("storage_key").notNull(), visibility: text("visibility", { enum: ["public", "private"] }).notNull().default("private"), captionAr: text("caption_ar"), captionEn: text("caption_en"), sort: integer("sort").notNull().default(0),
  rightsNote: text("rights_note"), createdBy: uuid("created_by"), createdAt: createdAt(),
}, (t) => [index("docs_entity").on(t.entityType, t.entityId)]);
export const auditLogs = pgTable("audit_logs", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(), actorId: uuid("actor_id"), actorName: text("actor_name"), action: text("action").notNull(), entityType: text("entity_type"), entityId: text("entity_id"),
  details: jsonb("details"), ip: text("ip"), createdAt: createdAt(),
}, (t) => [index("audit_created").on(t.createdAt), index("audit_entity").on(t.entityType, t.entityId)]);
export const backupRuns = pgTable("backup_runs", { id: id(), file: text("file"), size: bigint("size", { mode: "number" }), sha256: text("sha256"), status: text("status", { enum: ["ok", "failed"] }).notNull(), error: text("error"), createdAt: createdAt() });
