CREATE TABLE `portal_appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`student` text NOT NULL,
	`officer` text,
	`service` text NOT NULL,
	`purpose` text NOT NULL,
	`reply` text DEFAULT '' NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`status` text DEFAULT 'Requested' NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`client_ref` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`student`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`officer`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_appointment_idempotency` ON `portal_appointments` (`student`,`client_ref`);--> statement-breakpoint
CREATE TABLE `portal_events` (
	`id` text PRIMARY KEY NOT NULL,
	`author` text NOT NULL,
	`service` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`location` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`author`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `portal_service_config` ADD `appointments_enabled` integer DEFAULT 0 NOT NULL;