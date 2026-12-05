CREATE TABLE `portal_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`target` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`actor`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `portal_reads` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`request_id` text NOT NULL,
	`updated` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`request_id`) REFERENCES `portal_requests`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_read_unique` ON `portal_reads` (`user_id`,`request_id`);--> statement-breakpoint
CREATE TABLE `portal_service_config` (
	`id` text PRIMARY KEY NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`guidance` text DEFAULT '' NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `portal_members` ADD `programme` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `portal_members` ADD `hostel` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `portal_members` ADD `service_scope` text DEFAULT '[]' NOT NULL;