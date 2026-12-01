CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`actor_user_id` text,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`action` text NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `audit_logs_tenant_idx` ON `audit_logs` (`tenant_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `maintenance_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`robot_id` text NOT NULL,
	`part_instance_id` text,
	`performed_by_user_id` text,
	`maintenance_type` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`performed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`robot_id`) REFERENCES `robots`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`part_instance_id`) REFERENCES `part_instances`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`performed_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `maintenance_logs_robot_idx` ON `maintenance_logs` (`robot_id`,`performed_at`);--> statement-breakpoint
CREATE TABLE `part_catalog` (
	`code` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`icon_key` text NOT NULL,
	`lifetime_unit` text NOT NULL,
	`warning_at` integer,
	`replace_at` integer,
	`expected_service_months` integer,
	`replacement_policy` text DEFAULT 'condition_based' NOT NULL,
	`warning_symptoms` text DEFAULT '' NOT NULL,
	`unit_price_krw` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `part_instances` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`part_code` text NOT NULL,
	`qr_serial` text,
	`robot_id` text,
	`status` text DEFAULT 'in_stock' NOT NULL,
	`installed_at` text,
	`retired_at` text,
	`accumulated_operating_hours` integer DEFAULT 0 NOT NULL,
	`accumulated_distance_km` integer DEFAULT 0 NOT NULL,
	`charge_cycles` integer DEFAULT 0 NOT NULL,
	`retirement_reason` text,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`part_code`) REFERENCES `part_catalog`(`code`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`robot_id`) REFERENCES `robots`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `part_instances_tenant_idx` ON `part_instances` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `part_instances_robot_idx` ON `part_instances` (`robot_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `part_instances_qr_unique` ON `part_instances` (`qr_serial`);--> statement-breakpoint
CREATE TABLE `robot_session_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`robot_id` text NOT NULL,
	`status` text NOT NULL,
	`zone` text NOT NULL,
	`driving_distance_km` integer DEFAULT 0 NOT NULL,
	`coverage_rate_percent` integer DEFAULT 0 NOT NULL,
	`collected_weight_grams` integer DEFAULT 0 NOT NULL,
	`path_data_json` text DEFAULT '[]' NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`robot_id`) REFERENCES `robots`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `robot_session_logs_robot_idx` ON `robot_session_logs` (`robot_id`,`started_at`);--> statement-breakpoint
CREATE TABLE `robots` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`name` text NOT NULL,
	`model` text DEFAULT 'BORAMAE-CLEANER-V1' NOT NULL,
	`status` text DEFAULT 'standby' NOT NULL,
	`current_location` text,
	`battery_percent` integer DEFAULT 100 NOT NULL,
	`accumulated_distance_km` integer DEFAULT 0 NOT NULL,
	`accumulated_operating_hours` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `robots_tenant_idx` ON `robots` (`tenant_id`);--> statement-breakpoint
CREATE TABLE `tenants` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`role` text DEFAULT 'operator' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `users_tenant_idx` ON `users` (`tenant_id`);