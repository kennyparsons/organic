PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_partner_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`org_id` text NOT NULL,
	`name` text NOT NULL,
	`domain` text,
	`status` text DEFAULT 'active' NOT NULL,
	`profile_blocks` text NOT NULL,
	`created_at` integer DEFAULT (strftime('%s', 'now')),
	`updated_at` integer DEFAULT (strftime('%s', 'now')),
	FOREIGN KEY (`org_id`) REFERENCES `organizations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_partner_profiles`("id", "org_id", "name", "domain", "status", "profile_blocks", "created_at", "updated_at") SELECT "id", "org_id", "name", "domain", "status", "profile_blocks", "created_at", "updated_at" FROM `partner_profiles`;--> statement-breakpoint
DROP TABLE `partner_profiles`;--> statement-breakpoint
ALTER TABLE `__new_partner_profiles` RENAME TO `partner_profiles`;--> statement-breakpoint
PRAGMA foreign_keys=ON;