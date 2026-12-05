CREATE TABLE `portal_notice_reads` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`notice_id` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`notice_id`) REFERENCES `portal_notices`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_notice_read_unique` ON `portal_notice_reads` (`user_id`,`notice_id`);--> statement-breakpoint
ALTER TABLE `portal_notices` ADD `service` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `portal_notices` ADD `expires` text DEFAULT '' NOT NULL;