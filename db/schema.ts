import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const tenants = sqliteTable("tenants", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  email: text("email"),
  role: text("role").notNull().default("operator"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("users_tenant_idx").on(table.tenantId)]);

export const robots = sqliteTable("robots", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  model: text("model").notNull().default("BORAMAE-CLEANER-V1"),
  status: text("status").notNull().default("standby"),
  currentLocation: text("current_location"),
  batteryPercent: integer("battery_percent").notNull().default(100),
  accumulatedDistanceKm: integer("accumulated_distance_km").notNull().default(0),
  accumulatedOperatingHours: integer("accumulated_operating_hours").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("robots_tenant_idx").on(table.tenantId)]);

export const partCatalog = sqliteTable("part_catalog", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  iconKey: text("icon_key").notNull(),
  lifetimeUnit: text("lifetime_unit").notNull(),
  warningAt: integer("warning_at"),
  replaceAt: integer("replace_at"),
  expectedServiceMonths: integer("expected_service_months"),
  replacementPolicy: text("replacement_policy").notNull().default("condition_based"),
  warningSymptoms: text("warning_symptoms").notNull().default(""),
  unitPriceKrw: integer("unit_price_krw").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const partInstances = sqliteTable("part_instances", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  partCode: text("part_code").notNull().references(() => partCatalog.code),
  qrSerial: text("qr_serial"),
  robotId: text("robot_id").references(() => robots.id),
  status: text("status").notNull().default("in_stock"),
  installedAt: text("installed_at"),
  retiredAt: text("retired_at"),
  accumulatedOperatingHours: integer("accumulated_operating_hours").notNull().default(0),
  accumulatedDistanceKm: integer("accumulated_distance_km").notNull().default(0),
  chargeCycles: integer("charge_cycles").notNull().default(0),
  retirementReason: text("retirement_reason"),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("part_instances_tenant_idx").on(table.tenantId),
  index("part_instances_robot_idx").on(table.robotId),
  uniqueIndex("part_instances_qr_unique").on(table.qrSerial),
]);

export const maintenanceLogs = sqliteTable("maintenance_logs", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  robotId: text("robot_id").notNull().references(() => robots.id),
  partInstanceId: text("part_instance_id").references(() => partInstances.id),
  performedByUserId: text("performed_by_user_id").references(() => users.id),
  maintenanceType: text("maintenance_type").notNull(),
  description: text("description").notNull().default(""),
  performedAt: text("performed_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("maintenance_logs_robot_idx").on(table.robotId, table.performedAt)]);

export const robotSessionLogs = sqliteTable("robot_session_logs", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  robotId: text("robot_id").notNull().references(() => robots.id),
  status: text("status").notNull(),
  zone: text("zone").notNull(),
  drivingDistanceKm: integer("driving_distance_km").notNull().default(0),
  coverageRatePercent: integer("coverage_rate_percent").notNull().default(0),
  collectedWeightGrams: integer("collected_weight_grams").notNull().default(0),
  pathDataJson: text("path_data_json").notNull().default("[]"),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("robot_session_logs_robot_idx").on(table.robotId, table.startedAt)]);

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  actorUserId: text("actor_user_id").references(() => users.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  action: text("action").notNull(),
  metadataJson: text("metadata_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("audit_logs_tenant_idx").on(table.tenantId, table.createdAt)]);
