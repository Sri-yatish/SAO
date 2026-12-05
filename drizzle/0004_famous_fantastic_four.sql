CREATE TABLE `portal_staff_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`author` text NOT NULL,
	`body` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `portal_requests`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `portal_service_config` ADD `owner_label` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `portal_service_config` ADD `eligible_programmes` text DEFAULT '[]' NOT NULL;