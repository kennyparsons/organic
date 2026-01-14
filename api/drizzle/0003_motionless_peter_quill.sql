PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_auth_providers` (
	`id` text PRIMARY KEY NOT NULL,
	`org_id` text NOT NULL,
	`type` text NOT NULL,
	`name` text NOT NULL,
	`issuer_url` text NOT NULL,
	`client_id` text NOT NULL,
	`client_secret_enc` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (strftime('%s', 'now')),
	FOREIGN KEY (`org_id`) REFERENCES `organizations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_auth_providers`("id", "org_id", "type", "name", "issuer_url", "client_id", "client_secret_enc", "is_active", "created_at") SELECT "id", "org_id", "type", "name", "issuer_url", "client_id", "client_secret_enc", "is_active", "created_at" FROM `auth_providers`;--> statement-breakpoint
DROP TABLE `auth_providers`;--> statement-breakpoint
ALTER TABLE `__new_auth_providers` RENAME TO `auth_providers`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
ALTER TABLE `org_members` ADD `custom_permissions` text;--> statement-breakpoint
ALTER TABLE `users` ADD `is_global_admin` integer DEFAULT false;