CREATE TABLE `portal_assistant_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`used` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `portal_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`task` text NOT NULL,
	`outcome` text NOT NULL,
	`rating` integer NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`client_ref` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `portal_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_feedback_idempotency` ON `portal_feedback` (`user_id`,`client_ref`);