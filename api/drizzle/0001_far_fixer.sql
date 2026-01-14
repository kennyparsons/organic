PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text,
	`provider` text DEFAULT 'local' NOT NULL,
	`provider_id` text NOT NULL,
	`password_hash` text,
	`last_login_at` integer
);
--> statement-breakpoint
INSERT INTO `__new_users`("id", "email", "name", "provider", "provider_id", "password_hash", "last_login_at") SELECT "id", "email", "name", "provider", "provider_id", "password_hash", "last_login_at" FROM `users`;--> statement-breakpoint
DROP TABLE `users`;--> statement-breakpoint
ALTER TABLE `__new_users` RENAME TO `users`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);